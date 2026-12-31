import { NextResponse } from 'next/server';
import { z } from 'zod';

const CoachRequestSchema = z.object({
  question: z.string().min(1).max(600).optional(),
  reportMarkdown: z.string().min(10).max(40000),
});

/**
 * Arquitectura preparada para conectar Gemini / OpenAI en el futuro.
 * Si no hay API key configurada en el servidor, responde con un estado limpio
 * indicando que se utiliza el Motor de Reglas Locales y el Exportador Markdown/JSON.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CoachRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Solicitud inválida', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!geminiKey && !openaiKey) {
      return NextResponse.json({
        configured: false,
        provider: 'local',
        message:
          'API externa de IA no configurada todavía. Configura GEMINI_API_KEY u OPENAI_API_KEY en tu entorno para activar respuestas directas, o usa el botón "Copiar Reporte" para auditar con cualquier LLM.',
      });
    }

    const prompt = `${parsed.data.reportMarkdown}\n\nPregunta específica del usuario: ${
      parsed.data.question || 'Dame un diagnóstico ejecutivo y 3 acciones prioritarias.'
    }`;

    if (geminiKey) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (!response.ok) {
        return NextResponse.json(
          { error: 'Error al consultar el proveedor Gemini.' },
          { status: 502 }
        );
      }

      const data = await response.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        'No se recibió texto del modelo.';

      return NextResponse.json({
        configured: true,
        provider: 'gemini',
        answer: text,
      });
    }

    // OpenAI compatible fallback
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Eres un entrenador certificado de fuerza, hipertrofia y acondicionamiento físico. Responde en español claro, directo y accionable.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Error al consultar el proveedor OpenAI.' },
        { status: 502 }
      );
    }

    const data = await response.json();
    return NextResponse.json({
      configured: true,
      provider: 'openai',
      answer: data?.choices?.[0]?.message?.content || 'No se recibió respuesta.',
    });
  } catch {
    return NextResponse.json({ error: 'Error procesando la solicitud.' }, { status: 500 });
  }
}

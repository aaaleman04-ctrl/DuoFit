'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileJson,
  FileText,
  Info,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, Textarea } from '@/components/ui/primitives';
import { generateLocalCoachInsights } from '@/lib/calculations';
import { buildCoachJsonReport, buildCoachMarkdownReport } from '@/lib/coach-export';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/lib/utils';

export default function CoachPage() {
  const profile = useCurrentProfile();
  const sessions = useAppStore((s) => s.sessions);
  const outdoorWorkouts = useAppStore((s) => s.outdoorWorkouts);
  const biometrics = useAppStore((s) => s.biometrics);
  const pushToast = useToastStore((s) => s.push);

  const [periodDays, setPeriodDays] = useState<30 | 60>(30);
  const [format, setFormat] = useState<'markdown' | 'json'>('markdown');
  const [copied, setCopied] = useState(false);
  const [question, setQuestion] = useState('');
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const mySessions = useMemo(
    () => sessions.filter((s) => s.user_id === profile?.id),
    [sessions, profile?.id]
  );
  const myOutdoor = useMemo(
    () => outdoorWorkouts.filter((o) => o.user_id === profile?.id),
    [outdoorWorkouts, profile?.id]
  );
  const myBiometrics = useMemo(
    () => biometrics.filter((b) => b.user_id === profile?.id),
    [biometrics, profile?.id]
  );

  const alerts = useMemo(() => {
    if (!profile) return [];
    return generateLocalCoachInsights({
      sessions: mySessions,
      outdoor: myOutdoor,
      biometrics: myBiometrics,
      unit: profile.preferred_weight_unit,
      weeklyGoal: profile.weekly_goal,
    });
  }, [profile, mySessions, myOutdoor, myBiometrics]);

  const reportContent = useMemo(() => {
    if (!profile) return '';
    const payload = {
      periodDays,
      profile,
      biometrics: myBiometrics,
      sessions: mySessions,
      outdoor: myOutdoor,
      weightUnit: profile.preferred_weight_unit,
      distanceUnit: profile.preferred_distance_unit,
    };
    return format === 'markdown'
      ? buildCoachMarkdownReport(payload)
      : buildCoachJsonReport(payload);
  }, [profile, periodDays, format, myBiometrics, mySessions, myOutdoor]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportContent);
      setCopied(true);
      pushToast({
        title: 'Reporte copiado',
        description: `Listo para pegar en ChatGPT, Gemini o Claude (${format.toUpperCase()}).`,
        type: 'success',
      });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      pushToast({ title: 'No se pudo copiar automáticamente', type: 'warning' });
    }
  };

  const handleDownload = () => {
    const ext = format === 'markdown' ? 'md' : 'json';
    const blob = new Blob([reportContent], {
      type: format === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duofit-reporte-${periodDays}d.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAskApi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    setApiResponse(null);
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          reportMarkdown: reportContent,
        }),
      });
      const data = await res.json();
      setApiResponse(data.answer || data.message || data.error || 'Sin respuesta disponible.');
    } catch {
      setApiResponse('No se pudo conectar con /api/coach. Usa el exportador para copiar el reporte.');
    } finally {
      setAsking(false);
    }
  };

  if (!profile) return null;

  const severityMeta = {
    positive: { icon: CheckCircle2, tone: 'success' as const, border: 'border-[var(--success)]/35' },
    warning: { icon: AlertTriangle, tone: 'warning' as const, border: 'border-[var(--warning)]/35' },
    critical: { icon: ShieldAlert, tone: 'danger' as const, border: 'border-[var(--danger)]/40' },
    info: { icon: Info, tone: 'accent' as const, border: 'border-[var(--border)]' },
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
            Análisis y Coach IA
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Motor local instantáneo + exportador optimizado para cualquier LLM.
          </p>
        </div>
        <Badge tone="accent">
          <Sparkles className="h-3 w-3" />
          Híbrido
        </Badge>
      </div>

      {/* 1. Local Rules Engine */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[var(--text)]">
          Motor de Reglas Locales ({alerts.length})
        </h2>
        <div className="space-y-2.5">
          {alerts.map((al) => {
            const meta = severityMeta[al.severity];
            const Icon = meta.icon;
            return (
              <Card key={al.id} className={cn('p-4 space-y-2 border', meta.border)}>
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">
                    <Icon
                      className={cn(
                        'h-4 w-4',
                        al.severity === 'positive'
                          ? 'text-[var(--success)]'
                          : al.severity === 'warning'
                            ? 'text-[var(--warning)]'
                            : al.severity === 'critical'
                              ? 'text-[var(--danger)]'
                              : 'text-[var(--accent-bright)]'
                      )}
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-[var(--text)] leading-snug">
                        {al.title}
                      </p>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {al.description}
                    </p>
                    {al.action && (
                      <p className="pt-0.5 text-xs font-semibold text-[var(--accent-bright)]">
                        Acción: {al.action}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 2. Optimized AI Exporter */}
      <Card className="p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-bold text-[var(--text)]">Generar Reporte para IA</h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Compila biometría, rutinas, pesos, sueño y senderismo con un prompt listo.
            </p>
          </div>
          <div className="flex gap-1.5">
            {([30, 60] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setPeriodDays(days)}
                className={cn(
                  'h-8 rounded-lg border px-2.5 text-xs font-bold cursor-pointer',
                  periodDays === days
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
                )}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setFormat('markdown')}
            className={cn(
              'flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-bold cursor-pointer',
              format === 'markdown'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
            )}
          >
            <FileText className="h-4 w-4" />
            Markdown
          </button>
          <button
            type="button"
            onClick={() => setFormat('json')}
            className={cn(
              'flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-bold cursor-pointer',
              format === 'json'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
            )}
          >
            <FileJson className="h-4 w-4" />
            JSON
          </button>
        </div>

        <pre className="max-h-56 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3 text-[11px] leading-relaxed text-[var(--text-muted)] whitespace-pre-wrap">
          {reportContent}
        </pre>

        <div className="grid grid-cols-2 gap-2">
          <Button onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />}
            <span>{copied ? 'Copiado' : 'Copiar Reporte'}</span>
          </Button>
          <Button variant="secondary" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            <span>Descargar .{format === 'markdown' ? 'md' : 'json'}</span>
          </Button>
        </div>
      </Card>

      {/* 3. Future /api/coach Direct Connection */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[var(--accent-bright)]" />
            <h2 className="text-sm font-bold text-[var(--text)]">Consulta directa (/api/coach)</h2>
          </div>
          <Badge tone="neutral">Arquitectura lista</Badge>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Conecta `GEMINI_API_KEY` u `OPENAI_API_KEY` en tu servidor para respuestas en vivo sobre tus datos.
        </p>

        <form onSubmit={handleAskApi} className="space-y-2.5">
          <Textarea
            rows={2}
            placeholder="Ej. ¿Cómo ajusto mi volumen de pecho y sueño la próxima semana?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <Button type="submit" variant="secondary" size="sm" disabled={asking || !question.trim()}>
            <Send className="h-3.5 w-3.5" />
            <span>{asking ? 'Consultando...' : 'Enviar a /api/coach'}</span>
          </Button>
        </form>

        {apiResponse && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap">
            {apiResponse}
          </div>
        )}
      </Card>
    </div>
  );
}

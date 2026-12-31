# DuoFit — WebApp PWA de Entrenamiento, Progreso y Coaching

WebApp **Mobile-First / PWA** diseñada exclusivamente para **dos compañeros de entrenamiento (hombre y mujer)** con temas dinámicos automáticos por género (Azul Moderno / Rose Moderno), control biométrico mensual privado, modo Workout Player con cronómetro y Screen Wake Lock, actividades outdoor estilo Apple Fitness, muro interactivo de hitos (**Gym Duo Feed**) y coaching inteligente.

## 1. Stack Tecnológico
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4.
- **Iconografía:** Lucide React (100% libre de emojis en la UI).
- **PWA:** `manifest.json`, `manifest.ts`, `sw.js` e iconos PNG (`192`, `512`, `maskable`, `apple-touch-icon`).
- **Backend / DB:** Supabase (PostgreSQL + Supabase Auth + Row Level Security granular).
- **Gráficas:** Recharts.
- **Estado y persistencia local:** Zustand con respaldo en `localStorage` (protege la sesión activa si falla la señal en el gimnasio).

## 2. Configuración Rápida

### Modo Local / Demo (Sin credenciales)
```bash
npm install
npm run dev
```
Si no existe `.env.local`, la aplicación arranca en **Modo Local / Demo** con dos perfiles precargados:
- **Carlos** (Tema Azul Moderno, check-in biométrico al día).
- **Sofía** (Tema Rose Moderno, check-in biométrico pendiente hace >30 días para probar la regla crítica obligatoria).

Puedes alternar entre ambos perfiles desde el botón de cambio rápido en la barra superior.

### Modo Producción con Supabase
1. Crea un proyecto nuevo en Supabase.
2. Ejecuta el archivo completo [`supabase/schema.sql`](./supabase/schema.sql) en el **SQL Editor** de Supabase.
   - Crea las 11 tablas (`profiles`, `biometric_logs`, `exercises`, `routines`, `routine_exercises`, `workout_sessions`, `session_sets`, `outdoor_workouts`, `activity_milestones`, `milestone_interactions`, `nutrition_logs` para Fase 2).
   - Activa políticas **RLS granulares**: `biometric_logs`, `workout_sessions`, `session_sets` y `nutrition_logs` son estrictamente privados del dueño; `activity_milestones` y `milestone_interactions` tienen lectura compartida entre usuarios autenticados.
   - Precarga la biblioteca base de **42 ejercicios** categorizados por grupo muscular.
3. Copia `.env.example` a `.env.local` y agrega tus credenciales:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
   ```
4. *(Opcional)* Agrega `GEMINI_API_KEY` u `OPENAI_API_KEY` en tu entorno para habilitar respuestas en vivo desde `/api/coach`.

## 3. Instalación como PWA en iOS / Android
- **iOS (Safari):** Compartir -> *Agregar a pantalla de inicio*.
- **Android (Chrome):** Menú -> *Instalar aplicación* / *Agregar a pantalla principal*.

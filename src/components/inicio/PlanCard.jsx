import { hasSavedAnswers } from '../../utils/planAnswers'

// Tarjeta del plan en el Inicio (entre StatsCards y la frase del día). Compacta: una fila con el texto a la
// izquierda y el botón a la derecha. Dos estados, sin términos técnicos (onOpen: el Inicio decide adónde va).
//   Sin respuestas: "Iniciar plan" · "Contanos tu objetivo y armamos tu semana" · "Empezar" → /plan/cuestionario.
//   Con respuestas: "Tu plan" · "Esta semana: N de M" (sesiones planificadas hechas, progresoSemana) · "Ver mi semana" → /plan.
// Queda así mientras no exista la tarjeta "Hoy".
export default function PlanCard({ plan, onOpen, progreso = null }) {
  const t = hasSavedAnswers(plan)
    ? ['Tu plan', `Esta semana: ${progreso?.hechas ?? 0} de ${progreso?.total ?? 0}`, 'Ver mi semana']
    : ['Iniciar plan', 'Contanos tu objetivo y armamos tu semana', 'Empezar']
  return (
    <div className="mx-4">
      <button type="button" onClick={() => onOpen?.()}
        className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left border transition-colors"
        style={{ backgroundColor: 'rgba(124,92,191,0.12)', borderColor: 'rgba(124,92,191,0.3)' }}>
        <div className="min-w-0">
          <p className="text-app-text text-sm font-semibold leading-tight min-w-0 break-words">{t[0]}</p>
          <p className="text-app-muted text-xs leading-snug mt-0.5 min-w-0 break-words">{t[1]}</p>
        </div>
        <span className="shrink-0 text-xs font-medium rounded-lg px-2.5 py-1.5" style={{ backgroundColor: 'rgba(124,92,191,0.25)', color: '#C4B5F0' }}>
          {t[2]}
        </span>
      </button>
    </div>
  )
}

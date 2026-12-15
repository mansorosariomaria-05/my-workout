import { objetivoLabel } from '../../utils/planAnswers'
import { estadoTarjetaPlan, faseLabel, etiquetaLabel, resumenSemana } from '../../utils/planEngine'

// Tarjeta del plan en el Inicio (entre StatsCards y la frase del día). Compacta: una sola fila.
// onOpen(kind) decide a dónde ir: cuestionario, /plan o /plan/plazo (Inicio.jsx).
export default function PlanCard({ plan, today, onOpen }) {
  const e = estadoTarjetaPlan(plan, today)
  const objetivo = objetivoLabel(plan?.respuestas?.objetivoPrincipal)
  const distancia = plan?.respuestas?.carrera?.distancia ?? ''
  const t = {
    vacio: ['Generar plan', 'Contanos tu objetivo y armamos tu semana', 'Empezar'],
    pronto: ['El plan para este objetivo llega pronto', objetivo, 'Editar respuestas'],
    preparacion: ['Tu plan está en preparación', objetivo, 'Editar respuestas'],
    plazo: ['Revisá el plazo de tu plan', `Faltan semanas para tu ${distancia}`, 'Ver opciones'],
    terminado: ['Tu plan terminó', '¿Vas por otra carrera?', 'Editar respuestas'],
    semana: e.kind === 'semana' ? [`Semana ${e.index + 1} de ${e.total} · ${etiquetaLabel(e.semana.etiqueta) ?? faseLabel(e.semana.fase)}`, resumenSemana(e.semana), 'Ver plan'] : null,
  }[e.kind]
  return (
    <div className="mx-4">
      <button type="button" onClick={() => onOpen?.(e.kind)}
        className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left border transition-colors"
        style={{ backgroundColor: 'rgba(124,92,191,0.12)', borderColor: 'rgba(124,92,191,0.3)' }}>
        <div className="min-w-0">
          <p className="text-app-text text-sm font-semibold leading-tight flex items-center gap-1.5 min-w-0">
            <span className="min-w-0 break-words">{t[0]}</span>
            {e.riesgo && <span role="img" aria-label="Plan con riesgo" title="Plan con riesgo" className="shrink-0 w-1.5 h-1.5 rounded-full bg-app-coral" />}
          </p>
          <p className="text-app-muted text-xs leading-snug mt-0.5 min-w-0 break-words">{t[1]}</p>
        </div>
        <span className="shrink-0 text-xs font-medium rounded-lg px-2.5 py-1.5" style={{ backgroundColor: 'rgba(124,92,191,0.25)', color: '#C4B5F0' }}>
          {t[2]}
        </span>
      </button>
    </div>
  )
}

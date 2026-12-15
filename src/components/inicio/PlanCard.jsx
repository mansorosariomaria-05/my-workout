import { objetivoLabel } from '../../utils/planAnswers'
import { estadoTarjetaPlan } from '../../utils/planEngine'
import { progresoSemana, proximaSesion } from '../../utils/planEngine/progresoSemana'
import { nombreDistancia, etiquetaSemana } from '../../utils/planEngine/textos'

// Tarjeta del plan en el Inicio (entre StatsCards y la frase del día). Compacta: una fila con el texto a la
// izquierda y el botón a la derecha. onOpen(kind) decide a dónde ir: cuestionario, /plan o /plan/plazo (Inicio.jsx).
export default function PlanCard({ plan, today, workouts = [], onOpen }) {
  const e = estadoTarjetaPlan(plan, today)
  const objetivo = objetivoLabel(plan?.respuestas?.objetivoPrincipal)
  const distancia = nombreDistancia(plan?.respuestas?.carrera?.distancia, 'tu')
  let semana = null
  if (e.kind === 'semana') {
    const p = progresoSemana(e.semana, workouts, plan.respuestas)
    const prox = proximaSesion(p)
    semana = { hechas: `${p.hechas} de ${p.total} hechas`, linea: prox ? `Próxima: ${prox.proxima ?? prox.titulo}` : 'Semana completa', etiqueta: etiquetaSemana(e.semana) }
  }
  const t = {
    vacio: ['Generar plan', 'Contanos tu objetivo y armamos tu semana', 'Empezar'],
    pronto: ['El plan para este objetivo llega pronto', objetivo, 'Editar respuestas'],
    preparacion: ['Tu plan está en preparación', objetivo, 'Editar respuestas'],
    plazo: ['Revisá el plazo de tu plan', `Necesitás más semanas para ${distancia}`, 'Ver opciones'],
    terminado: ['Tu plan terminó', '¿Vas por otra carrera?', 'Editar respuestas'],
    semana: semana ? ['Tu plan · Esta semana', semana.linea, 'Ver plan'] : null,
  }[e.kind]
  return (
    <div className="mx-4">
      <button type="button" onClick={() => onOpen?.(e.kind)}
        className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left border transition-colors"
        style={{ backgroundColor: 'rgba(124,92,191,0.12)', borderColor: 'rgba(124,92,191,0.3)' }}>
        <div className="min-w-0">
          <p className="text-app-text text-sm font-semibold leading-tight flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
            <span className="min-w-0 break-words">{t[0]}</span>
            {semana && <span className="text-app-muted text-xs font-normal">{semana.hechas}</span>}
            {semana?.etiqueta && <span className="text-[10px] font-medium leading-tight rounded px-1.5 py-px bg-white/10 text-app-purple-light break-words">{semana.etiqueta}</span>}
            {e.riesgo && <span role="img" aria-label="Plan con poco tiempo" title="Plan con poco tiempo" className="shrink-0 w-1.5 h-1.5 rounded-full bg-app-coral" />}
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

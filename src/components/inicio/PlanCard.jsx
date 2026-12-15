import { hasSavedAnswers, objetivoLabel } from '../../utils/planAnswers'

// Tarjeta "Generar plan" del Inicio (entre StatsCards y la frase del día). Compacta: una sola fila.
//  - Sin respuestas guardadas: "Generar plan" + "Contanos tu objetivo y armamos tu semana".
//  - Con respuestas: "Tu plan está en preparación" + el objetivo principal + "Editar respuestas".
export default function PlanCard({ plan, onOpen }) {
  const saved = hasSavedAnswers(plan)
  return (
    <div className="mx-4">
      <button type="button" onClick={onOpen}
        className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left border transition-colors"
        style={{ backgroundColor: 'rgba(124,92,191,0.12)', borderColor: 'rgba(124,92,191,0.3)' }}>
        <div className="min-w-0">
          <p className="text-app-text text-sm font-semibold leading-tight">{saved ? 'Tu plan está en preparación' : 'Generar plan'}</p>
          <p className="text-app-muted text-xs leading-snug mt-0.5 min-w-0 break-words">
            {saved ? objetivoLabel(plan.respuestas.objetivoPrincipal) : 'Contanos tu objetivo y armamos tu semana'}
          </p>
        </div>
        <span className="shrink-0 text-xs font-medium rounded-lg px-2.5 py-1.5" style={{ backgroundColor: 'rgba(124,92,191,0.25)', color: '#C4B5F0' }}>
          {saved ? 'Editar respuestas' : 'Empezar'}
        </span>
      </button>
    </div>
  )
}

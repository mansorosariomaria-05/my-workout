import { ChevronDown } from 'lucide-react'
import { formatStreakRange, formatWeeks } from '../../utils/streakView'
import { ProgressCard } from './ProgressUI'

// Historial de rachas como ranking: mensaje motivador, podio con las 3 mejores y el resto en una lista plegable.
// Solo presentación. rows: listStreaks() · message: getStreakMessage().

// El 1.º va al medio y más alto (oro); el 2.º a la izquierda y el 3.º a la derecha.
const PODIUM = [
  { medal: '🥇', label: '1.er puesto', box: 'col-start-2 pt-5 pb-5 border-app-gold/60', number: 'text-4xl text-app-gold' },
  { medal: '🥈', label: '2.º puesto',  box: 'col-start-1 pt-3 pb-4 border-white/10',    number: 'text-3xl text-app-text' },
  { medal: '🥉', label: '3.er puesto', box: 'col-start-3 pt-2 pb-3 border-white/10',    number: 'text-3xl text-app-text' },
]

const CurrentBadge = () => (
  <span className="inline-block rounded-full bg-app-purple/25 text-app-purple-light text-[10px] font-medium px-2 py-0.5 whitespace-nowrap">
    En curso
  </span>
)

// Cada extremo del rango va sin cortarse: si no entra en una línea, se parte en el guion.
function Range({ row }) {
  const [from, to] = formatStreakRange(row.inicio, row.fin).split(' – ')
  if (!to) return <span className="whitespace-nowrap">{from}</span>
  return <><span className="whitespace-nowrap">{from} –</span> <span className="whitespace-nowrap">{to}</span></>
}

export default function StreakHistory({ rows, message }) {
  if (!rows.length) {
    return (
      <ProgressCard>
        <p className="py-3 text-center text-sm text-app-muted leading-relaxed">
          Tu primera racha está por empezar. Entrená 3 días en una semana y va a aparecer acá.
        </p>
      </ProgressCard>
    )
  }

  const rest = rows.slice(PODIUM.length)

  return (
    <ProgressCard>
      <p className="text-center text-sm font-medium text-app-purple-light leading-relaxed [text-wrap:balance]">{message}</p>

      <ol className="mt-4 grid grid-cols-3 items-end gap-2">
        {rows.slice(0, PODIUM.length).map((row, i) => (
          <li key={row.inicio}
            className={`row-start-1 min-w-0 flex flex-col items-center gap-1 rounded-xl border bg-app-elevated px-1 text-center ${PODIUM[i].box}`}>
            <span className="text-2xl leading-none" role="img" aria-label={PODIUM[i].label}>{PODIUM[i].medal}</span>
            <span className={`font-bold leading-none ${PODIUM[i].number}`}>{row.semanas}</span>
            <span className="text-[11px] text-app-text leading-none">{row.semanas === 1 ? 'semana' : 'semanas'}</span>
            {/* Altura fija para las fechas (hasta 2 líneas) y para la etiqueta: así el escalón lo marca el puesto. */}
            <span className="flex min-h-[2.5em] flex-wrap content-start justify-center gap-x-1 text-[10px] text-app-muted leading-tight">
              <Range row={row} />
            </span>
            <span className="flex h-5 items-center">{row.enCurso && <CurrentBadge />}</span>
          </li>
        ))}
      </ol>

      {rest.length > 0 && (
        <details className="group mt-3 border-t border-white/[0.06] pt-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-2.5 text-sm font-medium text-app-text [&::-webkit-details-marker]:hidden">
            <span>Ver todas las rachas</span>
            <ChevronDown size={16} className="shrink-0 text-app-muted transition-transform group-open:rotate-180" />
          </summary>
          <ol start={PODIUM.length + 1} className="space-y-1.5">
            {rest.map((row, i) => (
              <li key={row.inicio} className="flex items-center gap-3 rounded-xl bg-app-elevated px-3 py-2">
                <span className="w-6 shrink-0 text-xs text-app-muted">{i + PODIUM.length + 1}º</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-app-text">{formatWeeks(row.semanas)}</span>
                  <span className="block text-[11px] text-app-muted"><Range row={row} /></span>
                </span>
                {row.enCurso && <CurrentBadge />}
              </li>
            ))}
          </ol>
        </details>
      )}
    </ProgressCard>
  )
}

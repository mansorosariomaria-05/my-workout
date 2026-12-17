import FlipCard from '../ui/FlipCard'
import { formatStreakRange, formatWeeks } from '../../utils/streakView'
import { formatDaysPerWeek } from '../../utils/progressStats'
import { formatPercent } from '../../utils/format'
import { TYPE_COLORS, TYPE_LABELS } from '../../utils/workoutTypes'

const PURPLE = '#9B7FD4'
const CARD_BG = '#1a1625'
const BAR_ORDER = ['fuerza', 'cardio', 'clase', 'otros']
const FACE = 'w-full h-full rounded-2xl border border-white/[0.06] flex flex-col'

export const STREAK_CARD_HEIGHT = '140px'

// Tarjeta "Racha semanal", compartida por Inicio y Progreso. El frente es el mismo en las dos: el título y 🔥 con las
// semanas seguidas de la racha en curso (computeStreak), centrados; el dorso lo elige cada pantalla:
// BestStreaksBack en Inicio y MonthSummaryBack en Progreso. encendido (useStreak().fuegoEncendido): false mientras la
// semana en curso no llegó a su mínimo o la racha es 0 → 🔥 gris y con poca opacidad; el número no cambia.
export default function WeeklyStreakCard({ current, back, flipLabel, height = STREAK_CARD_HEIGHT, encendido = true }) {
  const front = (
    <div className={`${FACE} py-2 px-2.5 items-center justify-center`} style={{ backgroundColor: CARD_BG }}>
      <span className="text-[9px] text-app-muted leading-none">Racha semanal</span>
      <span className="text-4xl font-bold leading-none flex items-center gap-1.5 mt-2" style={{ color: PURPLE }}>
        <span className={`text-3xl ${encendido ? '' : 'grayscale opacity-40'}`} data-fuego={encendido ? 'encendido' : 'apagado'}>🔥</span>{current}
      </span>
    </div>
  )

  return (
    <FlipCard
      height={height}
      flipLabel={flipLabel}
      unflipLabel="Volver a la racha semanal"
      front={front}
      back={back}
    />
  )
}

// Dorso de Inicio: las mejores rachas y el total histórico de semanas cumplidas (mismo mínimo que la racha).
// ranking: las 3 primeras de listStreaks() · total: computeSemanasCumplidas().total.
export function BestStreaksBack({ ranking, total }) {
  return (
    <div className={`${FACE} px-2.5 py-1.5`} style={{ backgroundColor: CARD_BG }}>
      <span className="text-[9px] text-app-muted leading-none">Tus mejores rachas</span>
      {!ranking.length ? (
        <p className="text-[11px] text-app-muted text-center my-auto leading-snug">
          Todavía no tenés rachas. Entrená 3 días en una semana para empezar la primera.
        </p>
      ) : (
        <>
          <ul className="flex-1 flex flex-col justify-center gap-1">
            {ranking.map(r => (
              <li key={r.inicio} className="text-[10px] leading-tight text-app-text">
                <span className="font-bold" style={{ color: PURPLE }}>{formatWeeks(r.semanas)}</span>
                {' · '}<span className="whitespace-nowrap">{formatStreakRange(r.inicio, r.fin)}</span>
                {r.enCurso && (
                  <span className="ml-1 inline-block rounded-full bg-app-purple/25 text-app-purple-light text-[8px] px-1.5 py-px align-middle whitespace-nowrap">
                    En curso
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-[9px] text-app-muted leading-tight border-t border-white/10 pt-1">
            {formatWeeks(total)} cumplidas en total
          </p>
        </>
      )}
    </div>
  )
}

// Dorso de Progreso: resumen del mes calendario en curso — días por semana y % de fuerza / cardio / clase (y "otros"
// solo si existen), con una barra segmentada. month: computeMonthSummary().
export function MonthSummaryBack({ month }) {
  // Categorías a mostrar: fuerza, cardio y clase siempre; "otros" solo si existe en el resumen.
  const keys = month && !month.empty ? BAR_ORDER.filter(k => k in month.percentages) : []

  return (
    <div className={`${FACE} px-3 py-2 justify-center`} style={{ backgroundColor: CARD_BG }}>
      <span className="text-[9px] text-app-muted leading-none">Este mes</span>
      {!month || month.empty ? (
        <p className="text-xs text-app-muted text-center my-auto leading-snug">Todavía no entrenaste este mes</p>
      ) : (
        <>
          <p className="text-sm font-bold leading-tight mt-1.5" style={{ color: PURPLE }}>
            {formatDaysPerWeek(month.avgDaysPerWeek)} días por semana
          </p>
          <div className="flex h-1.5 rounded-full overflow-hidden mt-2 bg-white/5" role="img"
            aria-label={keys.map(k => `${TYPE_LABELS[k]} ${formatPercent(month.percentages[k])}`).join(', ')}>
            {keys.map(k => (
              <div key={k} style={{ width: `${month.percentages[k]}%`, backgroundColor: TYPE_COLORS[k] }} />
            ))}
          </div>
          <div className="flex justify-between gap-1 mt-1.5">
            {keys.map(k => (
              <div key={k} className="flex flex-col items-center flex-1 min-w-0">
                <span className="text-xs font-bold leading-none" style={{ color: TYPE_COLORS[k] }}>{formatPercent(month.percentages[k])}</span>
                <span className="text-[10px] text-app-muted leading-tight mt-0.5 truncate max-w-full">{TYPE_LABELS[k]}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

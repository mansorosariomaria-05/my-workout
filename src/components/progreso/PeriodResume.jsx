import { ProgressCard, SectionTitle } from './ProgressUI'
import { TYPE_COLORS, TYPE_LABELS } from '../../utils/workoutTypes'
import { formatNumber, formatScore, formatPercent, formatKm } from '../../utils/format'
import { formatPace } from '../../utils/cardio'
import { DELTA_COLORS } from '../../utils/delta'

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const plural = (n, one, many) => `${formatNumber(n)} ${n === 1 ? one : many}`

// "7:05 /km" → "7:05" (para mostrar "6:40 → 6:05 /km" con la unidad una sola vez).
const paceClock = (sec) => formatPace(sec).replace(/\s*\/km$/, '')

function SummaryRow({ label, children }) {
  return (
    <div className="py-3 border-t border-white/[0.06]">
      <p className="text-[11px] uppercase tracking-widest text-app-muted">{label}</p>
      <div className="mt-1 text-sm text-app-text">{children}</div>
    </div>
  )
}

// Ritmo de running: el que baja es mejora (verde); si sube, coral.
function CardioRow({ cardio }) {
  let pace
  if (cardio.mode) {
    pace = (
      <span className="font-semibold" style={{ color: DELTA_COLORS[cardio.direction] }}>
        {paceClock(cardio.from)} → {formatPace(cardio.to)}
      </span>
    )
  } else if (cardio.avgPace != null) {
    pace = <span className="text-app-muted">promedio {formatPace(cardio.avgPace)}</span>
  }
  return <>{formatKm(cardio.km)} corridos{pace && <> · ritmo {pace}</>}</>
}

// Resumen de cierre: etiqueta, titular generado por reglas y datos de apoyo, un dato por fila.
// summary: computePeriodSummary()
function PeriodSummary({ summary }) {
  const { label, headline, weeks, mix, strengthImproved, cardio, bestMonth, empty } = summary
  const hasRows = !empty && (weeks.evaluated > 0 || mix.length > 0 || strengthImproved > 0 || cardio || bestMonth)
  return (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-app-muted">{label}</p>
      <p className="mt-1.5 text-xl font-bold leading-snug text-app-text">{headline.text}</p>

      {hasRows && (
        <div className="mt-4">
          {weeks.evaluated > 0 && (
            <SummaryRow label="Constancia">
              {formatScore(weeks.avgDays)} días por semana en promedio · objetivo cumplido en {formatNumber(weeks.met)} de {plural(weeks.evaluated, 'semana', 'semanas')}
            </SummaryRow>
          )}
          {mix.length > 0 && (
            <SummaryRow label="Qué entrenaste">
              <div className="flex h-2 rounded-full overflow-hidden bg-white/5" role="img"
                aria-label={mix.map(m => `${TYPE_LABELS[m.type]} ${formatPercent(m.pct)}`).join(', ')}>
                {mix.map(m => <div key={m.type} style={{ width: `${m.pct}%`, backgroundColor: TYPE_COLORS[m.type] }} />)}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
                {mix.map(m => (
                  <span key={m.type} className="flex items-center gap-1 text-xs text-app-muted">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: TYPE_COLORS[m.type] }} />
                    {TYPE_LABELS[m.type]} {formatPercent(m.pct)}
                  </span>
                ))}
              </div>
            </SummaryRow>
          )}
          {strengthImproved > 0 && (
            <SummaryRow label="Fuerza">
              Subiste peso en <span className="font-semibold text-app-green-light">{plural(strengthImproved, 'ejercicio', 'ejercicios')}</span>
            </SummaryRow>
          )}
          {cardio && <SummaryRow label="Cardio"><CardioRow cardio={cardio} /></SummaryRow>}
          {bestMonth && (
            <SummaryRow label="Mejor mes">
              {capitalize(bestMonth.monthName)}{bestMonth.showYear ? ` de ${bestMonth.year}` : ''} ({plural(bestMonth.days, 'día', 'días')})
            </SummaryRow>
          )}
        </div>
      )}
    </>
  )
}

// Una fila de la comparación: etiqueta y diferencia (verde mejora, coral empeora); dato actual y del mes anterior abajo.
function CompareRow({ row, prevShort }) {
  return (
    <div className="py-2.5 border-t border-white/[0.06]">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-[11px] uppercase tracking-widest text-app-muted">{row.label}</p>
        {row.diffText && <span className="shrink-0 text-sm font-semibold" style={{ color: row.color }}>{row.diffText}</span>}
      </div>
      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
        <span className="text-lg font-semibold text-app-text">{row.currentText}</span>
        <span className="text-xs text-app-muted">vs {prevShort} {row.previousText}</span>
      </p>
    </div>
  )
}

// "Este mes" (en vivo): días entrenados del mes y comparación con el mismo tramo del mes anterior.
// report: computeMonthReport()
function MonthReport({ report }) {
  const { label, days, monthName, prevMonthShort, rows, fullPrev } = report
  return (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-app-muted">{label}</p>
      <p className="mt-2 text-5xl font-bold leading-none text-app-text">{formatNumber(days.current)}</p>
      <p className="mt-1.5 text-base text-app-text">{days.current === 1 ? 'día entrenado' : 'días entrenados'} en {monthName}</p>
      {rows.length > 0 && (
        <div className="mt-4">
          {rows.map(r => <CompareRow key={r.key} row={r} prevShort={prevMonthShort} />)}
        </div>
      )}
      {fullPrev && <p className="mt-1 text-[11px] text-app-muted">{fullPrev.text}</p>}
    </>
  )
}

// Resumen del período: "Este mes" muestra la vista en vivo (report); los demás, el resumen de cierre (summary).
export default function PeriodResume({ period, report, summary }) {
  return (
    <div>
      <SectionTitle>Resumen del período</SectionTitle>
      <ProgressCard className="p-5">
        {period === 'month' ? <MonthReport report={report} /> : <PeriodSummary summary={summary} />}
      </ProgressCard>
    </div>
  )
}

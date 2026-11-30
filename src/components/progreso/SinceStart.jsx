import { ProgressCard, SectionTitle, Delta } from './ProgressUI'
import { computeDelta, DELTA_COLORS } from '../../utils/delta'
import { formatNumber, formatPercent } from '../../utils/format'
import { formatPace } from '../../utils/cardio'

function Metric({ label, value, color, detail, delta, format }) {
  return (
    <div className="py-3 border-t border-white/[0.06] first:border-t-0 first:pt-0 last:pb-0">
      <p className="text-[11px] uppercase tracking-widest text-app-muted">{label}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-bold" style={{ color: color ?? '#F0EEF8' }}>{value}</span>
        <Delta delta={delta} format={format} />
      </p>
      <p className="text-xs text-app-muted">{detail}</p>
    </div>
  )
}

const weeks = (n) => `${formatNumber(n)} ${n === 1 ? 'semana' : 'semanas'}`

// "Desde el inicio": no depende del selector. Cada métrica se oculta sin datos suficientes. data: computeSinceStart().
export default function SinceStart({ data }) {
  const { strength, streak, pace } = data
  if (!strength && !streak && !pace) return null
  const paceDelta = pace ? computeDelta(pace.to, pace.from, { lowerIsBetter: true, decimals: 0 }) : null

  return (
    <div>
      <SectionTitle>Desde el inicio</SectionTitle>
      <ProgressCard>
        {strength && (
          <Metric label="Mejora promedio de fuerza"
            value={`${strength.pct > 0 ? '↑ ' : ''}${formatPercent(strength.pct)}`}
            color={strength.pct > 0 ? DELTA_COLORS.better : DELTA_COLORS.same}
            detail={`del primer peso al mejor, en ${formatNumber(strength.exercises)} ${strength.exercises === 1 ? 'ejercicio' : 'ejercicios'}`} />
        )}
        {streak && (
          <Metric label="Racha actual" value={weeks(streak.current)}
            delta={computeDelta(streak.current, streak.average)} format={formatNumber}
            detail={`contra un promedio de ${weeks(streak.average)} en tus rachas anteriores`} />
        )}
        {pace && (
          <Metric label="Ritmo de running" value={formatPace(pace.to)}
            delta={paceDelta} format={(sec) => `${formatNumber(sec)} s/km`}
            detail={`últimas 3 carreras; las primeras 3 fueron a ${formatPace(pace.from)}`} />
        )}
      </ProgressCard>
    </div>
  )
}

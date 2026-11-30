import { ProgressCard, SectionTitle, Delta } from './ProgressUI'
import { computeDelta } from '../../utils/delta'
import { formatNumber } from '../../utils/format'

function Tile({ label, icon, value, unit, delta, format }) {
  return (
    <ProgressCard className="!p-3 min-w-0 flex flex-col">
      <p className="text-[11px] uppercase tracking-wide text-app-muted">{label}</p>
      <p className="mt-1.5 flex items-baseline gap-1.5">
        {icon && <span className="text-xl" aria-hidden="true">{icon}</span>}
        <span className="text-3xl font-bold leading-none text-app-text">{value}</span>
        <span className="text-xs text-app-muted">{unit}</span>
      </p>
      <Delta delta={delta} format={format} className="mt-1.5" />
    </ProgressCard>
  )
}

const weeks = (n) => (n === 1 ? 'semana' : 'semanas')

// "Tus números": racha (de computeStreak, no depende del período) y totales del período con su comparación.
// overview: computePeriodOverview().
export default function NumbersGrid({ streak, overview }) {
  const { trainings, hours, comparable } = overview
  const compare = (m) => (comparable ? computeDelta(m.current, m.previous) : null)

  return (
    <div>
      <SectionTitle>Tus números</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Racha actual" icon="🔥" value={formatNumber(streak.current)} unit={weeks(streak.current)} />
        <Tile label="Mejor racha" icon="🏆" value={formatNumber(streak.record)} unit={weeks(streak.record)} />
        <Tile label="Entrenamientos" value={formatNumber(trainings.current)} delta={compare(trainings)} format={formatNumber} />
        <Tile label="Tiempo entrenado" value={formatNumber(hours.current)} unit="h" delta={compare(hours)} format={(n) => `${formatNumber(n)} h`} />
      </div>
    </div>
  )
}

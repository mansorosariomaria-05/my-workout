import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { ProgressCard, SectionTitle } from './ProgressUI'
import ConstanciaChart from './ConstanciaChart'
import MonthCalendar from '../historial/MonthCalendar'
import { formatNumber } from '../../utils/format'

// Constancia: la semana en curso (puntos L a D y "N/M" según el objetivo), el calendario mensual a pedido y las barras
// de días entrenados del período. week: weekDots() · chart: computeConstanciaBars().
export default function ConstanciaSection({ workouts, week, goal, chart }) {
  const [calendar, setCalendar] = useState(false)
  const met = week.count >= goal

  return (
    <div>
      <SectionTitle>Constancia</SectionTitle>
      <ProgressCard>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-app-muted">Esta semana</p>
          <p className="text-xl font-bold" style={{ color: met ? '#4ade80' : '#F0EEF8' }}
            aria-label={`${week.count} de ${goal} días`}>
            {formatNumber(week.count)}/{formatNumber(goal)}
          </p>
        </div>

        <ul className="mt-2 grid grid-cols-7 gap-1">
          {week.days.map(d => (
            <li key={d.date} className="flex flex-col items-center gap-1.5">
              <span className={`text-[11px] ${d.isToday ? 'font-bold text-app-purple-light' : 'text-app-muted'}`}>{d.letter}</span>
              <span role="img" aria-label={d.trained ? 'entrenado' : 'sin entrenamiento'}
                className={`h-5 w-5 rounded-full border-2 ${
                  d.trained ? 'border-app-purple-light bg-app-purple-light' : d.future ? 'border-white/10' : 'border-white/25'
                }`} />
            </li>
          ))}
        </ul>

        <button type="button" onClick={() => setCalendar(c => !c)} aria-expanded={calendar}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-app-elevated py-2.5 text-sm font-medium text-app-purple-light">
          <CalendarDays size={16} />
          {calendar ? 'Ocultar calendario' : 'Ver calendario'}
        </button>
        {calendar && <div className="mt-4"><MonthCalendar workouts={workouts} /></div>}

        <ConstanciaChart chart={chart} />
      </ProgressCard>
    </div>
  )
}

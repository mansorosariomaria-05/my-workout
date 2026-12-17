import { useWorkouts } from '../../hooks/useWorkouts'
import { useStreak } from '../../hooks/useStreak'
import { listStreaks, getStreakMessage } from '../../utils/streakView'
import WeeklyStreakCard, { MonthSummaryBack } from './WeeklyStreakCard'
import StreakHistory from './StreakHistory'
import { SectionTitle } from './ProgressUI'

// Progreso: tarjeta de racha (frente igual al de Inicio, dorso "Este mes") e historial como ranking de las mejores
// rachas. No depende del selector de período.
export default function StreakSection() {
  const { getMonthSummary } = useWorkouts()
  const { streak, today, fuegoEncendido } = useStreak()

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Tu racha</SectionTitle>
        <WeeklyStreakCard
          current={streak.current}
          encendido={fuegoEncendido}
          flipLabel="Ver el resumen del mes"
          back={<MonthSummaryBack month={getMonthSummary()} />}
        />
      </div>

      <div>
        <SectionTitle>Historial de rachas</SectionTitle>
        <StreakHistory rows={listStreaks(streak, today)} message={getStreakMessage(streak)} />
      </div>
    </div>
  )
}

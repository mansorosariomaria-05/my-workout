import { useState, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { useWorkouts } from '../../hooks/useWorkouts'
import { useDeload } from '../../hooks/useDeload'
import { useStreak } from '../../hooks/useStreak'
import { getTodayLocal } from '../../utils/dates'
import { getWeeklyGoal } from '../../utils/progressStats'
import {
  normalizeViewPeriod, computeHistorySummary, computeMonthReport, computeConstanciaBars,
  computeBodySummary, computePeriodSummary,
} from '../../utils/progressView'
import { computePeriodOverview, computeSeries, computeSinceStart, weekDots } from '../../utils/progressOverview'
import { computeStrengthProgress } from '../../utils/strengthProgress'
import { textoGenero } from '../../utils/genero'
import { formatNumber } from '../../utils/format'
import PeriodSelector from './PeriodSelector'
import NumbersGrid from './NumbersGrid'
import ConstanciaSection from './ConstanciaSection'
import EvolutionCards from './EvolutionCards'
import SinceStart from './SinceStart'
import AchievementsCard from './AchievementsCard'
import StreakSection from './StreakSection'
import PeriodResume from './PeriodResume'
import RecentSessions from './RecentSessions'

// ─── ProgresoPage ─────────────────────────────────────────────────────────────
// Una sola pantalla con scroll: encabezado y período · Tus números · Constancia · Evolución del rendimiento · Desde el
// inicio · Logros · Tu racha e historial · Resumen del período · Últimas sesiones. El período no afecta la racha, "Desde
// el inicio", los logros ni las últimas sesiones. El detalle de running vive en /progreso/running y el historial
// completo en /historial. Los cálculos son puros: utils/progressOverview.js, utils/progressView.js y utils/running.js.

export default function ProgresoPage() {
  const { user, profile, settings } = useAuthContext()
  const { workouts, loading } = useWorkouts()
  const { shouldSuggestDeload } = useDeload(settings, workouts)
  const { streak } = useStreak()
  const navigate = useNavigate()
  const location = useLocation()
  // Al volver desde /progreso/running llega el período que se estaba mirando.
  const [period, setPeriod] = useState(() => normalizeViewPeriod(location.state?.period))   // por defecto "Este mes"

  const today = getTodayLocal()
  const goal  = getWeeklyGoal(profile)

  const history  = useMemo(() => computeHistorySummary(workouts, today),              [workouts, today])
  const week     = useMemo(() => weekDots(workouts, today),                           [workouts, today])
  const report   = useMemo(() => computeMonthReport(workouts, today),                 [workouts, today])
  const overview = useMemo(() => computePeriodOverview(workouts, period, today),      [workouts, period, today])
  const series   = useMemo(() => computeSeries(workouts, period, today),              [workouts, period, today])
  const chart    = useMemo(() => computeConstanciaBars(workouts, period, today, goal), [workouts, period, today, goal])
  const summary  = useMemo(() => computePeriodSummary(workouts, period, today, goal), [workouts, period, today, goal])
  const strength = useMemo(() => computeStrengthProgress(workouts, period, today),    [workouts, period, today])
  const body     = useMemo(() => computeBodySummary(workouts, period, today),         [workouts, period, today])
  const since    = useMemo(() => computeSinceStart(workouts, streak, today),          [workouts, streak, today])

  if (loading) return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center">
      <p className="text-app-muted text-sm animate-pulse">Cargando...</p>
    </div>
  )

  const greetName = profile?.name ?? textoGenero(profile?.genero, 'campeón', 'campeona', 'campeón')

  return (
    <div className="min-h-screen bg-app-bg">
      <div className="px-4 pt-6 pb-10 space-y-6">

        {/* Encabezado */}
        <div>
          <h1 className="text-3xl font-bold text-app-text">Tu progreso</h1>
          <p className="mt-1 text-sm text-app-purple-light break-words">¡Llevás un camino increíble, {greetName}!</p>
          <p className="mt-0.5 text-sm text-app-muted">
            {formatNumber(history.total)} {history.total === 1 ? 'entrenamiento' : 'entrenamientos'}
            {history.months > 0 && <> · {formatNumber(history.months)} {history.months === 1 ? 'mes' : 'meses'} entrenando</>}
          </p>
        </div>

        <PeriodSelector value={period} onChange={setPeriod} />

        <NumbersGrid streak={streak} overview={overview} />

        <ConstanciaSection workouts={workouts} week={week} goal={goal} chart={chart} />

        <EvolutionCards overview={overview} series={series} body={body} strength={strength} workouts={workouts}
          period={period} suggestDeload={shouldSuggestDeload() && !settings?.deloadActive}
          onOpenRunning={() => navigate('/progreso/running', { state: { period } })} />

        <SinceStart data={since} />

        <AchievementsCard uid={user?.uid} workouts={workouts} genero={profile?.genero ?? ''} />

        <StreakSection />

        <PeriodResume period={period} report={report} summary={summary} />

        <RecentSessions workouts={workouts} onOpenHistory={() => navigate('/historial')} />

      </div>
    </div>
  )
}

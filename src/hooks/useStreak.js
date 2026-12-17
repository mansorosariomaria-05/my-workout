import { useMemo } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from './useWorkouts'
import { usePlan } from './usePlan'
import { minimosRacha } from '../utils/weekPlan/inicioPlan'
import { computeStreak } from '../utils/streak'
import { getTodayLocal } from '../utils/dates'

// Racha en curso, récord e historial: el mismo cálculo para Inicio y Progreso.
// `today` está en las dependencias para que cambie con el día. semanasJustificadas solo se lee: la app ya no pide
// motivos, pero las respuestas guardadas se siguen respetando.
export function useStreak() {
  const { user, profile } = useAuthContext()
  const { plan } = usePlan(user?.uid)
  // Semana del inicio del plan: mínimo parcial (planificadas desde el inicio).
  const minimos = useMemo(() => minimosRacha(plan), [plan])
  const { workouts } = useWorkouts()
  const today = getTodayLocal()
  const semanasJustificadas = profile?.semanasJustificadas
  const streak = useMemo(
    () => computeStreak(workouts, semanasJustificadas ?? {}, today, minimos),
    [workouts, semanasJustificadas, today, minimos],
  )
  return { streak, today }
}

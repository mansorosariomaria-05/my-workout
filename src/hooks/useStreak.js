import { useMemo } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from './useWorkouts'
import { usePlanGuardado } from './usePlanGuardado'
import { minimosRacha } from '../utils/planGuardado'
import { computeStreak, semanaEnCurso } from '../utils/streak'
import { computeSemanasCumplidas } from '../utils/progressStats'
import { getTodayLocal } from '../utils/dates'

// Racha en curso, récord, historial, semanas cumplidas y el estado del fuego: el mismo cálculo para Inicio y Progreso.
// El mínimo de cada semana es 3; las que tuvieron plan conservan el suyo (minimosRacha: el menor entre 3 y las planificadas). `today` está en las dependencias para que cambie con el día. semanasJustificadas solo se lee: la app ya
// no pide motivos, pero las respuestas guardadas se siguen respetando.
export function useStreak() {
  const { user, profile } = useAuthContext()
  const { workouts } = useWorkouts()
  const plan = usePlanGuardado(user?.uid)
  const today = getTodayLocal()
  const semanasJustificadas = profile?.semanasJustificadas
  const minimos = useMemo(() => minimosRacha(plan), [plan])
  const streak = useMemo(
    () => computeStreak(workouts, semanasJustificadas ?? {}, today, minimos),
    [workouts, semanasJustificadas, today, minimos],
  )
  const cumplidas = useMemo(() => computeSemanasCumplidas(workouts, today, minimos), [workouts, today, minimos])
  // Fuego encendido: la semana en curso llegó a su mínimo y la racha es mayor que 0.
  const fuegoEncendido = useMemo(
    () => streak.current > 0 && semanaEnCurso(workouts, today, minimos).cumplida,
    [streak.current, workouts, today, minimos], // eslint-disable-line react-hooks/exhaustive-deps
  )
  return { streak, today, cumplidas, fuegoEncendido }
}
import { useState, useEffect } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from './useWorkouts'
import { usePlan } from './usePlan'
import { getNeverList } from '../services/db'
import { asegurarSemana } from '../services/planSync'
import { getWeekStartLocal } from '../utils/dates'
import { hasSavedAnswers } from '../utils/planAnswers'

// Una sola vez por usuario y lunes en esta sesión de la app (Layout y Mi semana pueden montarse a la vez).
const intentadas = new Set()

// Lista "never" (data/never). null mientras carga; [] si falla.
export function useNeverIds(uid) {
  const [ids, setIds] = useState(null)
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    getNeverList(uid).then(l => { if (!cancelled) setIds(l) }).catch(() => { if (!cancelled) setIds([]) })
    return () => { cancelled = true }
  }, [uid])
  return ids
}

// Armado automático de la semana del plan (al abrir la app): cuando ya cargaron el plan, los entrenamientos y la lista
// "never", si hay respuestas y no existe la semana de este lunes, se arma y se guarda (asegurarSemana). Si ya existe
// no se rehace. Devuelve { plan, loaded, lunes, neverIds }.
export function useSemanaPlan() {
  const { user } = useAuthContext()
  const uid = user?.uid
  const { plan, loaded } = usePlan(uid)
  const { workouts, loading } = useWorkouts()
  const neverIds = useNeverIds(uid)
  const lunes = getWeekStartLocal()

  useEffect(() => {
    if (!uid || !loaded || loading || neverIds == null || !hasSavedAnswers(plan)) return
    const clave = `${uid}|${lunes}`
    if (intentadas.has(clave)) return
    intentadas.add(clave)
    asegurarSemana({ uid, plan, lunes, neverIds, workouts }).catch(() => intentadas.delete(clave))
  }, [uid, loaded, loading, neverIds, lunes, plan, workouts])

  return { plan, loaded, lunes, neverIds: neverIds ?? [] }
}

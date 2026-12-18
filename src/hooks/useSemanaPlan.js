import { revisarSemanaActual } from '../utils/weekPlan/semanasPlan'
import { useState, useEffect, useMemo } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from './useWorkouts'
import { usePlan } from './usePlan'
import { leerExclusiones } from '../utils/exclusiones'
import { getNeverList } from '../services/db'
import { asegurarSemana, asegurarReglas, asegurarInicio } from '../services/planSync'
import { getWeekStartLocal, getTodayLocal } from '../utils/dates'
import { hasSavedAnswers } from '../utils/planAnswers'

// Una sola vez por usuario y lunes en esta sesión de la app (Layout y Mi semana pueden montarse a la vez).
const intentadas = new Set()

// Firestore distingue una lectura de caché confirmada de una lectura fallida.
export function useNeverIds(uid) {
  const [lectura, setLectura] = useState(null)
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    leerExclusiones(() => getNeverList(uid)).then(res => {
      if (!cancelled) setLectura({ ...res, uid })
    })
    return () => { cancelled = true }
  }, [uid, intento])
  const actual = uid && lectura?.uid === uid ? lectura : { estado: 'cargando', ids: null }
  return { ...actual, reintentar: () => { setLectura(null); setIntento(i => i + 1) } }
}

// Armado automático de la semana del plan (al abrir la app): cuando ya cargaron el plan, los entrenamientos y la lista
// "never", si hay respuestas y no existe la semana de este lunes, se arma y se guarda (asegurarSemana). Si ya existe
// no se rehace. Devuelve { plan, loaded, lunes, neverIds }.
export function useSemanaPlan() {
  const { user } = useAuthContext()
  const uid = user?.uid
  const { plan, loaded } = usePlan(uid)
  const { workouts, loading } = useWorkouts()
  const exclusiones = useNeverIds(uid)
  const neverIds = exclusiones.ids
  const lunes = getWeekStartLocal()

  useEffect(() => {
    if (!uid || !loaded || loading || neverIds == null || !hasSavedAnswers(plan)) return
    const clave = `${uid}|${lunes}`
    if (intentadas.has(clave)) return
    intentadas.add(clave)
    const hoy = getTodayLocal()
    // Sin la semana: se arma. Con una semana armada con reglas viejas: se rearma desde hoy (una vez).
    // Antes, un plan viejo sin inicio guarda el derivado (inicioDelPlan) para que no cambie.
    asegurarInicio({ uid, plan })
      .then(conInicio => {
        const p0 = conInicio ?? plan
        return asegurarSemana({ uid, plan: p0, lunes, hoy, neverIds, workouts })
          .then(p => (p ? null : asegurarReglas({ uid, plan: p0, lunes, hoy, neverIds, workouts })))
      })
      .catch(() => intentadas.delete(clave))
  }, [uid, loaded, loading, neverIds, lunes, plan, workouts])

  const hoy = getTodayLocal()
  const verificando = !loaded || loading || !neverIds
  const vista = useMemo(() => revisarSemanaActual({
    plan, lunes, hoy, workouts, neverIds: verificando ? null : neverIds,
  }), [plan, lunes, hoy, workouts, neverIds, verificando])
  return { plan: vista, original: plan, loaded, lunes, neverIds, exclusiones, verificando }
}

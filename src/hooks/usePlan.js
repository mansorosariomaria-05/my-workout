import { useState, useEffect } from 'react'
import { getPlan } from '../services/db'
import { withTimeout } from '../utils/withTimeout'
import { readPlanCache, writePlanCache } from '../utils/planAnswers'

// Avisos entre instancias: cuando se guarda el plan (respuestas, semana armada, edición de un día), todas las pantallas
// que usan usePlan se actualizan sin volver a leer Firestore.
const oyentes = new Set()
export function publicarPlan(uid, plan) {
  writePlanCache(uid, plan)
  oyentes.forEach(fn => fn(uid, plan))
}

// Documento del plan (users/{uid}/data/plan) para el Inicio, Mi semana, el registro y el cuestionario. Arranca con el
// caché local (plan_cache_{uid}) para pintar al instante y después lo confirma con Firestore. Sin conexión o si la
// lectura falla, se queda con el caché. loaded: true cuando terminó la lectura (con o sin éxito).
export function usePlan(uid) {
  const [plan, setPlanState] = useState(() => (uid ? readPlanCache(uid) : null))
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!uid) return
    let cancelled = false
    setPlanState(readPlanCache(uid))
    const oyente = (u, p) => { if (u === uid && !cancelled) setPlanState(p) }
    oyentes.add(oyente)
    withTimeout(getPlan(uid), 6000)
      .then(p => { if (cancelled) return; setPlanState(p); writePlanCache(uid, p) })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true; oyentes.delete(oyente) }
  }, [uid])

  return { plan, loaded }
}

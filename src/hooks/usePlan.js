import { useState, useEffect } from 'react'
import { getPlan } from '../services/db'
import { withTimeout } from '../utils/withTimeout'
import { readPlanCache, writePlanCache } from '../utils/planAnswers'

// Documento del plan (users/{uid}/data/plan) para el Inicio y el cuestionario. Arranca con el
// caché local (plan_cache_{uid}) para pintar al instante y después lo confirma con Firestore. Sin conexión o si la
// lectura falla, se queda con el caché. loaded: true cuando terminó la lectura (con o sin éxito).
export function usePlan(uid) {
  const [plan, setPlanState] = useState(() => (uid ? readPlanCache(uid) : null))
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!uid) return
    let cancelled = false
    setPlanState(readPlanCache(uid))
    withTimeout(getPlan(uid), 6000)
      .then(p => { if (cancelled) return; setPlanState(p); writePlanCache(uid, p) })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [uid])

  return { plan, loaded }
}

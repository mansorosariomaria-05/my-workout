import { useState, useEffect, useCallback } from 'react'
import { getPlan } from '../services/db'
import { withTimeout } from '../utils/withTimeout'
import { readPlanCache, writePlanCache } from '../utils/planAnswers'

// Documento del plan (users/{uid}/data/plan) para el Inicio, el cuestionario y la vista del plan. Arranca con el
// caché local (plan_cache_{uid}) para pintar al instante y después lo confirma con Firestore. Sin conexión o si la
// lectura falla, se queda con el caché. loaded: true cuando terminó la lectura (con o sin éxito).
// setPlan(nuevo): actualiza el estado y el caché (después de generar en el cliente).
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

  const setPlan = useCallback((p) => { setPlanState(p); if (uid) writePlanCache(uid, p) }, [uid])

  return { plan, loaded, setPlan }
}

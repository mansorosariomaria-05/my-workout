import { useState, useEffect } from 'react'
import { getPlan } from '../services/db'
import { withTimeout } from '../utils/withTimeout'
import { readPlanCache, writePlanCache } from '../utils/planGuardado'

// Documento del plan semanal eliminado (users/{uid}/data/plan), de solo lectura: ver utils/planGuardado.js. Arranca con
// el caché local y lo confirma con Firestore; sin conexión o si la lectura falla, se queda con el caché.
export function usePlanGuardado(uid) {
  const [plan, setPlan] = useState(() => (uid ? readPlanCache(uid) : null))
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    setPlan(readPlanCache(uid))
    withTimeout(getPlan(uid), 6000)
      .then(p => { if (cancelled) return; setPlan(p); writePlanCache(uid, p) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [uid])
  return plan
}

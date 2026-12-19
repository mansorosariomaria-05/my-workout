import { useMemo, useState } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { useExclusiones } from './useExclusiones'
import { getTodayLocal } from '../utils/dates'
import {
  getCachedDailySuggestion, getCachedStrengthAlternative, readRegresoDismissed, writeRegresoDismissed,
} from '../utils/dailySuggestion'

// Sugerencia del día del Inicio, con su caché diario. suggestion: null mientras carga la lista de ejercicios que no
// hace. Si esa lista no se pudo leer, se sugiere igual y errorLista avisa en pantalla (esa sugerencia no se guarda).
export function useDailySuggestion({ workouts, loading }) {
  const { user, profile } = useAuthContext()
  const uid = user?.uid
  const { estado, neverIds, evitarEspalda, reintentar } = useExclusiones()
  const [regresoTick, setRegresoTick] = useState(0)
  const today = getTodayLocal()
  const listo = !!uid && !loading && estado !== 'cargando'
  const errorLista = estado === 'error'

  const suggestion = useMemo(() => {
    if (!listo) return null
    return getCachedDailySuggestion({
      uid, workouts, profile, today, neverIds, evitarEspalda,
      skipReturn: readRegresoDismissed(uid) === today, guardar: !errorLista,
    })
  }, [listo, uid, workouts, profile, today, neverIds, evitarEspalda, errorLista, regresoTick])

  return {
    suggestion,
    errorLista,
    reintentar,
    // "Hoy no" de la rutina de regreso: por hoy se muestra la sugerencia normal.
    dismissRegreso: () => { writeRegresoDismissed(uid, today); setRegresoTick(t => t + 1) },
    getStrengthAlt: () => getCachedStrengthAlternative({ uid, workouts, profile, today, neverIds, evitarEspalda, guardar: !errorLista }),
  }
}

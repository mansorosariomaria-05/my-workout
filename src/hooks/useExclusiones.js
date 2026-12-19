import { useState, useEffect, useMemo } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { usePlanGuardado } from './usePlanGuardado'
import { getNeverList } from '../services/db'
import { leerExclusiones } from '../utils/exclusiones'
import { evitabaEspalda } from '../utils/planGuardado'
import { withTimeout } from '../utils/withTimeout'

const SIN_IDS = []

// Qué no se le propone a esta persona (Configuración → "Qué evitar"): lo usan la sugerencia del día, el generador y la
// sugerencia de ejercicio del registro.
//   estado          'cargando' | 'lista' | 'cache' | 'error' (lectura de data/never)
//   nunca           ids de "Ejercicios que no hacés", o null mientras carga o si falló la lectura
//   neverIds        lo mismo, pero siempre una lista (vacía si todavía no se sabe)
//   evitarEspalda   "Peso en la espalda baja": settings.evitarEspalda o, si nunca se tocó, lo elegido en el cuestionario
//   setNunca(ids)   después de guardar un cambio · reintentar() después de un error
export function useExclusiones() {
  const { user, settings } = useAuthContext()
  const uid = user?.uid
  const plan = usePlanGuardado(uid)
  const [lectura, setLectura] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!uid) return
    let cancelled = false
    leerExclusiones(() => withTimeout(getNeverList(uid), 6000)).then(res => {
      if (!cancelled) setLectura({ ...res, uid })
    })
    return () => { cancelled = true }
  }, [uid, intento])

  const actual = uid && lectura?.uid === uid ? lectura : { estado: 'cargando', ids: null }
  const evitarEspalda = useMemo(() => settings?.evitarEspalda ?? evitabaEspalda(plan), [settings?.evitarEspalda, plan])
  return {
    estado: actual.estado,
    nunca: actual.ids,
    neverIds: actual.ids ?? SIN_IDS,
    evitarEspalda,
    setNunca: (ids) => setLectura({ ids, estado: 'lista', uid }),
    reintentar: () => { setLectura(null); setIntento(i => i + 1) },
  }
}

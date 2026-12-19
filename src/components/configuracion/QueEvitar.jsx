import { useMemo, useState } from 'react'
import { useAuthContext } from '../../context/AuthContext'
import { useExclusiones } from '../../hooks/useExclusiones'
import { exercises, canonicalExerciseId, coincideNombre } from '../../data/exercises'
import { CARGA_LUMBAR_IDS } from '../../utils/routineGenerator'
import { toggleNever } from '../../services/db'
import Toggle from '../ui/Toggle'

const FUERZA = exercises.filter(e => e.tipo === 'fuerza')
const NOMBRE_POR_ID = Object.fromEntries(exercises.map(e => [e.id, e.name]))
const CARGA_LUMBAR = exercises.filter(e => CARGA_LUMBAR_IDS.includes(e.id)).map(e => e.name.toLowerCase())
const TEXTO_LUMBAR = `Sin ${CARGA_LUMBAR.slice(0, -1).join(', ')} ni ${CARGA_LUMBAR.at(-1)}`
const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const RESULTADOS_MAX = 8
const INPUT_CLASS = 'w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2.5 text-app-text text-sm placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'

// Configuración → "Qué evitar": lo que no proponen la sugerencia del día, el generador ni la sugerencia de ejercicio.
// "Peso en la espalda baja" se guarda en data/settings (evitarEspalda) y "Ejercicios que no hacés" en data/never, al
// tocarlos. Sin la lista confirmada no se puede editar (guardar reescribe la lista entera).
export default function QueEvitar() {
  const { user, updateSettings } = useAuthContext()
  const { estado, nunca, evitarEspalda, setNunca, reintentar } = useExclusiones()
  const [busqueda, setBusqueda] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(false)

  const ids = useMemo(() => (nunca ?? []).map(canonicalExerciseId), [nunca])
  const resultados = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    if (q.length < 2) return []
    return FUERZA.filter(e => coincideNombre(e, q, sinTildes) && !ids.includes(e.id)).slice(0, RESULTADOS_MAX)
  }, [busqueda, ids])

  const cambiar = async (id) => {
    if (!nunca || guardando) return
    setError(false)
    setGuardando(true)
    try {
      setNunca(await toggleNever(user.uid, id, nunca))
      setBusqueda('')
    } catch {
      setError(true)
    } finally { setGuardando(false) }
  }

  return (
    <div className="space-y-4">
      <div>
        <Toggle label="Evitar peso en la espalda baja" value={evitarEspalda} onChange={(v) => updateSettings({ evitarEspalda: v })} />
        <p className="text-app-muted text-xs mt-1">{TEXTO_LUMBAR}</p>
      </div>
      <div>
        <p className="text-app-text text-sm mb-2">Ejercicios que no hacés</p>
        {estado === 'cargando' && <p className="text-app-muted text-xs">Cargando…</p>}
        {estado === 'error' && (
          <p role="alert" className="text-app-coral text-xs">
            No pudimos cargar la lista. <button type="button" onClick={reintentar} className="underline">Reintentar</button>
          </p>
        )}
        {nunca && (
          <>
            {ids.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {ids.map(id => (
                  <button key={id} type="button" disabled={guardando} onClick={() => cambiar(id)} aria-label={`Quitar ${NOMBRE_POR_ID[id] ?? id}`}
                    className="flex items-center gap-1 max-w-full rounded-lg px-2.5 py-1.5 text-xs bg-app-purple/20 border border-app-purple/40 text-app-text min-w-0">
                    <span className="min-w-0 break-words">{NOMBRE_POR_ID[id] ?? id}</span>
                    <span aria-hidden="true" className="shrink-0 text-app-muted">✕</span>
                  </button>
                ))}
              </div>
            )}
            <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar un ejercicio"
              aria-label="Buscar un ejercicio" className={INPUT_CLASS} />
            {resultados.length > 0 && (
              <div className="mt-2 space-y-1">
                {resultados.map(e => (
                  <button key={e.id} type="button" disabled={guardando} onClick={() => cambiar(e.id)}
                    className="w-full text-left rounded-lg px-3 py-2 text-sm bg-app-bg border border-white/10 text-app-muted hover:border-white/20 min-w-0 break-words">
                    + {e.name}
                  </button>
                ))}
              </div>
            )}
            {busqueda.trim().length >= 2 && !resultados.length && <p className="text-app-muted/70 text-xs mt-2">No encontramos ese ejercicio.</p>}
            {guardando && <p role="status" className="text-app-muted text-xs mt-2">Guardando…</p>}
            {error && <p role="alert" className="text-app-coral text-xs mt-2">No se pudo guardar el cambio. Intentá de nuevo.</p>}
          </>
        )}
      </div>
    </div>
  )
}

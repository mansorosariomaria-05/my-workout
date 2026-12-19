import { ERROR_EXCLUSIONES } from '../utils/exclusiones'
import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from '../hooks/useWorkouts'
import { useSemanaPlan } from '../hooks/useSemanaPlan'
import { guardarEdicionDia, rehacerSemana } from '../services/planSync'
import { hasSavedAnswers, diaNombre } from '../utils/planAnswers'
import { todayStr } from '../utils/dates'
import { exercises } from '../data/exercises'
import { listosParaSubir } from '../utils/listosParaSubir'
import { formatKg } from '../utils/format'
import {
  textoAdaptacion, semanaGuardada, diasDeLaSemana, TIPOS_DIA, tipoLabel, etiquetaFoco, idsDeSesion, seriesDeRutina, rangoSemana, inicioDelPlan, hayPendientes,
} from '../utils/weekPlan/semanasPlan'

const nombreEjercicio = (id) => exercises.find(e => e.id === id)?.name ?? id

// Texto del tipo del día ("Clase · Strong").
export const textoTipo = (d) => (d.antesDelPlan ? 'Antes de empezar tu plan'
  : d.revisar ? 'Revisar rutina' : d.verificando ? 'Verificando rutina…'
  : d.descansoSugerido ? 'Descanso sugerido' : d.noDisponible ? 'Planificación no disponible'
  : d.tipo === 'clase' && d.claseTipo ? `Clase · ${d.claseTipo}` : tipoLabel(d.tipo))

// Aviso de la semana (construirSemana: descanso sugerido o sesión más liviana para las piernas), en una línea.
export function AvisoSemana({ aviso }) {
  if (!aviso) return null
  return <p className="text-app-muted text-xs mb-3 rounded-lg border border-white/10 px-3 py-2 break-words" data-aviso-semana>{aviso}</p>
}

// "Actualizar rutinas pendientes": rehace los días de gimnasio que faltan con las reglas actuales. Los entrenados no
// cambian. incompatible: alguna rutina pendiente ya no cumple las reglas.
export function ActualizarRutinas({ incompatible, disponible, listo, ocupado, onActualizar }) {
  if (!incompatible && !disponible) return null
  return (
    <div className="text-sm mb-3" data-actualizar-rutinas>
      {incompatible && <p>Hay rutinas pendientes incompatibles con el plan actual.</p>}
      <button type="button" disabled={ocupado} onClick={onActualizar} className="text-app-purple-light underline">
        Actualizar rutinas pendientes
      </button>
      {listo && !incompatible && <p role="status" className="text-app-muted text-xs mt-1">Listo: las rutinas pendientes están al día.</p>}
    </div>
  )
}

// Lista de los 7 días (sin hooks: la renderizan los tests). onEmpezar(dia, corta), onCambiar(dia, tipo).
// subir: { [exerciseId]: kg } de los ejercicios listos para subir (listosParaSubir) → "Podés subir a X kg".
export function SemanaLista({ dias, hoy, abierto, onAbrir, cambiando, onCambiando, onEmpezar, onCambiar, guardando, subir = {} }) {
  return (
    <ul className="space-y-2">
      {dias.map(d => {
        const esHoy = d.fecha === hoy
        const abiertoAca = abierto === d.dia
        const r = d.rutina
        return (
          <li key={d.dia} data-dia={d.dia} data-hoy={esHoy ? 'si' : undefined}
            className={`rounded-xl border px-3 py-2.5 min-w-0 ${esHoy ? 'border-app-purple bg-app-purple/10' : 'border-white/10 bg-app-surface'}`}>
            <button type="button" disabled={d.antesDelPlan} onClick={() => onAbrir(abiertoAca ? null : d.dia)} className="w-full text-left min-w-0">
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <p className="text-app-text text-sm font-semibold leading-tight break-words">
                    {diaNombre(d.dia)}{esHoy ? ' · Hoy' : ''}
                  </p>
                  <p className="text-app-muted text-xs mt-0.5 break-words">
                    {textoTipo(d)}{d.editado ? ' (solo esta semana)' : ''}
                  </p>
                  {d.tipo === 'gimnasio' && r && (
                    <>
                      {textoAdaptacion(r) && <p className="text-app-muted text-xs">{textoAdaptacion(r)}</p>}
                      <p className="text-app-purple-light text-sm font-medium mt-1 break-words">{r.nombre}</p>
                      <p className="text-app-muted text-[11px] break-words">
                        {[etiquetaFoco(r), d.caminata && !d.editado ? '+ Caminata' : null].filter(Boolean).join(' · ')}
                      </p>
                    </>
                  )}
                </div>
                {d.hecho && <span aria-label="Hecho" className="shrink-0 text-app-green-light text-base leading-none">✓</span>}
              </div>
            </button>

            {abiertoAca && !d.antesDelPlan && (
              <div className="mt-2 pt-2 border-t border-white/10 min-w-0">
                {d.tipo === 'gimnasio' && r && (
                  <>
                    <ol className="list-decimal list-inside text-app-text text-xs space-y-0.5 mb-2 break-words">
                      {idsDeSesion(r).map(id => (
                        <li key={id}>
                          {nombreEjercicio(id)}
                          {seriesDeRutina(r, id) != null && <span className="text-app-muted"> · {seriesDeRutina(r, id)} series</span>}
                          {subir[id] != null && !d.hecho && <span className="text-app-green-light"> · Podés subir a {formatKg(subir[id])}</span>}
                        </li>
                      ))}
                    </ol>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <button type="button" onClick={() => onEmpezar(d.dia, false)}
                        className="flex-1 min-w-[7rem] py-2 rounded-xl bg-app-purple text-white text-sm font-medium">Empezar</button>
                      <button type="button" onClick={() => onEmpezar(d.dia, true)}
                        className="flex-1 min-w-[7rem] py-2 rounded-xl bg-app-elevated border border-white/10 text-app-text text-sm">Versión corta</button>
                    </div>
                  </>
                )}
                {cambiando === d.dia ? (
                  <div className="flex flex-wrap gap-1.5">
                    {TIPOS_DIA.map(t => (
                      <button key={t.key} type="button" disabled={guardando} onClick={() => onCambiar(d.dia, t.key)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border ${t.key === d.tipo ? 'bg-app-purple text-white border-app-purple' : 'border-white/10 text-app-muted'}`}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button type="button" onClick={() => onCambiando(d.dia)} className="text-app-muted text-xs underline underline-offset-2">
                    Cambiar este día
                  </button>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// Ruta /plan: "Mi semana". Sin respuestas, lleva al cuestionario.
export default function MiSemana() {
  const { user, profile } = useAuthContext()
  const navigate = useNavigate()
  const { workouts } = useWorkouts()
  const { plan, original, loaded, lunes, neverIds, exclusiones, verificando } = useSemanaPlan()
  const [abierto, setAbierto] = useState(null)
  const [cambiando, setCambiando] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [listo, setListo] = useState(false)

  if (!plan && !loaded) return <div className="p-6 text-app-muted text-sm animate-pulse-slow">Cargando…</div>
  if (!hasSavedAnswers(plan)) return <Navigate to="/plan/cuestionario" replace state={{ from: '/' }} />

  const semana = semanaGuardada(plan, lunes)
  const dias = semana ? diasDeLaSemana(semana, lunes, workouts, { inicio: inicioDelPlan(plan) }) : []
  const subir = listosParaSubir({ ids: dias.flatMap(d => (d.tipo === 'gimnasio' && d.rutina ? idsDeSesion(d.rutina) : [])), workouts, today: todayStr(), profile })

  const empezar = (dia, corta) => navigate('/registro', { state: { type: 'fuerza', plan: { lunes, dia, corta } } })
  const puedeActualizar = !!neverIds && hayPendientes(dias, todayStr(), workouts)
  const actualizar = async () => {
    if (verificando || guardando || !(semana?.requiereActualizacion || puedeActualizar)) return
    setGuardando(true); setError(null); setListo(false)
    try {
      await rehacerSemana({ uid: user.uid, plan: original, lunes, hoy: todayStr(), neverIds, workouts, conservarEdiciones: true })
      setListo(true)
    } catch {
      setError('No pudimos actualizar las rutinas. Volvé a intentar.')
    } finally { setGuardando(false) }
  }
  const cambiar = async (dia, tipo) => {
    if (!neverIds) return setError(ERROR_EXCLUSIONES)
    setGuardando(true); setError(null)
    try {
      await guardarEdicionDia({ uid: user.uid, plan: original, lunes, dia, tipo, hoy: todayStr(), neverIds, workouts })
      setCambiando(null)
    } catch {
      setError('No pudimos guardar el cambio. Revisá tu conexión e intentá de nuevo.')
    } finally { setGuardando(false) }
  }

  return (
    <div className="px-4 pt-6 pb-28 min-w-0">
      <h1 className="text-app-text text-xl font-bold">Mi semana</h1>
      <p className="text-app-muted text-sm mb-4">{rangoSemana(lunes)}</p>
      {exclusiones.estado === 'error' && <p role="alert">{ERROR_EXCLUSIONES} <button onClick={exclusiones.reintentar}>Reintentar</button></p>}
      {!semana && exclusiones.estado === 'error' ? null : !semana ? (
        <p className="text-app-muted text-sm animate-pulse-slow">Armando tu semana…</p>
      ) : (
        <>
        {!semana.requiereActualizacion && <AvisoSemana aviso={semana.aviso} />}
        <ActualizarRutinas incompatible={semana.requiereActualizacion} disponible={puedeActualizar} listo={listo}
          ocupado={guardando || verificando} onActualizar={actualizar} />
        <SemanaLista dias={dias} hoy={todayStr()} abierto={abierto} onAbrir={(d) => { setAbierto(d); setCambiando(null) }}
          cambiando={cambiando} onCambiando={setCambiando} onEmpezar={empezar} onCambiar={cambiar} guardando={guardando} subir={subir} />
        </>
      )}
      {error && <p className="text-app-coral text-xs mt-3">{error}</p>}
      <button type="button" onClick={() => navigate('/plan/cuestionario', { state: { from: '/plan' } })}
        className="mt-5 w-full py-2.5 rounded-xl border border-app-purple/40 text-app-purple-light text-sm font-medium">
        Editar mi plan
      </button>
    </div>
  )
}

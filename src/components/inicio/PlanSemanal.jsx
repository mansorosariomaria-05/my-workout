import { useState } from 'react'
import { exercises } from '../../data/exercises'
import { diaNombre } from '../../utils/planAnswers'
import { AVISO_REVISION, textoAdaptacion, MENSAJE_NO_DISPONIBLE, TIPOS_DIA, tipoLabel, etiquetaFoco, idsDeSesion, seriesDeRutina } from '../../utils/weekPlan/semanasPlan'
import { armarGruposPlan } from '../../utils/superseries'
import { WorkoutDetailBlock, entrenamientosDelDia } from './DiaDetalle'

// Ícono chico del tipo planificado de cada día.
export const ICONO_TIPO = {
  gimnasio: '🏋️', running: '🏃', running_largo: '🛣️', clase: '🧘', extra: '➕', descanso: '💤',
}

// Línea corta de los días que no son de gimnasio (tarjeta del día).
const LINEA_TIPO = {
  running: 'Salida a correr a tu ritmo',
  running_largo: 'La salida más larga de la semana, tranquila',
  clase: 'Registrala cuando la hagas',
  extra: 'Opcional: algo corto o suave',
  descanso: 'Día para recuperar',
}

const nombreEjercicio = (id) => exercises.find(e => e.id === id)?.name ?? id
export const textoTipo = (p) => p?.revisar ? 'Revisar rutina' : p?.descansoSugerido ? 'Descanso sugerido' : p?.noDisponible ? 'Planificación no disponible' : (p?.tipo === 'clase' && p?.claseTipo ? `Clase · ${p.claseTipo}` : tipoLabel(p?.tipo))
const conCaminata = (p) => !!p?.caminata && !p?.editado

// Qué queda abierto debajo de la tira: null, 'semana' o la fecha de un día. Una sola cosa a la vez; tocar lo mismo cierra.
export const alternar = (abierto, clave) => (abierto === clave ? null : clave)

// Lo planificado de un día (gimnasio: rutina, foco de las piernas, caminata y ejercicios en pares con sus series).
export function Planificado({ p, apagado = false }) {
  if (!p) return null
  if (p.revisar) return <p className="text-app-muted text-xs">{AVISO_REVISION}</p>
  if (p.noDisponible || p.errorLectura) return <p className="text-app-muted text-xs">{p.errorLectura || MENSAJE_NO_DISPONIBLE}</p>
  const r = p.tipo === 'gimnasio' ? p.rutina : null
  return (
    <div className={`min-w-0 ${apagado ? 'opacity-50' : ''}`} data-planificado>
      <p className="text-app-text text-sm font-semibold min-w-0 truncate">{r ? r.nombre : textoTipo(p)}</p>
      {textoAdaptacion(r) && <p className="text-app-muted text-xs">{textoAdaptacion(r)}</p>}
      {r ? (
        <>
          <p className="text-app-muted text-[11px] min-w-0 truncate">
            {[etiquetaFoco(r), conCaminata(p) ? '+ Caminata' : null].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-2 space-y-1.5">
            {armarGruposPlan(idsDeSesion(r).map(id => ({ exerciseId: id })), r).map((g, k) => {
              const ids = idsDeSesion(r)
              return (
                <div key={k} className={`min-w-0 ${g.tipo === 'par' ? 'border-l-2 border-app-purple/50 pl-2' : ''}`} data-grupo={g.tipo}>
                  {g.tipo === 'par' && <p className="text-app-purple-light text-[10px] font-semibold">Par {g.numero}</p>}
                  {g.indices.map(i => (
                    <p key={i} className="text-app-text text-xs min-w-0 truncate">
                      {nombreEjercicio(ids[i])} <span className="text-app-muted">· {seriesDeRutina(r, ids[i]) ?? 3} series</span>
                    </p>
                  ))}
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <p className="text-app-muted text-xs min-w-0 truncate">
          {p.tipo === 'gimnasio' ? 'Armando tu rutina…' : LINEA_TIPO[p.tipo] ?? ''}
        </p>
      )}
    </div>
  )
}

export const ANTES_DEL_PLAN = 'Antes de empezar tu plan'

// Tarjeta de un día de la tira (solo para ver). Día que pasó o con entrenamientos: lo que se hizo (o "No registraste
// entrenamiento" y, apagado, lo planificado). Si no: lo planificado. Antes del inicio del plan: "Antes de empezar tu
// plan" y lo que se hizo, si hubo.
export function DiaTarjeta({ d, workouts }) {
  const hechos = entrenamientosDelDia(workouts, d.fecha)
  const mostrarHecho = d.pasado || hechos.length > 0
  return (
    <div className="mx-4 mt-2 rounded-2xl border border-white/[0.06] px-3 py-2.5 min-w-0" style={{ backgroundColor: '#1a1625' }} data-tarjeta-dia={d.dia}>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted mb-1.5">{diaNombre(d.dia)}{d.esHoy ? ' · Hoy' : ''}</p>
      {d.antesDelPlan ? (
        <>
          <p className="text-app-muted text-xs">{ANTES_DEL_PLAN}</p>
          {hechos.length > 0 && <div className="space-y-2 mt-1.5">{hechos.map((w, i) => <WorkoutDetailBlock key={w.id ?? i} workout={w} />)}</div>}
        </>
      ) : mostrarHecho ? (
        hechos.length > 0 ? (
          <div className="space-y-2">{hechos.map((w, i) => <WorkoutDetailBlock key={w.id ?? i} workout={w} />)}</div>
        ) : (
          <>
            <p className="text-app-text text-sm">No registraste entrenamiento</p>
            {d.plan && <div className="mt-1.5"><Planificado p={d.plan} apagado /></div>}
          </>
        )
      ) : (
        d.plan ? <Planificado p={d.plan} /> : <p className="text-app-muted text-xs">Sin plan para este día</p>
      )}
    </div>
  )
}

// La semana completa, una fila por día (solo para ver).
export function SemanaDesplegada({ dias }) {
  return (
    <ul className="mx-4 mt-2 rounded-2xl border border-white/[0.06] divide-y divide-white/[0.06] min-w-0" style={{ backgroundColor: '#1a1625' }} data-semana-desplegada>
      {dias.map(d => (
        <li key={d.dia} className={`flex items-center gap-2 px-3 py-2 min-w-0 ${d.esHoy ? 'bg-app-purple/10' : ''} ${d.pasado ? 'opacity-45' : ''}`} data-pasado={d.pasado ? 'si' : undefined}>
          <span className={`w-8 shrink-0 text-xs font-semibold ${d.esHoy ? 'text-app-purple-light' : 'text-app-muted'}`}>{diaNombre(d.dia).slice(0, 3)}</span>
          <span className={`shrink-0 text-sm leading-none ${d.pasado ? 'grayscale' : ''}`} aria-hidden="true">{d.antesDelPlan ? '' : ICONO_TIPO[d.tipo] ?? '·'}</span>
          {d.antesDelPlan ? (
            <span className="flex-1 min-w-0 text-app-muted text-xs truncate">{ANTES_DEL_PLAN}</span>
          ) : (
          <span className="flex-1 min-w-0">
            <span className="block text-app-text text-xs min-w-0 truncate">
              {textoTipo(d.plan)}{d.tipo === 'gimnasio' && d.plan?.rutina ? ` · ${d.plan.rutina.nombre}` : ''}
            </span>
            {textoAdaptacion(d.plan?.rutina) && <span className="block text-app-muted text-xs">{textoAdaptacion(d.plan.rutina)}</span>}
            {conCaminata(d.plan) && <span className="block text-app-muted text-[10px]">+ Caminata</span>}
          </span>
          )}
          {d.hecho && <span className="shrink-0 text-app-green-light text-sm font-bold" aria-label="Hecho">✓</span>}
        </li>
      ))}
    </ul>
  )
}

// Hoja de "Solo esta semana": los 7 días con el selector de tipo. Los días que ya pasaron o con entrenamientos no se
// pueden cambiar. onCambiar(dia, tipo) guarda la edición (guardarEdicionDia).
export function EditarSemana({ dias, onCambiar, guardando = false, error = null }) {
  return (
    <div className="space-y-3 min-w-0">
      <p className="text-app-muted text-xs">Los cambios valen solo para esta semana. Tu plan no cambia.</p>
      {dias.map(d => (
        <div key={d.dia} className={`min-w-0 ${d.editable ? '' : 'opacity-45'}`} data-editar-dia={d.dia} data-editable={d.editable ? 'si' : 'no'}>
          <p className="text-app-text text-sm font-semibold min-w-0 truncate">
            {diaNombre(d.dia)}
            {!d.editable && <span className="text-app-muted text-xs font-normal"> · {d.antesDelPlan ? 'antes de empezar tu plan' : d.pasado ? 'ya pasó' : 'ya entrenaste'}</span>}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {TIPOS_DIA.map(t => (
              <button key={t.key} type="button" disabled={!d.editable || guardando} onClick={() => onCambiar(d.dia, t.key)}
                aria-pressed={t.key === d.tipo}
                className={`px-2.5 py-1.5 rounded-lg text-xs border ${t.key === d.tipo ? 'bg-app-purple text-white border-app-purple' : 'border-white/10 text-app-muted'}`}>
                {t.key === 'clase' && d.plan?.claseTipo ? `Clase · ${d.plan.claseTipo}` : t.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      {error && <p className="text-app-coral text-xs">{error}</p>}
    </div>
  )
}

// Plan semanal del Inicio: título "Plan semanal" con ✏️ (menú: "Solo esta semana" / "Todas las semanas"), la tira (días
// pasados apagados, ✓ de lo hecho, hoy resaltado), la flecha para desplegar la semana y la tarjeta del día tocado.
// Sin plan (conPlan false): solo la tira, y solo se tocan los días entrenados.
export default function PlanSemanal({ dias, workouts, conPlan, onSoloEstaSemana, onTodasLasSemanas, abiertoInicial = null, menuInicial = false }) {
  const [abierto, setAbierto] = useState(abiertoInicial)
  const [menu, setMenu] = useState(menuInicial)
  const dia = dias.find(d => d.fecha === abierto) ?? null
  const elegir = (fn) => { setMenu(false); fn?.() }
  return (
    <div className="min-w-0" data-plan-semanal>
      {conPlan && (
        <div className="relative mx-4 mb-1 flex items-center gap-1.5">
          <span className="text-[11px] text-app-muted">Plan semanal</span>
          <button type="button" aria-label="Editar plan semanal" aria-expanded={menu} onClick={() => setMenu(m => !m)}
            className="text-xs leading-none px-1 py-0.5 rounded active:scale-95">✏️</button>
          {menu && (
            <div role="menu" className="absolute left-0 top-full mt-1 z-20 rounded-xl border border-white/10 bg-app-elevated shadow-lg py-1 min-w-[11rem]">
              <button type="button" role="menuitem" onClick={() => elegir(onSoloEstaSemana)} className="block w-full text-left px-3 py-2 text-sm text-app-text">Solo esta semana</button>
              <button type="button" role="menuitem" onClick={() => elegir(onTodasLasSemanas)} className="block w-full text-left px-3 py-2 text-sm text-app-text">Todas las semanas</button>
            </div>
          )}
        </div>
      )}
      <div className="mx-4 px-1.5 pt-2 pb-1 rounded-2xl border border-white/[0.06]" style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
        <div className="grid grid-cols-7 gap-0.5">
          {dias.map(d => {
            const tocable = conPlan || d.entrenamientos > 0
            return (
              <button
                key={d.dia}
                type="button"
                disabled={!tocable}
                onClick={() => tocable && setAbierto(a => alternar(a, d.fecha))}
                aria-label={`${d.letra}${d.hecho ? ' hecho' : ''}`}
                aria-pressed={abierto === d.fecha}
                data-pasado={d.pasado ? 'si' : undefined}
                className={`min-w-0 flex flex-col items-center gap-0.5 py-1 rounded-xl ${d.esHoy ? 'bg-app-purple/20 ring-1 ring-app-purple' : ''} ${abierto === d.fecha ? 'bg-white/[0.06]' : ''} ${tocable ? 'active:scale-95' : 'cursor-default'}`}
              >
                <span className={`text-[10px] font-semibold ${d.esHoy ? 'text-app-purple-light' : d.pasado ? 'text-app-muted/60' : 'text-app-muted'}`}>{d.letra}</span>
                <span className={`text-sm leading-none h-4 ${d.pasado ? 'grayscale opacity-40' : d.futuro && !d.hecho ? 'opacity-70' : ''}`} aria-hidden="true">
                  {d.tipo ? ICONO_TIPO[d.tipo] ?? '·' : (d.hecho || d.antesDelPlan ? '' : '·')}
                </span>
                <span className={`text-[10px] leading-none h-3 font-bold ${d.hecho ? 'text-app-green-light' : 'text-transparent'}`}>
                  {d.hecho ? '✓' : '·'}
                </span>
              </button>
            )
          })}
        </div>
        {conPlan && (
          <div className="grid grid-cols-7">
            <button type="button" onClick={() => setAbierto(a => alternar(a, 'semana'))}
              aria-label={abierto === 'semana' ? 'Cerrar la semana' : 'Ver la semana completa'} aria-expanded={abierto === 'semana'}
              className="col-start-7 flex justify-center text-app-muted text-sm leading-none py-0.5">
              <span className={`inline-block transition-transform ${abierto === 'semana' ? 'rotate-180' : ''}`}>⌄</span>
            </button>
          </div>
        )}
      </div>
      {abierto === 'semana' && <SemanaDesplegada dias={dias} />}
      {dia && <DiaTarjeta d={dia} workouts={workouts} />}
    </div>
  )
}

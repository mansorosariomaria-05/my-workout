import { useState, useEffect, useMemo } from 'react'
import Button from '../ui/Button'
import { exercises, canonicalExerciseId, coincideNombre } from '../../data/exercises'
import { CARGA_LUMBAR_IDS } from '../../utils/routineGenerator'
import {
  OBJETIVOS, DIAS, MINUTOS, ACTIVIDADES, CLASES, CLASE_OTRA, CLASE_TEXTO_MAX, STEP_TEXT, REVIEW_LABEL, ESPALDA_LABEL,
  planSteps, validateStep, validateRespuestas, stepSummary, elegirObjetivo, usarSemanaSugerida, esSemanaSugerida,
  elegirActividad, avisoGimnasiosSeguidos, CANTIDADES_DIAS, elegirDias, ZONAS_OPCIONES, TODO_EL_CUERPO, elegirZona,
  elegirTodoElCuerpo, PRIORIDADES_MAX,
} from '../../utils/planAnswers'

// Cuestionario del plan (6 preguntas): una por pantalla (mismo diseño, barra de progreso y botón volver que
// BasicDataWizard) y al final "Revisá tus respuestas", donde recién se guarda. Lógica y validaciones:
// utils/planAnswers.js; semana sugerida: utils/weekPlan/propuesta.js.
//
// Props: initial (respuestas con las que arranca), startStep (paso del borrador, o null),
// onChange({ step, respuestas }) en cada cambio (borrador local), onSave(respuestas) al confirmar, onExit() para
// salir sin guardar. nunca (ids de data/never) y onToggleNunca(id): "Ejercicios que no hacés" se guardan aparte, al
// tocarlos (no esperan a "Guardar respuestas").

const REVIEW = 'revision'
const INPUT_CLASS = 'w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2.5 text-app-text text-sm placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'

// Ejercicios de fuerza del catálogo, para el buscador de "Ejercicios que no hacés".
const FUERZA = exercises.filter(e => e.tipo === 'fuerza')
const NOMBRE_POR_ID = Object.fromEntries(exercises.map(e => [e.id, e.name]))
const CARGA_LUMBAR = exercises.filter(e => CARGA_LUMBAR_IDS.includes(e.id)).map(e => e.name.toLowerCase())
const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const RESULTADOS_MAX = 8

function Option({ selected, onClick, children, sub }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`w-full py-3 px-4 rounded-xl text-sm text-left border transition-all min-w-0 break-words ${
        selected ? 'bg-app-purple border-app-purple text-white font-medium' : 'bg-app-bg border-white/10 text-app-muted hover:border-white/20'
      }`}>
      {children}
      {sub && <span className={`block text-xs mt-0.5 font-normal ${selected ? 'text-white/80' : 'text-app-muted/70'}`}>{sub}</span>}
    </button>
  )
}

function Chip({ selected, onClick, children, small = false }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`${small ? 'py-1.5 px-2.5 text-xs rounded-lg' : 'py-2.5 px-2 text-sm rounded-xl'} border transition-all min-w-0 break-words ${
        selected ? 'bg-app-purple border-app-purple text-white font-medium' : 'bg-app-bg border-white/10 text-app-muted'
      }`}>
      {children}
    </button>
  )
}

export default function PlanWizard({ initial, startStep = null, onChange, onSave, onExit, nunca = [], onToggleNunca, escribiendo = false, reintentarCambio }) {
  const [r, setR] = useState(initial)
  const [step, setStep] = useState(startStep ?? 'objetivo')
  const [fromReview, setFromReview] = useState(startStep === REVIEW)
  const [touched, setTouched] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const steps = planSteps(r)
  const isReview = step === REVIEW
  const index = isReview ? steps.length : Math.max(0, steps.indexOf(step))
  const error = isReview ? null : validateStep(step, r)
  const errors = isReview ? validateRespuestas(r) : {}
  const nuncaIds = useMemo(() => (nunca ?? []).map(canonicalExerciseId), [nunca])
  const nuncaNombres = nuncaIds.map(id => NOMBRE_POR_ID[id] ?? id)

  // Borrador local: recién después del primer cambio (abrir y salir sin tocar nada no deja borrador).
  const [dirty, setDirty] = useState(false)
  useEffect(() => { if (dirty) onChange?.({ step, respuestas: r }) }, [dirty, step, r]) // eslint-disable-line react-hooks/exhaustive-deps

  // Un paso que no existe (por ejemplo, de un borrador del cuestionario viejo) vuelve al primero.
  useEffect(() => { if (!isReview && !steps.includes(step)) setStep(steps[0]) }, [isReview, step, steps])

  const update = (patch) => { setR(prev => ({ ...prev, ...patch })); setTouched(t => ({ ...t, [step]: true })); setDirty(true) }

  const goTo = (s) => {
    setStep(s)
    setDirty(true)
  }

  const next = () => {
    if (error) { setTouched(t => ({ ...t, [step]: true })); return }
    if (fromReview) {
      const pending = planSteps(r).find(s => validateStep(s, r))
      goTo(pending ?? REVIEW)
      return
    }
    const i = steps.indexOf(step)
    goTo(i < steps.length - 1 ? steps[i + 1] : REVIEW)
  }

  const back = () => {
    if (isReview) { goTo(steps[steps.length - 1]); return }
    if (fromReview) { setStep(REVIEW); return }
    const i = steps.indexOf(step)
    if (i > 0) goTo(steps[i - 1])
  }

  const save = async () => {
    if (Object.keys(errors).length || saving) return
    setSaving(true)
    setSaveError('')
    try { await onSave(r) }
    catch { setSaveError('No pudimos guardar. Revisá tu conexión e intentá de nuevo.') }
    finally { setSaving(false) }
  }

  const resultados = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    if (q.length < 2) return []
    return FUERZA.filter(e => coincideNombre(e, q, sinTildes) && !nuncaIds.includes(e.id)).slice(0, RESULTADOS_MAX)
  }, [busqueda, nuncaIds])

  const renderSemana = () => {
    const semana = r.semana ?? {}
    const aviso = avisoGimnasiosSeguidos(semana)
    return (
      <div className="space-y-2">
        {r.objetivo && !esSemanaSugerida(r) && (
          <Button variant="secondary" size="md" className="w-full" onClick={() => update(usarSemanaSugerida(r))}>Usar la semana sugerida</Button>
        )}
        {DIAS.map(d => {
          const t = semana[d.key] ?? 'descanso'
          const clase = r.clases?.[d.key]
          const elegida = clase != null
          const otra = elegida && !CLASES.includes(clase)
          return (
            <div key={d.key} data-dia={d.key} className="bg-app-surface rounded-xl px-3 py-2 border border-white/5 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-9 shrink-0 text-app-text text-sm font-medium">{d.label}</span>
                <select aria-label={`Qué hacés el ${d.nombre.toLowerCase()}`} value={t} style={{ colorScheme: 'dark' }}
                  onChange={e => update(elegirActividad(r, d.key, e.target.value))}
                  className="flex-1 min-w-0 bg-app-bg border border-white/10 rounded-lg px-2 py-2 text-app-text text-sm focus:outline-none focus:border-app-purple/60">
                  {ACTIVIDADES.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
                </select>
              </div>
              {t === 'gimnasio' && (
                <div className="mt-2 pl-11">
                  <Chip small selected={!!r.caminata?.[d.key]}
                    onClick={() => update({ caminata: { ...(r.caminata ?? {}), [d.key]: !r.caminata?.[d.key] } })}>+ Caminata</Chip>
                </div>
              )}
              {t === 'clase' && (
                <div className="mt-2 pl-11 space-y-2 min-w-0">
                  <div className="flex flex-wrap gap-1.5">
                    {CLASES.map(c => (
                      <Chip key={c} small selected={clase === c} onClick={() => update({ clases: { ...(r.clases ?? {}), [d.key]: c } })}>{c}</Chip>
                    ))}
                    <Chip small selected={otra} onClick={() => update({ clases: { ...(r.clases ?? {}), [d.key]: otra ? clase : '' } })}>{CLASE_OTRA}</Chip>
                  </div>
                  {otra && (
                    <input value={clase} maxLength={CLASE_TEXTO_MAX} placeholder="¿Qué clase?" aria-label={`Clase del ${d.nombre.toLowerCase()}`}
                      onChange={e => update({ clases: { ...(r.clases ?? {}), [d.key]: e.target.value } })} className={INPUT_CLASS} />
                  )}
                </div>
              )}
            </div>
          )
        })}
        {aviso && <p role="note" className="text-app-amber text-xs bg-app-amber/10 border border-app-amber/30 rounded-xl px-3 py-2">{aviso}</p>}
      </div>
    )
  }

  const renderStep = () => {
    switch (step) {
      case 'objetivo': return (
        <div className="space-y-2">
          {OBJETIVOS.map(o => (
            <Option key={o.key} selected={r.objetivo === o.key} onClick={() => update(elegirObjetivo(r, o.key))}>{o.label}</Option>
          ))}
        </div>
      )
      case 'dias': return (
        <div className="grid grid-cols-4 gap-2">
          {CANTIDADES_DIAS.map(n => <Chip key={n} selected={r.dias === n} onClick={() => update(elegirDias(r, n))}>{n}</Chip>)}
        </div>
      )
      case 'semana': return renderSemana()
      case 'minutos': return (
        <div className="grid grid-cols-3 gap-2">
          {MINUTOS.map(m => <Chip key={m} selected={r.minutos === m} onClick={() => update({ minutos: m })}>{m} min</Chip>)}
        </div>
      )
      case 'prioridades': {
        const elegidas = r.prioridades ?? []
        return (
          <div className="space-y-3">
            <Option selected={!elegidas.length} onClick={() => update(elegirTodoElCuerpo())}>{TODO_EL_CUERPO}</Option>
            <div className="grid grid-cols-2 gap-2">
              {ZONAS_OPCIONES.map(z => (
                <Chip key={z.key} selected={elegidas.includes(z.key)} onClick={() => update(elegirZona(r, z.key))}>{z.label}</Chip>
              ))}
            </div>
            {elegidas.length >= PRIORIDADES_MAX && <p className="text-app-muted text-xs">Elegiste {PRIORIDADES_MAX}. Tocá una para cambiarla.</p>}
          </div>
        )
      }
      case 'evitar': return (
        <div className="space-y-4">
          <Option selected={!!r.evitar?.espalda} sub={`Sin ${CARGA_LUMBAR.slice(0, -1).join(', ')} ni ${CARGA_LUMBAR.at(-1)}`}
            onClick={() => update({ evitar: { ...(r.evitar ?? {}), espalda: !r.evitar?.espalda } })}>{ESPALDA_LABEL}</Option>
          <div>
            <p className="text-app-text text-sm font-medium mb-2">Ejercicios que no hacés</p>
            {nuncaIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {nuncaIds.map(id => (
                  <button key={id} type="button" disabled={escribiendo || !!reintentarCambio} onClick={() => onToggleNunca?.(id)} aria-label={`Quitar ${NOMBRE_POR_ID[id] ?? id}`}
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
                  <button key={e.id} type="button" disabled={escribiendo || !!reintentarCambio} onClick={() => { onToggleNunca?.(e.id); setBusqueda('') }}
                    className="w-full text-left rounded-lg px-3 py-2 text-sm bg-app-bg border border-white/10 text-app-muted hover:border-white/20 min-w-0 break-words">
                    + {e.name}
                  </button>
                ))}
              </div>
            )}
            {busqueda.trim().length >= 2 && !resultados.length && <p className="text-app-muted/70 text-xs mt-2">No encontramos ese ejercicio.</p>}
          </div>
        </div>
      )
      default: return null
    }
  }

  const text = isReview ? { title: 'Revisá tus respuestas', subtitle: 'Tocá "Editar" para cambiar cualquiera' } : STEP_TEXT[step]

  return (
    <div className="min-h-screen bg-app-bg flex justify-center">
      <div className="w-full max-w-mobile flex flex-col px-6 py-8 min-w-0">
        <div className="flex gap-1.5 mb-6" aria-hidden="true">
          {[...steps, REVIEW].map((s, i) => (
            <div key={s} className={`h-1 flex-1 rounded-full transition-all ${i <= index ? 'bg-app-purple' : 'bg-app-surface'}`} />
          ))}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-1">
            <p className="text-app-muted text-xs">{isReview ? 'Último paso' : `${index + 1} / ${steps.length}`}</p>
            <button type="button" onClick={onExit} className="text-app-muted text-xs underline">Salir</button>
          </div>
          <h2 className="text-app-text text-xl font-bold mb-1">{text?.title}</h2>
          {text?.subtitle && <p className="text-app-muted text-sm mb-6">{text.subtitle}</p>}

          {isReview ? (
            <div className="space-y-2">
              {steps.map(s => (
                <div key={s} className="bg-app-surface rounded-xl px-3 py-2.5 flex items-start justify-between gap-3 border border-white/5">
                  <div className="min-w-0">
                    <p className="text-app-muted text-xs">{REVIEW_LABEL[s]}</p>
                    <p className="text-app-text text-sm min-w-0 break-words">{stepSummary(s, r, { nunca: nuncaNombres })}</p>
                    {errors[s] && <p className="text-app-coral text-xs mt-0.5">{errors[s]}</p>}
                  </div>
                  <button type="button" onClick={() => { setFromReview(true); setTouched(t => ({ ...t, [s]: true })); goTo(s) }} className="text-app-purple-light text-xs underline shrink-0 py-1">Editar</button>
                </div>
              ))}
            </div>
          ) : renderStep()}

          {reintentarCambio && (
            <p role="alert" className="text-app-coral text-sm mt-3">
              No se pudo guardar el cambio de ejercicios.{' '}
              <button type="button" className="underline" onClick={reintentarCambio}>Reintentar</button>
            </p>
          )}
          {escribiendo && <p role="status" className="text-app-muted">Guardando exclusiones…</p>}
          {!isReview && error && touched[step] && <p className="text-app-coral text-xs mt-3">{error}</p>}
          {saveError && <p className="text-app-coral text-xs mt-4">{saveError}</p>}
        </div>

        <div className="flex gap-3 mt-8">
          {(index > 0 || fromReview) && (
            <Button variant="secondary" size="md" onClick={back} className="w-16">←</Button>
          )}
          {isReview ? (
            <Button size="lg" onClick={save} disabled={!!Object.keys(errors).length || saving || escribiendo || !!reintentarCambio} className="flex-1">
              {saving ? 'Guardando...' : 'Guardar respuestas'}
            </Button>
          ) : (
            <Button size="lg" onClick={next} disabled={!!error} className="flex-1">
              {fromReview ? 'Volver al resumen' : 'Continuar'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

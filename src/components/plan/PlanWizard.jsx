import { useState, useEffect } from 'react'
import Button from '../ui/Button'
import DateInput from '../ui/DateInput'
import { addDays } from '../../utils/weeks'
import OtraCarreraForm from './OtraCarreraForm'
import {
  OBJETIVOS, HORIZONTES, DIAS, MINUTOS, TIPOS_RUTINA, NIVELES, EQUIPAMIENTO, ACTIVIDAD_TIPOS, CLASES, DISTANCIAS_CARRERA,
  DISTANCIAS_RECIENTE, CARDIO_PREFERIDO, MAX_SECUNDARIOS, STEP_TEXT, COMBINACION_NOTA, REVIEW_LABEL,
  planSteps, validateStep, validateRespuestas, mostrarNotaCombinacion, emptyCarrera, sortDias, partsToHms,
  hmsToParts, stepSummary, otraCarreraTexto,
} from '../../utils/planAnswers'

// Cuestionario "Generar plan": una pregunta por pantalla (mismo diseño, barra de progreso y botón volver que
// BasicDataWizard) y al final "Revisá tus respuestas", donde recién se guarda. Las preguntas de carrera y de
// cardio preferido aparecen solo si corresponden (planSteps). Lógica y validaciones: utils/planAnswers.js.
//
// Props: initial (respuestas con las que arranca), baseline (km de Running del último mes o null), today,
// startStep (paso del borrador, o null), onChange({ step, respuestas }) en cada cambio (borrador local),
// onSave(respuestas) al confirmar, onExit() para salir sin guardar.

const REVIEW = 'revision'
const INPUT_CLASS = 'w-full bg-app-bg border border-white/10 rounded-xl px-4 py-3.5 text-app-text text-base placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'
const SMALL_INPUT = 'w-full min-w-0 bg-app-bg border border-white/10 rounded-xl px-2 py-3 text-app-text text-base text-center placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'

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

function Chip({ selected, onClick, children, disabled }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} disabled={disabled}
      className={`py-2.5 px-2 rounded-xl text-sm border transition-all min-w-0 break-words disabled:opacity-30 ${
        selected ? 'bg-app-purple border-app-purple text-white font-medium' : 'bg-app-bg border-white/10 text-app-muted'
      }`}>
      {children}
    </button>
  )
}

function HmsInput({ value, onChange, label }) {
  const p = hmsToParts(value)
  const set = (k, v) => onChange(partsToHms(k === 'h' ? v : p.h, k === 'm' ? v : p.m, k === 's' ? v : p.s))
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      <input type="number" inputMode="numeric" min="0" max="9" value={p.h} onChange={e => set('h', e.target.value)} placeholder="h" aria-label="Horas" className={SMALL_INPUT} />
      <span className="text-app-muted">:</span>
      <input type="number" inputMode="numeric" min="0" max="59" value={p.m} onChange={e => set('m', e.target.value)} placeholder="min" aria-label="Minutos" className={SMALL_INPUT} />
      <span className="text-app-muted">:</span>
      <input type="number" inputMode="numeric" min="0" max="59" value={p.s} onChange={e => set('s', e.target.value)} placeholder="s" aria-label="Segundos" className={SMALL_INPUT} />
    </div>
  )
}

const toggle = (list, key) => (list.includes(key) ? list.filter(k => k !== key) : [...list, key])

export default function PlanWizard({ initial, baseline = null, today, startStep = null, onChange, onSave, onExit }) {
  const [r, setR] = useState(initial)
  const [step, setStep] = useState(startStep ?? 'objetivoPrincipal')
  const [fromReview, setFromReview] = useState(startStep === REVIEW)
  const [touched, setTouched] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [agregandoCarrera, setAgregandoCarrera] = useState(false)

  const steps = planSteps(r)
  const isReview = step === REVIEW
  const index = isReview ? steps.length : Math.max(0, steps.indexOf(step))
  const error = isReview ? null : validateStep(step, r, today)
  const errors = isReview ? validateRespuestas(r, today) : {}
  const c = r.carrera ?? emptyCarrera(baseline)

  // Borrador local: recién después del primer cambio (abrir y salir sin tocar nada no deja borrador).
  const [dirty, setDirty] = useState(false)
  useEffect(() => { if (dirty) onChange?.({ step, respuestas: r }) }, [dirty, step, r]) // eslint-disable-line react-hooks/exhaustive-deps

  // Si un paso deja de corresponder (por ejemplo, se quitó carrera), se vuelve al primero que sí.
  useEffect(() => { if (!isReview && !steps.includes(step)) setStep(steps[0]) }, [isReview, step, steps])

  const update = (patch) => { setR(prev => ({ ...prev, ...patch })); setTouched(t => ({ ...t, [step]: true })); setDirty(true) }
  const updateCarrera = (patch) => update({ carrera: { ...c, ...patch } })

  const goTo = (s) => {
    // La carrera se arma recién cuando hace falta, con los km del historial precargados.
    if ((s.startsWith('carrera') || s === 'diaLarga') && !r.carrera) setR(prev => ({ ...prev, carrera: emptyCarrera(baseline) }))
    setStep(s)
    setDirty(true)
  }

  const next = () => {
    if (error) { setTouched(t => ({ ...t, [step]: true })); return }
    if (fromReview) {
      // Editando desde la revisión: si el cambio sumó preguntas sin responder (o dejó otra inválida), se va ahí.
      const pending = planSteps(r).find(s => validateStep(s, r, today))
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

  const renderStep = () => {
    switch (step) {
      case 'objetivoPrincipal': return (
        <div className="space-y-2">
          {OBJETIVOS.map(o => (
            <Option key={o.key} selected={r.objetivoPrincipal === o.key} onClick={() => update({
              objetivoPrincipal: o.key,
              objetivosSecundarios: (r.objetivosSecundarios ?? []).filter(k => k !== o.key),
              ...(o.key === 'carrera' ? { horizonteSemanas: null } : {}),
            })}>{o.label}</Option>
          ))}
        </div>
      )
      case 'objetivosSecundarios': {
        const sel = r.objetivosSecundarios ?? []
        return (
          <div className="space-y-2">
            {OBJETIVOS.filter(o => o.key !== r.objetivoPrincipal).map(o => (
              <Option key={o.key} selected={sel.includes(o.key)}
                onClick={() => (sel.includes(o.key) || sel.length < MAX_SECUNDARIOS) && update({ objetivosSecundarios: toggle(sel, o.key) })}>
                {o.label}
              </Option>
            ))}
            {mostrarNotaCombinacion(r) && (
              <p className="text-app-purple-light text-xs bg-app-purple/10 border border-app-purple/20 rounded-xl px-3 py-2">{COMBINACION_NOTA}</p>
            )}
          </div>
        )
      }
      case 'plazo': {
        const carrera = r.objetivoPrincipal === 'carrera'
        return (
          <div className="space-y-4">
            <div>
              <p className="text-app-muted text-xs mb-2">{carrera ? 'Fecha de la carrera' : 'Fecha objetivo (opcional)'}</p>
              <DateInput value={r.fechaObjetivo ?? ''} ariaLabel={carrera ? 'Fecha de la carrera' : 'Fecha objetivo'}
                onChange={(v, { prefill }) => { if (!prefill) update({ fechaObjetivo: v || null, ...(v ? { horizonteSemanas: null } : {}) }) }}
                min={addDays(today, 1)} placeholder="Elegí la fecha" className={`${INPUT_CLASS} h-[3.25rem]`} />
            </div>
            {!carrera && (
              <div>
                <p className="text-app-muted text-xs mb-2">O sin fecha, a cuántas semanas</p>
                <div className="grid grid-cols-3 gap-2">
                  {HORIZONTES.map(h => (
                    <Chip key={h} selected={!r.fechaObjetivo && r.horizonteSemanas === h}
                      onClick={() => update({ horizonteSemanas: h, fechaObjetivo: null })}>{h} semanas</Chip>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      }
      case 'diasDisponibles': return (
        <div className="grid grid-cols-4 gap-2">
          {DIAS.map(d => (
            <Chip key={d.key} selected={(r.diasDisponibles ?? []).includes(d.key)}
              onClick={() => update({ diasDisponibles: sortDias(toggle(r.diasDisponibles ?? [], d.key)) })}>{d.label}</Chip>
          ))}
        </div>
      )
      case 'minutosPorSesion': return (
        <div className="grid grid-cols-3 gap-2">
          {MINUTOS.map(m => <Chip key={m} selected={r.minutosPorSesion === m} onClick={() => update({ minutosPorSesion: m })}>{m} min</Chip>)}
        </div>
      )
      case 'tipoRutina': return (
        <div className="space-y-2">
          {TIPOS_RUTINA.map(t => <Option key={t.key} selected={r.tipoRutina === t.key} sub={t.desc} onClick={() => update({ tipoRutina: t.key })}>{t.label}</Option>)}
        </div>
      )
      case 'nivel': return (
        <div className="space-y-2">
          {NIVELES.map(n => <Option key={n.key} selected={r.nivel === n.key} sub={n.desc} onClick={() => update({ nivel: n.key })}>{n.label}</Option>)}
        </div>
      )
      case 'equipamiento': return (
        <div className="space-y-2">
          {EQUIPAMIENTO.map(e => <Option key={e.key} selected={r.equipamiento === e.key} onClick={() => update({ equipamiento: e.key })}>{e.label}</Option>)}
        </div>
      )
      case 'lesiones': return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Chip selected={r.lesiones?.tiene === false} onClick={() => update({ lesiones: { tiene: false, detalle: '' } })}>No</Chip>
            <Chip selected={r.lesiones?.tiene === true} onClick={() => update({ lesiones: { tiene: true, detalle: r.lesiones?.detalle ?? '' } })}>Sí</Chip>
          </div>
          {r.lesiones?.tiene === true && (
            <textarea autoFocus rows={2} value={r.lesiones.detalle ?? ''} placeholder="Por ejemplo: dolor de rodilla derecha"
              onChange={e => update({ lesiones: { tiene: true, detalle: e.target.value } })}
              className={`${INPUT_CLASS} resize-none text-sm`} />
          )}
        </div>
      )
      case 'actividadesFijas': {
        const list = r.actividadesFijas ?? []
        const setAt = (i, patch) => update({ actividadesFijas: list.map((a, j) => (j === i ? { ...a, ...patch } : a)) })
        const dias = sortDias(r.diasDisponibles)
        return (
          <div className="space-y-3">
            {list.map((a, i) => (
              <div key={i} className="bg-app-surface rounded-xl p-3 space-y-2 border border-white/5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-app-text text-sm font-medium">Actividad {i + 1}</p>
                  <button type="button" onClick={() => update({ actividadesFijas: list.filter((_, j) => j !== i) })} className="text-app-muted text-xs underline">Quitar</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {dias.map(d => <Chip key={d} selected={a.dia === d} onClick={() => setAt(i, { dia: d })}>{DIAS.find(x => x.key === d).label}</Chip>)}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ACTIVIDAD_TIPOS.map(t => <Chip key={t.key} selected={a.tipo === t.key} onClick={() => setAt(i, { tipo: t.key, nombre: '' })}>{t.label}</Chip>)}
                </div>
                {a.tipo === 'clase' && (
                  <div className="flex flex-wrap gap-1.5">
                    {CLASES.map(cl => <Chip key={cl} selected={a.nombre === cl} onClick={() => setAt(i, { nombre: cl })}>{cl}</Chip>)}
                  </div>
                )}
                {a.tipo === 'deporte' && (
                  <input value={a.nombre ?? ''} onChange={e => setAt(i, { nombre: e.target.value })} placeholder="¿Qué deporte?" className={`${INPUT_CLASS} text-sm py-2.5`} />
                )}
                <input type="number" inputMode="numeric" min="1" value={a.minutos ?? ''} onChange={e => setAt(i, { minutos: e.target.value })}
                  placeholder="Minutos (opcional)" className={`${INPUT_CLASS} text-sm py-2.5`} />
              </div>
            ))}
            <Button variant="secondary" size="md" className="w-full"
              onClick={() => update({ actividadesFijas: [...list, { dia: dias[0] ?? null, tipo: 'clase', nombre: '', minutos: '' }] })}>
              + Agregar actividad
            </Button>
            {!list.length && <p className="text-app-muted/70 text-xs text-center">Si no tenés ninguna, seguí.</p>}
          </div>
        )
      }
      case 'carreraObjetivo': return (
        <div className="space-y-4">
          <div>
            <p className="text-app-muted text-xs mb-2">Distancia</p>
            <div className="grid grid-cols-4 gap-2">
              {DISTANCIAS_CARRERA.map(d => <Chip key={d} selected={c.distancia === d} onClick={() => updateCarrera({ distancia: d })}>{d}</Chip>)}
            </div>
          </div>
          <div>
            <p className="text-app-muted text-xs mb-2">Meta</p>
            <div className="grid grid-cols-2 gap-2">
              <Chip selected={c.meta === 'terminar'} onClick={() => updateCarrera({ meta: 'terminar' })}>Terminarla</Chip>
              <Chip selected={c.meta === 'tiempo'} onClick={() => updateCarrera({ meta: 'tiempo' })}>Tiempo objetivo</Chip>
            </div>
            {c.meta === 'tiempo' && <div className="mt-2"><HmsInput label="Tiempo objetivo" value={c.tiempoObjetivo} onChange={v => updateCarrera({ tiempoObjetivo: v })} /></div>}
          </div>
        </div>
      )
      case 'carreraVolumen': return (
        <div className="space-y-4">
          <label className="block">
            <span className="text-app-muted text-xs mb-2 block">Km por semana (promedio actual)</span>
            <input inputMode="decimal" value={c.kmSemanaActual ?? ''} onChange={e => updateCarrera({ kmSemanaActual: e.target.value })} placeholder="0" className={INPUT_CLASS} />
          </label>
          <label className="block">
            <span className="text-app-muted text-xs mb-2 block">Salida más larga del último mes (km)</span>
            <input inputMode="decimal" value={c.largaActualKm ?? ''} onChange={e => updateCarrera({ largaActualKm: e.target.value })} placeholder="0" className={INPUT_CLASS} />
          </label>
          {baseline && <p className="text-app-purple-light text-xs">Calculado con tus carreras de los últimos 30 días.</p>}
        </div>
      )
      case 'carreraExperiencia': return (
        <div className="space-y-4">
          <div>
            <p className="text-app-muted text-xs mb-2">¿Ya corriste 21K alguna vez?</p>
            <div className="grid grid-cols-2 gap-2">
              <Chip selected={c.yaCorrio21k === true} onClick={() => updateCarrera({ yaCorrio21k: true })}>Sí</Chip>
              <Chip selected={c.yaCorrio21k === false} onClick={() => updateCarrera({ yaCorrio21k: false })}>No</Chip>
            </div>
          </div>
          <div>
            <p className="text-app-muted text-xs mb-2">Un tiempo reciente (opcional)</p>
            {c.tiempoReciente ? (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {DISTANCIAS_RECIENTE.map(d => <Chip key={d} selected={c.tiempoReciente.distancia === d} onClick={() => updateCarrera({ tiempoReciente: { ...c.tiempoReciente, distancia: d } })}>{d}</Chip>)}
                </div>
                <HmsInput label="Tiempo reciente" value={c.tiempoReciente.tiempo} onChange={v => updateCarrera({ tiempoReciente: { ...c.tiempoReciente, tiempo: v } })} />
                <button type="button" onClick={() => updateCarrera({ tiempoReciente: null })} className="text-app-muted text-xs underline">Quitar tiempo reciente</button>
              </div>
            ) : (
              <Button variant="secondary" size="md" className="w-full" onClick={() => updateCarrera({ tiempoReciente: { distancia: null, tiempo: null } })}>+ Agregar un tiempo</Button>
            )}
          </div>
        </div>
      )
      case 'diaLarga': return (
        <div className="grid grid-cols-4 gap-2">
          {sortDias(r.diasDisponibles).map(d => (
            <Chip key={d} selected={c.diaLarga === d} onClick={() => updateCarrera({ diaLarga: d })}>{DIAS.find(x => x.key === d).label}</Chip>
          ))}
        </div>
      )
      case 'otrasCarreras': {
        const lista = r.otrasCarreras ?? []
        return (
          <div className="space-y-3">
            {lista.map(oc => (
              <div key={oc.id} className="bg-app-surface rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border border-white/5 min-w-0">
                <p className="text-app-text text-sm min-w-0 break-words">{otraCarreraTexto(oc)}</p>
                <button type="button" onClick={() => update({ otrasCarreras: lista.filter(x => x.id !== oc.id) })} className="text-app-muted text-xs underline shrink-0">Quitar</button>
              </div>
            ))}
            {agregandoCarrera ? (
              <OtraCarreraForm respuestas={r} today={today} otras={lista} onCancelar={() => setAgregandoCarrera(false)}
                onGuardar={(oc) => { update({ otrasCarreras: [...lista, oc].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)) }); setAgregandoCarrera(false) }} />
            ) : (
              <Button variant="secondary" size="md" className="w-full" onClick={() => setAgregandoCarrera(true)}>+ Agregar carrera</Button>
            )}
            {!lista.length && !agregandoCarrera && <p className="text-app-muted/70 text-xs text-center">Si no tenés ninguna, seguí.</p>}
          </div>
        )
      }
      case 'cardioPreferido': return (
        <div className="grid grid-cols-2 gap-2">
          {CARDIO_PREFERIDO.map(o => (
            <Chip key={o.key} selected={(r.cardioPreferido ?? []).includes(o.key)} onClick={() => update({ cardioPreferido: toggle(r.cardioPreferido ?? [], o.key) })}>{o.label}</Chip>
          ))}
        </div>
      )
      default: return null
    }
  }

  const text = isReview ? { title: 'Revisá tus respuestas', subtitle: 'Tocá "Editar" para cambiar cualquiera' } : STEP_TEXT[step]
  const plazoSubtitle = step === 'plazo' ? (r.objetivoPrincipal === 'carrera' ? 'La fecha de tu carrera' : 'Una fecha objetivo o un horizonte sin fecha') : text.subtitle

  return (
    <div className="min-h-screen bg-app-bg flex justify-center">
      <div className="w-full max-w-mobile flex flex-col px-6 py-8">
        <div className="flex gap-1.5 mb-6" aria-hidden="true">
          {[...steps, REVIEW].map((s, i) => (
            <div key={s} className={`h-1 flex-1 rounded-full transition-all ${i <= index ? 'bg-app-purple' : 'bg-app-surface'}`} />
          ))}
        </div>

        <div className="flex-1">
          <div className="flex items-center justify-between gap-3 mb-1">
            <p className="text-app-muted text-xs">{isReview ? 'Último paso' : `${index + 1} / ${steps.length}`}</p>
            <button type="button" onClick={onExit} className="text-app-muted text-xs underline">Salir</button>
          </div>
          <h2 className="text-app-text text-xl font-bold mb-1">{text.title}</h2>
          {plazoSubtitle && <p className="text-app-muted text-sm mb-6">{plazoSubtitle}</p>}

          {isReview ? (
            <div className="space-y-2">
              {steps.map(s => (
                <div key={s} className="bg-app-surface rounded-xl px-3 py-2.5 flex items-start justify-between gap-3 border border-white/5">
                  <div className="min-w-0">
                    <p className="text-app-muted text-xs">{REVIEW_LABEL[s]}</p>
                    <p className="text-app-text text-sm min-w-0 break-words">{stepSummary(s, r)}</p>
                    {errors[s] && <p className="text-app-coral text-xs mt-0.5">{errors[s]}</p>}
                  </div>
                  <button type="button" onClick={() => { setFromReview(true); setTouched(t => ({ ...t, [s]: true })); goTo(s) }} className="text-app-purple-light text-xs underline shrink-0 py-1">Editar</button>
                </div>
              ))}
            </div>
          ) : renderStep()}

          {!isReview && error && touched[step] && <p className="text-app-coral text-xs mt-3">{error}</p>}
          {saveError && <p className="text-app-coral text-xs mt-4">{saveError}</p>}
        </div>

        <div className="flex gap-3 mt-8">
          {(index > 0 || fromReview) && (
            <Button variant="secondary" size="md" onClick={back} className="w-16">←</Button>
          )}
          {isReview ? (
            <Button size="lg" onClick={save} disabled={!!Object.keys(errors).length || saving} className="flex-1">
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

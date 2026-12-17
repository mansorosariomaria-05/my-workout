import { useState, useEffect } from 'react'
import Button from '../ui/Button'
import DateInput from '../ui/DateInput'
import { addDays } from '../../utils/weeks'
import {
  OBJETIVOS, HORIZONTES, DIAS, MINUTOS, TIPOS_RUTINA, NIVELES, EQUIPAMIENTO, ACTIVIDAD_TIPOS, CLASES,
  CARDIO_PREFERIDO, MAX_SECUNDARIOS, STEP_TEXT, REVIEW_LABEL,
  planSteps, validateStep, validateRespuestas, sortDias, stepSummary,
} from '../../utils/planAnswers'

// Cuestionario "Generar plan": una pregunta por pantalla (mismo diseño, barra de progreso y botón volver que
// BasicDataWizard) y al final "Revisá tus respuestas", donde recién se guarda. La pregunta de cardio preferido
// aparece solo si corresponde (planSteps). Lógica y validaciones: utils/planAnswers.js.
//
// Props: initial (respuestas con las que arranca), today, startStep (paso del borrador, o null),
// onChange({ step, respuestas }) en cada cambio (borrador local), onSave(respuestas) al confirmar, onExit() para
// salir sin guardar.

const REVIEW = 'revision'
const INPUT_CLASS = 'w-full bg-app-bg border border-white/10 rounded-xl px-4 py-3.5 text-app-text text-base placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'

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

const toggle = (list, key) => (list.includes(key) ? list.filter(k => k !== key) : [...list, key])

export default function PlanWizard({ initial, today, startStep = null, onChange, onSave, onExit }) {
  const [r, setR] = useState(initial)
  const [step, setStep] = useState(startStep ?? 'objetivoPrincipal')
  const [fromReview, setFromReview] = useState(startStep === REVIEW)
  const [touched, setTouched] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const steps = planSteps(r)
  const isReview = step === REVIEW
  const index = isReview ? steps.length : Math.max(0, steps.indexOf(step))
  const error = isReview ? null : validateStep(step, r, today)
  const errors = isReview ? validateRespuestas(r, today) : {}

  // Borrador local: recién después del primer cambio (abrir y salir sin tocar nada no deja borrador).
  const [dirty, setDirty] = useState(false)
  useEffect(() => { if (dirty) onChange?.({ step, respuestas: r }) }, [dirty, step, r]) // eslint-disable-line react-hooks/exhaustive-deps

  // Si un paso deja de corresponder (por ejemplo, se quitó reducir grasa), se vuelve al primero que sí.
  useEffect(() => { if (!isReview && !steps.includes(step)) setStep(steps[0]) }, [isReview, step, steps])

  const update = (patch) => { setR(prev => ({ ...prev, ...patch })); setTouched(t => ({ ...t, [step]: true })); setDirty(true) }

  const goTo = (s) => {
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
          </div>
        )
      }
      case 'plazo': return (
        <div className="space-y-4">
          <div>
            <p className="text-app-muted text-xs mb-2">Fecha objetivo (opcional)</p>
            <DateInput value={r.fechaObjetivo ?? ''} ariaLabel="Fecha objetivo"
              onChange={(v, { prefill }) => { if (!prefill) update({ fechaObjetivo: v || null, ...(v ? { horizonteSemanas: null } : {}) }) }}
              min={addDays(today, 1)} placeholder="Elegí la fecha" className={`${INPUT_CLASS} h-[3.25rem]`} />
          </div>
          <div>
            <p className="text-app-muted text-xs mb-2">O sin fecha, a cuántas semanas</p>
            <div className="grid grid-cols-3 gap-2">
              {HORIZONTES.map(h => (
                <Chip key={h} selected={!r.fechaObjetivo && r.horizonteSemanas === h}
                  onClick={() => update({ horizonteSemanas: h, fechaObjetivo: null })}>{h} semanas</Chip>
              ))}
            </div>
          </div>
        </div>
      )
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
  const plazoSubtitle = step === 'plazo' ? 'Una fecha objetivo o un horizonte sin fecha' : text.subtitle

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

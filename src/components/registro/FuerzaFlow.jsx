import { useState, useEffect, useRef } from 'react'
import { exercises, MUSCLE_GROUPS, STRENGTH_MUSCLE_GROUPS, coincideNombre, indicePorNombre, nombreActual } from '../../data/exercises'
import { isTrainedMuscle, getExerciseTipo } from '../../utils/exerciseTipo'
import { builtinRoutines } from '../../data/routines'
import { getProgressionAdvice, esfuerzoUltimaFuerza, TEXTO_FRENO } from '../../utils/progression'
import { armarGruposPlan, descansoPorDefecto, TEXTO_PAR } from '../../utils/superseries'
import { normalizeRespuestas } from '../../utils/planAnswers'
import { usePlan } from '../../hooks/usePlan'
import { textoAdaptacion, semanaGuardada, idsDeSesion, aplicarMaquinas, aplicarCorta, seriesDeRutina } from '../../utils/weekPlan/semanasPlan'
import { progressOptionsForSet, selectPreloadSets, addCommonSet } from '../../utils/progressSet'
import {
  generateRoutineDetailed, routineNotices, suggestNextExercise, MUSCLE_BLOCKS, blockedMuscles, toggleGeneratorBlock,
  generatorCountOptions, generatedRoutineMuscles, EQUIP_OPTIONS,
} from '../../utils/routineGenerator'
import { nombreSesion } from '../../utils/sessionName'
import { normalizeIdList } from '../../utils/exerciseAliases'
import { applyDeloadMultiplier } from '../../utils/weights'
import { reduceWeight, bajaPorParate, textoBaja } from '../../utils/returnRoutine'
import { getReturnState } from '../../utils/reentry'
import { getInactivityInfo } from '../../utils/inactivity'
import { getExerciseUnit, formatSetText, DEFAULT_SECS } from '../../utils/exerciseUnit'
import { todayStr } from '../../utils/dates'
import { formatKg } from '../../utils/format'
import { useAuthContext } from '../../context/AuthContext'
import { getCustomExercises, saveCustomExercise, getCustomRoutines } from '../../services/db'
import { Plus } from 'lucide-react'
import Modal from '../ui/Modal'

const REST_OPTIONS   = [30, 45, 60, 75, 90, 120, 150, 180]
const LEVEL_ORDER    = ['A', 'B', 'C', 'D']
const exDisplayName  = (e) => e.zone ? `${e.name} (${e.zone})` : e.name
const TREN_INFERIOR  = ['Glúteos', 'Isquios', 'Cuádriceps', 'Abductores', 'Aductores', 'Gemelos']
const TREN_SUPERIOR  = ['Espalda', 'Pecho', 'Hombros', 'Bíceps', 'Tríceps']
const CORE           = ['Abdominales', 'Core & Estabilidad']

function intercalateExercises(exList) {
  const byLevel = arr => [...arr].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level))
  const inferior = byLevel(exList.filter(e => TREN_INFERIOR.includes(e.muscle)))
  const superior = byLevel(exList.filter(e => TREN_SUPERIOR.includes(e.muscle)))
  const core     = byLevel(exList.filter(e => CORE.includes(e.muscle)))
  const other    = byLevel(exList.filter(e =>
    !TREN_INFERIOR.includes(e.muscle) && !TREN_SUPERIOR.includes(e.muscle) && !CORE.includes(e.muscle)
  ))
  let main = []
  if (inferior.length > 0 && superior.length > 0) {
    const maxLen = Math.max(inferior.length, superior.length)
    for (let i = 0; i < maxLen; i++) {
      if (i < inferior.length) main.push(inferior[i])
      if (i < superior.length) main.push(superior[i])
    }
  } else {
    main = byLevel([...inferior, ...superior, ...other])
  }
  return [...main, ...core]
}

function playBeep(freq = 880, dur = 0.12) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.connect(g); g.connect(ctx.destination)
    osc.frequency.value = freq
    g.gain.setValueAtTime(0.4, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur)
    osc.start(); osc.stop(ctx.currentTime + dur)
  } catch (_) {}
}
function doVibrate(ms = 200) { try { navigator.vibrate?.(ms) } catch (_) {} }

function InlineRestTimer({ totalSec, onDone, onSkip }) {
  const [sec, setSec] = useState(totalSec)
  const ivRef = useRef(null)

  useEffect(() => {
    ivRef.current = setInterval(() => {
      setSec(s => {
        if (s <= 1) { clearInterval(ivRef.current); playBeep(); doVibrate(300); onDone?.(); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(ivRef.current)
  }, [])

  const pct    = ((totalSec - sec) / totalSec) * 100
  const radius = 26
  const circ   = 2 * Math.PI * radius
  const dash   = circ - (pct / 100) * circ
  const color  = sec <= 10 ? '#E05252' : '#40916C'
  const min    = Math.floor(sec / 60)
  const s      = String(sec % 60).padStart(2, '0')

  return (
    <div className="flex items-center gap-3 px-3 py-2 bg-app-bg rounded-xl my-2 border border-white/8">
      <div className="relative w-12 h-12 shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 60 60">
          <circle cx="30" cy="30" r={radius} fill="none" stroke="#1A1A26" strokeWidth="5" />
          <circle cx="30" cy="30" r={radius} fill="none" stroke={color} strokeWidth="5"
            strokeDasharray={circ} strokeDashoffset={dash} strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[11px] font-bold" style={{ color }}>{min}:{s}</span>
        </div>
      </div>
      <span className="flex-1 text-app-muted text-xs">Descansando...</span>
      <button onClick={onSkip} className="py-1.5 px-3 rounded-xl bg-app-elevated text-app-muted text-xs border border-white/8">
        Saltar
      </button>
    </div>
  )
}

function ExerciseHistoryModal({ sessions, unit = 'reps' }) {
  if (!sessions?.length) {
    return <p className="text-app-muted/50 text-sm text-center py-4">Sin historial aún</p>
  }
  const globalMax = Math.max(
    0, ...sessions.flatMap(s => s.sets?.map(st => Number(st.weight) || 0) ?? [])
  )
  return (
    <div className="space-y-3">
      {sessions.slice(0, 5).map((s, i) => (
        <div key={i} className="bg-app-bg rounded-xl px-3 py-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-app-muted text-xs">{s.date}</span>
            {i === 0 && <span className="text-app-gold text-[10px] font-medium">Más reciente</span>}
          </div>
          <div className="space-y-0.5">
            {s.sets?.map((set, j) => {
              const w = Number(set.weight) || 0
              return (
                <div key={j} className="flex items-center gap-2">
                  <span className="text-app-muted/50 text-[10px] w-5 shrink-0">S{j + 1}</span>
                  <span className="text-app-text text-xs">{formatSetText(set, unit)}</span>
                  {w > 0 && w === globalMax && <span className="text-[9px] bg-app-gold/20 text-app-gold px-1.5 py-0.5 rounded-full">PR</span>}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function ExerciseCard({ ex, exData, onChange, onRemove, onSwapToAlt, onReplace, origExName, pr, lastSession, progressionAdvice, restSec, deloadActive, learnedWeights, allSessions }) {
  const lastSets    = lastSession?.sets
  const unit        = getExerciseUnit(exData) // 'reps' | 'secs' — viene del ejercicio, no de un botón
  const isSecs      = unit === 'secs'
  const [showPicker, setShowPicker]         = useState(false)
  const [restRunning, setRestRunning]       = useState(false)
  const [showHistory, setShowHistory]       = useState(false)
  const { sets } = exData
  // Descanso: el elegido a mano (restSecs) o el de superseries.js (null = primero de un par: sin timer, se pasa
  // directo al otro ejercicio; con ✏️ se puede poner uno igual).
  const currentRestSecs = exData.restSecs ?? restSec

  // ── Serie de progreso (serie verde) ────────────────────────────────────────────────────────────────────
  // La precarga es la última sesión tal cual. Cuando corresponde progresar (getProgressionAdvice: aproximación,
  // escalera, doble progresión, modo regreso y bono por salto), la sugerencia se aplica sobre la serie que indica
  // `progressionAdvice.setIndex`: al montar se la marca (_progress = sus opciones [+ peso | + reps], calculadas con
  // progressOptionsForSet sobre los valores precargados) y se muestra en verde. Nunca se agrega una fila.
  //   · Tocar una opción aplica sus valores a esa serie (_opt = la elegida). Editarla a mano también vale.
  //   · Si no se toca, la serie queda (y se guarda) con los valores precargados.
  //   · Borrarla la borra como a cualquier otra: progressMarked evita que la sugerencia se mueva a otra serie en
  //     esta sesión (viaja en el borrador; se quita al guardar).
  // REGLA: nunca se sugiere un peso menor al de la serie.
  const targetIdx = progressionAdvice?.suggest ? progressionAdvice.setIndex : null
  const markOptions = targetIdx != null && sets[targetIdx]
    ? progressOptionsForSet({ sets, index: targetIdx, advice: progressionAdvice, level: ex.level, equip: ex.equip, learnedWeights, unit })
    : null
  const shouldMark = !exData.progressMarked && !sets.some(s => s._progress) && !!markOptions?.defaultKey
  useEffect(() => {
    if (!shouldMark) return
    onChange({
      ...exData,
      progressMarked: true,
      sets: sets.map((s, i) => (i === targetIdx ? { ...s, _progress: { weight: markOptions.weight, reps: markOptions.reps } } : s)),
    })
  }, [shouldMark]) // eslint-disable-line react-hooks/exhaustive-deps

  const updateSet = (i, field, val) => {
    onChange({ ...exData, sets: sets.map((s, idx) => (idx === i ? { ...s, [field]: val === '' ? '' : Number(val) } : s)) })
  }

  // Tocar una opción aplica sus valores a la serie verde (sigue en verde, con la opción marcada).
  const chooseOption = (i, key) => {
    const o = sets[i]?._progress?.[key]
    if (!o) return
    onChange({ ...exData, sets: sets.map((s, idx) => (idx === i ? { ...s, reps: o.reps, weight: o.weight, _opt: key } : s)) })
  }

  // "+ Serie": agrega una serie común, copia de la última (mismo peso y reps), sin verde.
  const addSet = () => onChange({ ...exData, sets: addCommonSet(sets) })
  const removeSet = (i) => {
    if (sets.length <= 1) return
    onChange({ ...exData, sets: sets.filter((_, idx) => idx !== i) })
  }
  const maxWeight = Math.max(0, ...sets.map(s => Number(s.weight) || 0))
  const deloadPreview = deloadActive && maxWeight > 0 ? applyDeloadMultiplier(maxWeight, learnedWeights ?? []) : null

  const setRestSecs = (secs) => { onChange({ ...exData, restSecs: secs }); setShowPicker(false) }

  return (
    <div className="bg-app-elevated rounded-xl p-4 mb-3 animate-fadeIn">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-app-text font-semibold text-sm min-w-0 break-words">{ex.name}</p>
          </div>
          <div className="flex gap-2 mt-0.5 flex-wrap">
            <span className="text-app-muted text-xs">{ex.muscle}</span>
            <span className="text-app-muted/40 text-xs">·</span>
            <span className="text-app-purple-light/70 text-xs">{ex.level}</span>
            <button onClick={() => setShowHistory(true)} className="text-[10px] text-app-muted/60 underline underline-offset-2">
              📊 Historial
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onReplace}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-app-purple/20 border border-app-purple/30 text-app-purple-light text-xs font-medium active:opacity-70 transition-opacity"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            Cambiar
          </button>
          <button onClick={onRemove} className="text-app-muted/40 p-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-2 flex-wrap">
        {pr > 0 && <span className="text-app-gold text-xs font-medium">PR: {formatKg(pr)}</span>}
        {pr > 0 && maxWeight > 0 && maxWeight >= pr && (
          <span className="text-xs bg-app-gold/20 text-app-gold px-2 py-0.5 rounded-full font-medium">¡Nuevo récord! 🏆</span>
        )}
      </div>

      {!progressionAdvice?.hasHistory && !progressionAdvice?.noProgression && (
        <div className="bg-app-purple/10 border border-app-purple/20 rounded-lg px-3 py-1.5 mb-2">
          <p className="text-app-purple-light text-xs">
            💡 Primera vez con este ejercicio. {isSecs ? 'Empezá con los segundos sugeridos y sumá peso solo si podés sostenerlos con buena forma.' : 'Empezá con las reps sugeridas y elegí un peso con el que puedas completarlas con buena forma.'}
          </p>
        </div>
      )}
      {progressionAdvice?.frenado && (
        <p className="text-app-amber text-xs mb-2">{TEXTO_FRENO}</p>
      )}
      {progressionAdvice?.hasHistory && progressionAdvice.returnActive && (
        <p className="text-app-green-light text-xs mb-2">🔁 Volviendo a tu nivel ({formatKg(progressionAdvice.preGapLevel)})</p>
      )}
      {progressionAdvice?.hasHistory && !progressionAdvice.suggest && !progressionAdvice.noProgression && (
        progressionAdvice.pattern === 'ladder' ? (
          <p className="text-app-purple-light/60 text-xs mb-2">
            Objetivo: {progressionAdvice.repsMin} reps en las series de {formatKg(progressionAdvice.ladderWeight)}
          </p>
        ) : progressionAdvice.effectiveThreshold != null ? (
          <p className="text-app-purple-light/60 text-xs mb-2">
            Objetivo: {progressionAdvice.effectiveThreshold} reps por serie
          </p>
        ) : (
          <p className="text-app-purple-light/60 text-xs mb-2">✓ Mantené el peso, vas bien.</p>
        )
      )}
      {progressionAdvice?.hasHistory && progressionAdvice.suggest && !exData.progressMarked && !markOptions?.defaultKey && (
        <p className="text-app-purple-light/60 text-xs mb-2">✓ Mantené el peso, vas bien.</p>
      )}

      {deloadActive && (
        <div className="bg-app-purple/10 border border-app-purple/20 rounded-lg px-3 py-1.5 mb-2">
          <p className="text-app-purple-light text-xs">
            Semana de descarga: probá con ~{deloadPreview != null ? formatKg(deloadPreview) : '—'}
          </p>
        </div>
      )}

      <div className="space-y-1">
        <div className="grid grid-cols-3 gap-1 text-app-muted text-[10px] font-medium px-1">
          <span>Serie</span>
          <span className="text-center">{isSecs ? 'Seg' : 'Reps'}</span>
          <span className="text-center">{isSecs ? 'Peso (kg) opc.' : 'Peso (kg)'}</span>
        </div>
        {sets.map((s, i) => {
          const opts = s._progress ?? null
          const isProgress = !!opts
          const selected = s._opt
          const inputCls = isProgress
            ? 'border-app-green-light/50 focus:border-app-green-light'
            : 'border-white/8 focus:border-app-purple/50'
          return (
            <div
              key={i}
              data-progress={isProgress ? (selected ? 'applied' : 'suggested') : undefined}
              className={isProgress ? 'rounded-lg border border-app-green-light/40 bg-app-green/10 p-1 space-y-1' : ''}
            >
              <div className="grid grid-cols-3 gap-1 items-center">
                <button
                  onClick={() => removeSet(i)}
                  aria-label={`Eliminar serie ${i + 1}`}
                  className={`relative bg-app-bg rounded-lg py-2 text-xs font-medium ${isProgress ? 'text-app-green-light' : 'text-app-muted'}`}
                >
                  {i + 1}
                  {sets.length > 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 flex items-center justify-center rounded-full text-white"
                      style={{ width: 12, height: 12, fontSize: 8, lineHeight: 1, backgroundColor: '#E57373' }}
                    >
                      ✕
                    </span>
                  )}
                </button>
                <input type="number" aria-label={isSecs ? 'Segundos' : 'Repeticiones'} value={s.reps ?? ''} onChange={e => updateSet(i, 'reps', e.target.value)}
                  className={`bg-app-bg border rounded-lg py-2 text-app-text text-sm text-center focus:outline-none ${inputCls}`}
                />
                <input type="number" step="0.5" aria-label="Peso en kilos" value={s.weight ?? ''} onChange={e => updateSet(i, 'weight', e.target.value)}
                  placeholder={lastSets?.[0]?.weight ?? '0'}
                  className={`bg-app-bg border rounded-lg py-2 text-app-text text-sm text-center focus:outline-none ${inputCls}`}
                />
              </div>
              {isProgress && (opts.weight || opts.reps) && (
                <div className="flex items-center gap-1 px-0.5" role="group" aria-label="Tipo de progresión">
                  {['weight', 'reps'].filter(k => opts[k]).map(k => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={selected === k}
                      onClick={() => chooseOption(i, k)}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                        selected === k
                          ? 'bg-app-green-light/25 border-app-green-light text-app-green-light'
                          : 'bg-app-bg border-white/10 text-app-muted'
                      }`}
                    >
                      {k === 'weight' ? '+ peso' : isSecs ? '+ seg' : '+ reps'}
                    </button>
                  ))}
                </div>
              )}
              {isProgress && !selected && (
                <p className="text-[10px] text-app-green-light/80 px-0.5 leading-tight">Podés progresar en esta serie: tocá una opción para aplicarla.</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-2 mt-3">
        <button onClick={addSet} className="flex-1 py-2 rounded-xl bg-app-bg text-app-muted text-xs border border-white/8">
          + Serie
        </button>
        <div className="flex-1 flex gap-1">
          {currentRestSecs == null ? (
            <span className="flex-1 py-2 px-1 rounded-xl text-[11px] text-center border border-white/5 bg-app-bg text-app-muted/70 min-w-0 break-words">
              Pasá al siguiente
            </span>
          ) : (
            <button
              onClick={() => { if (!restRunning) { setRestRunning(true); setShowPicker(false) } }}
              className={`flex-1 py-2 rounded-xl text-xs border transition-all ${
                restRunning ? 'bg-app-bg border-white/5 text-app-muted/40 cursor-default' : 'bg-app-purple/20 text-app-purple-light border-app-purple/20'
              }`}
            >
              ⏱ {Math.floor(currentRestSecs / 60)}:{String(currentRestSecs % 60).padStart(2, '0')}
            </button>
          )}
          <button onClick={() => { setShowPicker(p => !p); setRestRunning(false) }}
            className="px-2.5 py-2 rounded-xl bg-app-bg border border-white/8 text-app-muted text-xs"
          >✏️</button>
        </div>
      </div>

      {showPicker && (
        <div className="mt-2 grid grid-cols-4 gap-1">
          {REST_OPTIONS.map(s => (
            <button key={s} onClick={() => setRestSecs(s)}
              className={`py-1.5 rounded-lg text-xs ${currentRestSecs === s ? 'bg-app-purple text-white' : 'bg-app-bg border border-white/8 text-app-muted'}`}
            >
              {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
            </button>
          ))}
        </div>
      )}

      {restRunning && currentRestSecs != null && (
        <InlineRestTimer totalSec={currentRestSecs} onDone={() => setRestRunning(false)} onSkip={() => setRestRunning(false)} />
      )}

      {origExName ? (
        <button
          onClick={onSwapToAlt}
          className="w-full mt-2 py-2 px-3 rounded-lg border border-app-purple/30 bg-app-purple/10 text-app-purple-light text-xs font-medium text-left active:opacity-70 transition-opacity"
        >
          ↩ Volver: {origExName}
        </button>
      ) : ex.alt && ex.alt !== ex.name ? (
        <button
          onClick={onSwapToAlt}
          className="w-full mt-2 py-2 px-3 rounded-lg border border-app-purple/30 bg-app-purple/10 text-app-purple-light text-xs font-medium text-left active:opacity-70 transition-opacity"
        >
          Alternativa: {nombreActual(ex.alt)}
        </button>
      ) : null}

      <Modal isOpen={showHistory} onClose={() => setShowHistory(false)} title={`Historial · ${ex.name}`}>
        <ExerciseHistoryModal sessions={allSessions} unit={unit} />
      </Modal>
    </div>
  )
}

export default function FuerzaFlow({ data, onChange, profile, workoutsHook, deloadHook, initialRoutineId, initialPlan = null, onTimerStart }) {
  const { user } = useAuthContext()
  const [mode, setMode]               = useState(data.mode ?? 'libre')
  const [selectedMuscles, setSelectedMuscles] = useState(data.selectedMuscles ?? [])
  const [selectedRoutine] = useState(data.selectedRoutine ?? '')
  const [expandedRoutine, setExpandedRoutine] = useState(null)
  const [replacingIndex, setReplacingIndex] = useState(-1)
  const [replaceSearch, setReplaceSearch]   = useState('')
  const [showAddPanel, setShowAddPanel]     = useState(false)
  const [addMuscles, setAddMuscles]         = useState([])
  const [cintas, setCintas]           = useState(data.cintas ?? false)
  const [genMuscles, setGenMuscles]     = useState([])
  const [genBlocks, setGenBlocks]       = useState([])
  const [genCount, setGenCount]         = useState(4)
  const [genEquip, setGenEquip]         = useState('Gym completo')
  const [genGenerated, setGenGenerated] = useState(null)
  const [genNotices, setGenNotices]     = useState([]) // avisos de rutina incompleta
  const [customExercises, setCustomExercises] = useState([])
  const [newExFormContext, setNewExFormContext] = useState(null) // null | 'libre' | 'panel'
  const [newExFormName, setNewExFormName]     = useState('')
  const [newExFormMuscle, setNewExFormMuscle] = useState('')
  const [routineLoading, setRoutineLoading]   = useState(false)
  const [routineLoadError, setRoutineLoadError] = useState(null)
  const [suggestion, setSuggestion]           = useState(null) // null | 'empty' | { exercise, reason }
  const [suggestExcludeIds, setSuggestExcludeIds] = useState([])
  const { getLastWeightsForExercise, getExerciseSessions, getPRForExercise, getLearnedWeights, workouts } = workoutsHook
  const { isActive: deloadActive } = deloadHook

  // Ejercicios propios del usuario para la lista de "Agregar ejercicio". Solo lectura: montar el flujo nunca borra
  // nada. Sin conexión (o si la lectura falla) se sigue con la lista vacía.
  useEffect(() => {
    if (!user?.uid) return
    let cancelled = false
    getCustomExercises(user.uid)
      .then(customs => { if (!cancelled) setCustomExercises(customs) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [user?.uid])

  // "Peso en la espalda baja" del plan guardado (evitar.espalda): el generador y la sugerencia sacan los de CARGA_LUMBAR_IDS.
  const { plan, loaded: planLoaded } = usePlan(user?.uid)
  // Sesión del plan en curso (data.planSesion = { lunes, dia, corta, conMaquinas, nombre }) y su rutina guardada.
  const planSesion = data.planSesion ?? null
  const rutinaPlan = planSesion ? (semanaGuardada(plan, planSesion.lunes)?.rutinas?.[planSesion.dia] ?? null) : null
  const planCargado = useRef(false)
  const evitarEspalda = normalizeRespuestas(plan?.respuestas).evitar.espalda

  const exerciseList = data.exercises ?? []
  // Pares (superseries.js): se recalculan con cada cambio de la lista (agregar, quitar, cambiar o reordenar). En una
  // sesión del plan armada con focos, los pares son los de la rutina (armarGruposPlan); si no, por posición.
  const grupos = armarGruposPlan(exerciseList, rutinaPlan)

  // Recently trained muscles (48h)
  const recentMuscles = new Set()
  const cutoff48 = new Date(Date.now() - 48 * 60 * 60 * 1000)
  workouts?.forEach(w => {
    if (new Date(w.date + 'T12:00:00') >= cutoff48) {
      ;(w.muscleGroups ?? []).forEach(m => isTrainedMuscle(m) && recentMuscles.add(m))
      ;(w.exercises ?? []).forEach(e => isTrainedMuscle(e.muscle) && recentMuscles.add(e.muscle))
    }
  })

  const allExercises = [
    ...exercises.map(e => ({ ...e, custom: false })),
    ...customExercises.map(e => ({ ...e, custom: true })),
  ]

  const filteredByMuscle = selectedMuscles.length
    ? intercalateExercises(allExercises.filter(e => selectedMuscles.includes(e.muscle)))
    : []

  const handleSaveNewExercise = async () => {
    const name = newExFormName.trim()
    if (!name) return
    const muscle = newExFormMuscle || STRENGTH_MUSCLE_GROUPS[0]
    const ex = { id: `custom_${Date.now()}`, name, muscle, group: muscle, level: 'C', equip: '', alt: '', custom: true }
    try { await saveCustomExercise(user.uid, ex) } catch (_) {}
    setCustomExercises(prev => [...prev, ex])
    addExercise(ex)
    setNewExFormContext(null)
    setNewExFormName('')
    setShowAddPanel(false)
    setAddMuscles([])
  }

  // Modo regreso: ya no toca la precarga (ver buildEntry) — solo informa a getProgressionAdvice si
  // corresponde relajar el umbral de sugerencia. Necesita el historial COMPLETO del ejercicio (no
  // el slice de 5), por eso usa getExerciseSessions en vez de getLastWeightsForExercise.
  const getReturnStateFor = (ex) => {
    const allSessions = getExerciseSessions(ex.id)
    const inactividad = getInactivityInfo(profile)
    return getReturnState(allSessions, todayStr(), inactividad)
  }

  // Precarga = última sesión real tal cual (mismas series, reps y pesos) — sin reducciones
  // automáticas de ningún tipo (deload, modo regreso). Las sugerencias de progresión son opcionales:
  // ExerciseCard marca en verde la serie que indica el consejo y se aplican a mano, nunca acá.
  // series: cantidad de series de la rutina del plan (sesión del plan); recorta o repite la última serie precargada.
  const buildEntryBase = (ex, series = null) => {
    const history = getLastWeightsForExercise(ex.id)
    const unit = getExerciseUnit(ex)
    // En 'secs' la precarga es el valor de la última sesión si existe; si no, 30 seg. En 'reps', como siempre.
    const defaultReps = unit === 'secs' ? DEFAULT_SECS : (['A', 'B'].includes(ex.level) ? 10 : 12)

    if (!history.length || !history[0]?.sets?.length) {
      const setsArr = Array.from({ length: series ?? 3 }, () => ({ reps: defaultReps, weight: '' }))
      return { exerciseId: ex.id, name: ex.name, muscle: ex.muscle, originalMuscle: ex.muscle, unit, sets: setsArr }
    }

    // Todas las series de la última sesión; la marca isExtra de sesiones viejas se ignora (ver utils/progressSet.js)
    const lastSets = selectPreloadSets(history[0].sets)
    let setsArr  = lastSets.map(s => ({ reps: unit === 'secs' && !Number(s.reps) ? DEFAULT_SECS : (s.reps ?? ''), weight: s.weight ?? '' }))
    if (series && setsArr.length) setsArr = Array.from({ length: series }, (_, i) => ({ ...setsArr[Math.min(i, setsArr.length - 1)] }))

    return { exerciseId: ex.id, name: ex.name, muscle: ex.muscle, originalMuscle: ex.muscle, unit, sets: setsArr.length ? setsArr : [{ reps: defaultReps, weight: '' }] }
  }

  // Baja automática después de un parate (utils/returnRoutine.js, bajaPorParate): con 15 días o más desde el último
  // entrenamiento de fuerza, la precarga de TODOS los ejercicios de esta sesión (plan, generador, pre-armada o a mano)
  // baja el peso de cada serie (reduceWeight → floorWeight). Los pesos se editan como siempre. Al guardar esta sesión,
  // la siguiente ya tiene un entrenamiento reciente y no baja.
  const baja = bajaPorParate({ workouts, today: todayStr(), profile })
  // Freno: si la última sesión de fuerza tuvo esfuerzo 9 o 10, ningún ejercicio ofrece '+ peso' (getProgressionAdvice).
  const ultimoEsfuerzo = esfuerzoUltimaFuerza(workouts, todayStr())
  const buildEntry = (ex, series = null) => {
    const entry = buildEntryBase(ex, series)
    if (!baja) return entry
    return { ...entry, sets: entry.sets.map(s => ({ ...s, weight: reduceWeight(s.weight, baja.pct, getLearnedWeights(entry.exerciseId)) })) }
  }

  const addExercise = (ex) => {
    const entry = buildEntry(ex)
    if (exerciseList.length === 0) onTimerStart?.()
    onChange({ ...data, exercises: [...exerciseList, entry], mode, selectedMuscles, selectedRoutine })
    // Agregar un ejercicio (por cualquier vía) cierra la tarjeta de sugerencia si estaba abierta.
    setSuggestion(null)
    setSuggestExcludeIds([])
  }

  const handleSuggest = () => {
    const result = suggestNextExercise({ muscles: selectedMuscles, currentExercises: exerciseList, workouts, excludeIds: [], evitarEspalda })
    setSuggestExcludeIds(result ? [result.exercise.id] : [])
    setSuggestion(result ?? 'empty')
  }

  const handleSuggestAnother = () => {
    const result = suggestNextExercise({ muscles: selectedMuscles, currentExercises: exerciseList, workouts, excludeIds: suggestExcludeIds, evitarEspalda })
    if (result) {
      setSuggestExcludeIds(prev => [...prev, result.exercise.id])
      setSuggestion(result)
    } else {
      setSuggestion('empty')
    }
  }

  const handleAddSuggestion = () => {
    if (suggestion && suggestion !== 'empty') addExercise(suggestion.exercise)
  }

  const removeExercise = (i) => onChange({ ...data, exercises: exerciseList.filter((_, idx) => idx !== i) })

  const updateExercise = (i, updated) => onChange({ ...data, exercises: exerciseList.map((e, idx) => idx === i ? updated : e) })

  const swapToAlt = (i) => {
    const entry = exerciseList[i]
    const originalMuscle = entry.originalMuscle ?? entry.muscle

    // If already on the alt, toggle back to the original exercise
    if (entry.originalExerciseId) {
      const origEx = allExercises.find(e => e.id === entry.originalExerciseId)
      if (origEx) updateExercise(i, { ...buildEntry(origEx), originalMuscle })
      return
    }

    // Go forward to the alt
    const currentEx = allExercises.find(e => e.id === entry.exerciseId)
    const altName = currentEx?.alt ?? ''
    if (!altName || altName === (currentEx?.name ?? '')) return
    const clave = (n) => n.toLowerCase()
    const altEx = indicePorNombre(exercises, clave).get(clave(altName)) ?? allExercises.find(e => clave(e.name) === clave(altName))
    const newEntry = altEx
      ? { ...buildEntry(altEx), originalMuscle, originalExerciseId: entry.exerciseId }
      : (() => {
          // Alternativa que no está en el catálogo (id alt-…): hereda la unidad del ejercicio actual.
          const altUnit = getExerciseUnit(entry)
          const n = altUnit === 'secs' ? DEFAULT_SECS : 12
          return { exerciseId: `alt-${i}-${Date.now()}`, name: altName, muscle: originalMuscle, originalMuscle, originalExerciseId: entry.exerciseId, unit: altUnit, sets: [{ reps: n, weight: '' }, { reps: n, weight: '' }, { reps: n, weight: '' }] }
        })()
    updateExercise(i, newEntry)
  }

  const replaceWithExercise = (i, newEx) => {
    const entry = exerciseList[i]
    const newEntry = { ...buildEntry(newEx), originalMuscle: entry.originalMuscle ?? entry.muscle }
    updateExercise(i, newEntry)
    setReplacingIndex(-1)
    setReplaceSearch('')
  }

  const loadRoutine = async (routineId) => {
    setRoutineLoadError(null)
    const builtin = builtinRoutines.find(r => r.id === routineId)
    if (builtin) {
      const exs = builtin.exercises.map(re => exercises.find(e => e.id === re.id)).filter(Boolean).map(buildEntry)
      onChange({ ...data, exercises: exs, mode: 'prearmada', selectedRoutine: routineId })
      setExpandedRoutine(null)
      onTimerStart?.()
      return
    }
    if (!user?.uid) { setRoutineLoadError('No se pudo cargar la rutina.'); return }
    setRoutineLoading(true)
    try {
      const [customs, customExs] = await Promise.all([
        getCustomRoutines(user.uid),
        getCustomExercises(user.uid),
      ])
      const custom = customs.find(r => r.id === routineId)
      if (!custom) {
        setRoutineLoadError('No se encontró la rutina. Puede haber sido eliminada.')
        return
      }
      const allExs = [...exercises, ...customExs]
      const exs = (custom.exercises ?? [])
        .map(re => allExs.find(e => e.id === (re.id ?? re.exerciseId)))
        .filter(Boolean)
        .map(buildEntry)
      onChange({ ...data, exercises: exs, mode: 'prearmada', selectedRoutine: routineId })
      setExpandedRoutine(null)
      onTimerStart?.()
    } catch {
      setRoutineLoadError('No se pudo cargar la rutina. Intentá de nuevo.')
    } finally {
      setRoutineLoading(false)
    }
  }

  useEffect(() => {
    if (initialRoutineId && !data.exercises?.length) {
      loadRoutine(initialRoutineId)
      setMode('prearmada')
    }
  }, [initialRoutineId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sesión del plan (Mi semana → Empezar / Versión corta): carga la rutina del día con la precarga de siempre
  // (buildEntry), en el orden de la rutina (así quedan los pares). Espera a que el plan esté disponible.
  useEffect(() => {
    if (!initialPlan || planCargado.current || data.exercises?.length || data.planSesion) return
    const rutina = semanaGuardada(plan, initialPlan.lunes)?.rutinas?.[initialPlan.dia]
    if (!rutina?.ids?.length) return
    planCargado.current = true
    const exs = idsDeSesion(rutina, { corta: !!initialPlan.corta })
      .map(id => exercises.find(e => e.id === id)).filter(Boolean).map(ex => buildEntry(ex, seriesDeRutina(rutina, ex.id)))
    setMode('prearmada')
    onChange({
      ...data, exercises: exs, mode: 'prearmada', selectedRoutine: '',
      planSesion: { lunes: initialPlan.lunes, dia: initialPlan.dia, corta: !!initialPlan.corta, conMaquinas: false, nombre: rutina.nombre, ...(initialPlan.extra ? { extra: true } : {}) },
    })
    onTimerStart?.()
  }, [initialPlan, plan, planLoaded]) // eslint-disable-line react-hooks/exhaustive-deps

  // Interruptor "Con máquinas": cambia solo los accesorios (aplicarMaquinas), ida y vuelta.
  const toggleMaquinas = () => {
    if (!planSesion || !rutinaPlan) return
    const next = !planSesion.conMaquinas
    const crear = (id) => { const ex = exercises.find(e => e.id === id); return ex ? buildEntry(ex, seriesDeRutina(rutinaPlan, id)) : null }
    onChange({ ...data, exercises: aplicarMaquinas(exerciseList, rutinaPlan, next, crear), planSesion: { ...planSesion, conMaquinas: next } })
  }

  // Interruptor "Versión corta": los dos primeros pares o la rutina completa (aplicarCorta); nunca quita ejercicios con
  // series cargadas y respeta "Con máquinas".
  const toggleCorta = () => {
    if (!planSesion || !rutinaPlan) return
    const next = !planSesion.corta
    const crear = (id) => { const ex = exercises.find(e => e.id === id); return ex ? buildEntry(ex, seriesDeRutina(rutinaPlan, id)) : null }
    onChange({ ...data, exercises: aplicarCorta(exerciseList, rutinaPlan, { corta: next, conMaquinas: !!planSesion.conMaquinas }, crear), planSesion: { ...planSesion, corta: next } })
  }

  // Rutina generada en el tab de Rutinas (GeneradorTab.jsx) sin guardar: llega como una lista de ids
  // pendientes en vez de sets ya armados, para que acá se construya cada entrada con buildEntry
  // (precarga = última sesión real) igual que el generador inline y las prearmadas.
  useEffect(() => {
    if (data.pendingGeneratedIds?.length && !data.exercises?.length) {
      let exs = normalizeIdList(data.pendingGeneratedIds).map(id => allExercises.find(e => e.id === id)).filter(Boolean).map(buildEntry)
      onChange({ ...data, exercises: exs, pendingGeneratedIds: undefined })
      onTimerStart?.()
    }
  }, [data.pendingGeneratedIds]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleMuscle = (m) => {
    const updated = selectedMuscles.includes(m)
      ? selectedMuscles.filter(x => x !== m)
      : [...selectedMuscles, m]
    setSelectedMuscles(updated)
    onChange({ ...data, selectedMuscles: updated })
  }

  // Grupos del generador: los chips de los músculos que incluye un grupo elegido quedan deshabilitados.
  const genBlocked = blockedMuscles(genBlocks)
  const genCountOptions = generatorCountOptions(genBlocks)

  const toggleGenBlock = (id) => {
    const next = toggleGeneratorBlock({ blocks: genBlocks, muscles: genMuscles, count: genCount }, id)
    setGenBlocks(next.blocks)
    setGenMuscles(next.muscles)
    setGenCount(next.count)
    setGenGenerated(null)
  }

  const generateForFlow = (regenerate = false) => {
    if (!genMuscles.length && !genBlocks.length) return
    const result = generateRoutineDetailed({ muscles: genMuscles, blocks: genBlocks, count: genCount, equip: genEquip, workouts, regenerate, evitarEspalda })
    const ordered = result.exercises
    setGenNotices(routineNotices(result, genEquip))
    setGenGenerated({
      name: nombreSesion(ordered),
      exercises: ordered.map(e => ({
        id: e.id, exerciseId: e.id, name: e.name, level: e.level,
        muscle: e.muscle, sets: 3, repsScheme: getExerciseUnit(e) === 'secs' ? '30 seg' : '12',
      })),
      muscles: generatedRoutineMuscles(genMuscles, ordered),
    })
  }

  const useGeneratedRoutine = () => {
    if (!genGenerated) return
    const exs = genGenerated.exercises
      .map(ge => allExercises.find(e => e.id === ge.id) ?? ge)
      .map(buildEntry)
    setMode('libre')
    setGenMuscles([])
    setGenBlocks([])
    setGenGenerated(null)
    onChange({ ...data, exercises: exs, mode: 'libre', selectedMuscles: genGenerated.muscles ?? [] })
    onTimerStart?.()
  }

  // Tarjeta del ejercicio en la posición i, con su descanso por defecto (superseries.js: suelto 120/75 s según nivel;
  // en un par, el primero sin timer y el segundo 120/75 s).
  const renderExerciseCard = (i) => {
    const entry = exerciseList[i]
    const ex = exercises.find(e => e.id === entry.exerciseId)
      ?? { id: entry.exerciseId, name: entry.name, muscle: entry.muscle, level: 'C', custom: true }
    const lastSetsHistory = getLastWeightsForExercise(entry.exerciseId)
    const pr      = getPRForExercise(entry.exerciseId)
    const learned = getLearnedWeights(entry.exerciseId)
    const returnState = getReturnStateFor(ex)
    const advice  = getProgressionAdvice(entry.exerciseId, ex.name, ex.level, lastSetsHistory, learned, ex.equip, returnState, getExerciseUnit(entry), { ultimoEsfuerzo })
    const origExName = entry.originalExerciseId
      ? (allExercises.find(e => e.id === entry.originalExerciseId)?.name ?? null)
      : null

    return (
      <ExerciseCard
        key={i}
        ex={ex}
        exData={entry}
        onChange={(u) => updateExercise(i, u.sets !== entry.sets ? { ...u, tocado: true } : u)}
        onRemove={() => removeExercise(i)}
        onSwapToAlt={() => swapToAlt(i)}
        onReplace={() => setReplacingIndex(i)}
        origExName={origExName}
        pr={pr}
        lastSession={lastSetsHistory[0]}
        progressionAdvice={advice}
        restSec={descansoPorDefecto(i, grupos, exerciseList)}
        deloadActive={deloadActive}
        learnedWeights={learned}
        allSessions={lastSetsHistory}
      />
    )
  }

  return (
    <div className="space-y-4 animate-fadeIn">
      {baja && (
        <p role="status" className="rounded-xl border border-app-purple/30 bg-app-purple/10 px-3 py-2 text-app-purple-light text-xs leading-snug">
          🔁 {textoBaja(baja)}
        </p>
      )}
      <div className="flex bg-app-bg rounded-xl p-1 gap-1">
        {[
          { key: 'prearmada', label: 'Pre-armada' },
          { key: 'libre',     label: 'Libre'      },
          { key: 'generador', label: 'Generador'  },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setMode(key); onChange({ ...data, mode: key }) }}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
              mode === key ? 'bg-app-purple text-white' : 'text-app-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'prearmada' && exerciseList.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-1 mb-2">
          <p className="min-w-0 text-app-text text-sm font-medium break-words">
            {planSesion?.nombre ?? builtinRoutines.find(r => r.id === data.selectedRoutine)?.name ?? 'Rutina cargada'}
          </p>
          <button
            onClick={() => { onChange({ ...data, exercises: [], selectedRoutine: '', planSesion: undefined }); setExpandedRoutine(null) }}
            className="shrink-0 text-app-muted text-xs underline underline-offset-2"
          >
            Cambiar
          </button>
        </div>
      )}

      {mode === 'prearmada' && exerciseList.length === 0 && routineLoading && (
        <p className="text-app-muted text-sm text-center py-8 animate-pulse">Cargando rutina...</p>
      )}

      {mode === 'prearmada' && exerciseList.length === 0 && routineLoadError && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-4 space-y-3">
          <p className="text-red-400 text-sm">{routineLoadError}</p>
          <button
            onClick={() => setRoutineLoadError(null)}
            className="text-app-muted text-xs underline underline-offset-2"
          >
            Elegir otra rutina
          </button>
        </div>
      )}

      {mode === 'prearmada' && exerciseList.length === 0 && !routineLoading && !routineLoadError && (
        <div>
          <p className="text-app-muted text-xs mb-3">Elegí una rutina</p>
          <div className="space-y-2">
            {builtinRoutines.map(r => {
              const isExpanded = expandedRoutine === r.id
              return (
                <div
                  key={r.id}
                  className={`rounded-xl border transition-all overflow-hidden ${
                    isExpanded
                      ? 'border-[#9B7FD4] bg-[rgba(124,92,191,0.2)]'
                      : 'border-white/10 bg-app-bg'
                  }`}
                  style={isExpanded ? { boxShadow: '0 0 0 1px rgba(155,127,212,0.5)' } : {}}
                >
                  <button
                    className="w-full text-left px-4 py-3"
                    onClick={() => setExpandedRoutine(isExpanded ? null : r.id)}
                  >
                    <p className={`font-medium text-sm ${isExpanded ? 'text-white' : 'text-app-muted'}`}>
                      {r.name}
                    </p>
                    {r.subtitle && (
                      <p className={`text-xs mt-0.5 ${isExpanded ? 'text-app-purple-light' : 'text-app-muted/50'}`}>
                        {r.subtitle}
                      </p>
                    )}
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4">
                      <div className="space-y-1.5 mb-4">
                        {r.exercises.map((re, i) => {
                          const exName = exercises.find(e => e.id === re.id)?.name ?? re.id
                          return (
                            <div key={re.id} className="flex items-start gap-2">
                              <span className="text-[10px] text-app-purple/60 font-medium w-4 shrink-0 mt-0.5">{i + 1}</span>
                              <div>
                                <span className="text-white text-xs font-medium min-w-0 break-words">{exName}</span>
                                <span className="text-xs ml-2" style={{ color: '#94A3B8' }}>{re.muscle}</span>
                                {re.alt && (
                                  <p className="text-[10px] mt-0.5" style={{ color: '#6B7280' }}>Alt: {nombreActual(re.alt)}</p>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      <button
                        onClick={() => loadRoutine(r.id)}
                        className="w-full py-2.5 rounded-xl bg-app-purple text-white text-sm font-medium"
                      >
                        Usar esta rutina
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {mode === 'libre' && (
        <div>
          <p className="text-app-muted text-xs mb-2">Músculos a trabajar</p>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_GROUPS.map(m => {
              const recent   = recentMuscles.has(m)
              const selected = selectedMuscles.includes(m)
              return (
                <button
                  key={m}
                  onClick={() => toggleMuscle(m)}
                  className={`px-2.5 py-1.5 rounded-full text-xs border transition-all relative ${
                    selected
                      ? 'border-app-purple bg-app-purple/20 text-app-purple-light'
                      : recent
                        ? 'border-app-amber/40 text-app-amber/70 bg-app-amber/5'
                        : 'border-white/10 text-app-muted'
                  }`}
                >
                  {m}
                  {recent && !selected && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-app-amber" />
                  )}
                </button>
              )
            })}
          </div>

          {filteredByMuscle.length > 0 && (
            <div className="mt-3">
              <p className="text-app-muted text-xs mb-2">Tocá para agregar</p>
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {filteredByMuscle.map(ex => {
                  const added = exerciseList.some(e => e.exerciseId === ex.id)
                  return (
                    <button
                      key={ex.id}
                      onClick={() => !added && addExercise(ex)}
                      disabled={added}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-all ${
                        added
                          ? 'bg-app-purple/10 text-app-purple-light border border-app-purple/20'
                          : 'bg-app-bg border border-white/8 text-app-muted active:bg-white/5'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="text-app-text font-medium">{exDisplayName(ex)}</span>
                        {ex.custom && (
                          <span className="ml-1.5 text-[9px] text-app-purple-light/60 bg-app-purple/10 px-1.5 py-0.5 rounded-full">Mío</span>
                        )}
                      </span>
                      <span className={`shrink-0 text-[10px] ${added ? 'text-app-purple-light' : 'text-app-muted/60'}`}>
                        {added ? '✓' : ex.level}
                      </span>
                    </button>
                  )
                })}
              </div>
              {newExFormContext === 'libre' ? (
                <div className="mt-2 bg-app-elevated rounded-xl p-3 space-y-2 border border-app-purple/20 animate-fadeIn">
                  <input
                    autoFocus
                    value={newExFormName}
                    onChange={e => setNewExFormName(e.target.value)}
                    placeholder="Nombre del ejercicio"
                    className="w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-xs focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {STRENGTH_MUSCLE_GROUPS.map(m => (
                      <button
                        key={m}
                        onClick={() => setNewExFormMuscle(m)}
                        className={`px-2 py-1 rounded-full text-[10px] border transition-all ${
                          newExFormMuscle === m
                            ? 'border-app-purple bg-app-purple/20 text-app-purple-light'
                            : 'border-white/10 text-app-muted'
                        }`}
                      >{m}</button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setNewExFormContext(null); setNewExFormName('') }}
                      className="flex-1 py-2 rounded-xl text-xs text-app-muted border border-white/10"
                    >Cancelar</button>
                    <button
                      onClick={handleSaveNewExercise}
                      disabled={!newExFormName.trim()}
                      className="flex-1 py-2 rounded-xl text-xs text-white bg-app-purple disabled:opacity-50"
                    >Guardar y agregar</button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => { setNewExFormContext('libre'); setNewExFormMuscle(selectedMuscles.find(m => m !== 'Movilidad') ?? STRENGTH_MUSCLE_GROUPS[0]) }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs flex items-center gap-2 border border-dashed border-app-purple/40 text-app-purple-light mt-1"
                >
                  <Plus size={14} />
                  Ejercicio nuevo
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {mode === 'generador' && (
        <div className="space-y-3">
          <div>
            <p className="text-app-muted text-xs mb-2">Grupos</p>
            <div className="flex flex-wrap gap-2">
              {MUSCLE_BLOCKS.map(b => (
                <button
                  key={b.id}
                  onClick={() => toggleGenBlock(b.id)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                    genBlocks.includes(b.id)
                      ? 'border-app-purple bg-app-purple/20 text-app-purple-light font-semibold'
                      : 'border-white/10 text-app-muted'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-app-muted text-xs mb-2">Músculos a trabajar</p>
            <div className="flex flex-wrap gap-2">
              {STRENGTH_MUSCLE_GROUPS.map(m => {
                const recent = recentMuscles.has(m)
                const isBlocked = genBlocked.has(m)
                return (
                  <button
                    key={m}
                    disabled={isBlocked}
                    onClick={() => {
                      if (isBlocked) return
                      const updated = genMuscles.includes(m) ? genMuscles.filter(x => x !== m) : [...genMuscles, m]
                      setGenMuscles(updated)
                      setGenGenerated(null)
                    }}
                    className={`px-2.5 py-1.5 rounded-full text-xs border transition-all relative ${
                      isBlocked
                        ? 'border-white/5 text-app-muted/30 opacity-50 cursor-not-allowed'
                        : genMuscles.includes(m)
                        ? 'border-app-purple bg-app-purple/20 text-app-purple-light'
                        : recent
                          ? 'border-app-amber/40 text-app-amber/70 bg-app-amber/5'
                          : 'border-white/10 text-app-muted'
                    }`}
                  >
                    {m}
                    {recent && !isBlocked && !genMuscles.includes(m) && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-app-amber" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="text-app-muted text-xs mb-2">Cantidad de ejercicios</p>
            <div className="flex gap-2">
              {genCountOptions.map(n => (
                <button
                  key={n}
                  onClick={() => { setGenCount(n); setGenGenerated(null) }}
                  className={`flex-1 py-2 rounded-xl text-sm border transition-all ${
                    genCount === n ? 'border-app-purple bg-app-purple/20 text-app-purple-light font-semibold' : 'border-white/10 text-app-muted'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-app-muted text-xs mb-2">Equipamiento</p>
            <div className="flex gap-2">
              {EQUIP_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setGenEquip(value)}
                  className={`flex-1 py-2.5 rounded-xl text-xs border transition-all ${
                    genEquip === value ? 'border-app-purple bg-app-purple/20 text-app-purple-light' : 'border-white/10 text-app-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => generateForFlow(false)}
            disabled={genMuscles.length === 0 && genBlocks.length === 0}
            className={`w-full py-3 rounded-xl text-sm font-medium transition-all ${
              genMuscles.length === 0 && genBlocks.length === 0
                ? 'bg-app-surface text-app-muted/50 cursor-not-allowed'
                : 'bg-app-purple text-white'
            }`}
          >
            Generar rutina
          </button>

          {genGenerated && (
            <div className="bg-app-bg rounded-xl border border-white/5 p-3 animate-fadeIn">
              <p className="text-app-text font-semibold text-xs mb-2">{genGenerated.name}</p>
              <div className="space-y-1.5 mb-3">
                {genGenerated.exercises.map((ex, i) => (
                  <div key={i} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-app-purple-light/70 text-xs mr-1.5">{ex.level}</span>
                      <span className="text-app-text text-xs min-w-0 break-words">{ex.name}</span>
                      <span className="text-app-muted/50 text-[10px] ml-1.5">{ex.muscle}</span>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-app-muted text-[10px]">{ex.sets}×{ex.repsScheme}</span>
                  </div>
                ))}
              </div>
              {genNotices.length > 0 && (
                <div className="mb-3 space-y-0.5" role="status">
                  {genNotices.map((n, i) => (
                    <p key={i} className="text-app-amber/80 text-[11px] leading-snug">{n}</p>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={useGeneratedRoutine}
                  disabled={genGenerated.exercises.length === 0}
                  className="flex-1 py-2.5 rounded-xl bg-app-purple text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Usar ahora
                </button>
                <button
                  onClick={() => generateForFlow(true)}
                  className="py-2.5 px-3 rounded-xl bg-app-elevated border border-white/10 text-app-muted text-xs"
                >
                  Regenerar
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {exerciseList.length > 0 && (
        <div>
          {textoAdaptacion(rutinaPlan) && <p className="text-app-muted text-xs">{textoAdaptacion(rutinaPlan)}</p>}
          {planSesion && rutinaPlan?.maquinas && (
            <button type="button" role="switch" aria-checked={!!planSesion.conMaquinas} onClick={toggleMaquinas}
              className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-app-surface px-3 py-2 mb-3 min-w-0">
              <span className="min-w-0 text-left">
                <span className="block text-app-text text-sm font-medium">Con máquinas</span>
                <span className="block text-app-muted text-[11px] break-words">Cambia los ejercicios de apoyo por otros con máquinas</span>
              </span>
              <span className={`shrink-0 w-10 h-6 rounded-full p-0.5 transition-colors ${planSesion.conMaquinas ? 'bg-app-purple' : 'bg-white/15'}`}>
                <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${planSesion.conMaquinas ? 'translate-x-4' : ''}`} />
              </span>
            </button>
          )}
          {planSesion && rutinaPlan && (
            <button type="button" role="switch" aria-checked={!!planSesion.corta} onClick={toggleCorta}
              className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-app-surface px-3 py-2 mb-3 min-w-0">
              <span className="min-w-0 text-left">
                <span className="block text-app-text text-sm font-medium">Versión corta</span>
                <span className="block text-app-muted text-[11px] break-words">Solo los dos primeros pares de ejercicios</span>
              </span>
              <span className={`shrink-0 w-10 h-6 rounded-full p-0.5 transition-colors ${planSesion.corta ? 'bg-app-purple' : 'bg-white/15'}`}>
                <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${planSesion.corta ? 'translate-x-4' : ''}`} />
              </span>
            </button>
          )}
          <p className="text-app-muted text-xs mb-3">Ejercicios de la sesión</p>          {grupos.map(g => {
            const cards = g.indices.map(i => renderExerciseCard(i))
            if (g.tipo !== 'par') return cards[0]
            return (
              <div key={`par-${g.indices[0]}`} data-par={g.numero} className="rounded-2xl border border-app-purple/30 bg-app-purple/5 p-2 pb-0 mb-3 min-w-0">
                <p className="text-app-purple-light text-xs font-medium px-1 pt-0.5 pb-2 min-w-0 break-words">
                  Par {g.numero} · {TEXTO_PAR}
                </p>
                {cards}
              </div>
            )
          })}

          {!showAddPanel ? (
            <button
              onClick={() => setShowAddPanel(true)}
              className="w-full py-3 rounded-xl border border-dashed border-white/15 text-app-muted text-sm"
            >
              + Agregar ejercicio
            </button>
          ) : (
            <div className="bg-app-elevated rounded-xl p-4 animate-fadeIn">
              <div className="flex items-center justify-between mb-3">
                <p className="text-app-text text-sm font-medium">Agregar ejercicio</p>
                <button onClick={() => { setShowAddPanel(false); setAddMuscles([]) }} className="text-app-muted text-xs">✕ Cerrar</button>
              </div>
              <p className="text-app-muted text-xs mb-2">Grupo muscular</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {MUSCLE_GROUPS.map(m => (
                  <button key={m}
                    onClick={() => setAddMuscles(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m])}
                    className={`px-2.5 py-1.5 rounded-full text-xs border transition-all ${
                      addMuscles.includes(m) ? 'border-app-purple bg-app-purple/20 text-app-purple-light' : 'border-white/10 text-app-muted'
                    }`}
                  >{m}</button>
                ))}
              </div>
              {addMuscles.length > 0 && (
                <>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {allExercises.filter(e => addMuscles.includes(e.muscle)).map(e => {
                      const alreadyAdded = exerciseList.some(ex => ex.exerciseId === e.id)
                      return (
                        <button key={e.id}
                          onClick={() => { if (alreadyAdded) return; addExercise(e); setShowAddPanel(false); setAddMuscles([]) }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-all ${
                            alreadyAdded ? 'bg-app-purple/10 text-app-purple-light border border-app-purple/20 cursor-default' : 'bg-app-bg border border-white/8 text-app-text active:opacity-70'
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="font-medium">{exDisplayName(e)}</span>
                          </span>
                          <span className={`shrink-0 ${alreadyAdded ? 'text-app-purple-light text-[10px]' : 'text-app-muted/60 text-[10px]'}`}>
                            {alreadyAdded ? '✓' : e.level}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {newExFormContext === 'panel' ? (
                    <div className="mt-2 bg-app-bg rounded-xl p-3 space-y-2 border border-app-purple/20 animate-fadeIn">
                      <input
                        autoFocus
                        value={newExFormName}
                        onChange={e => setNewExFormName(e.target.value)}
                        placeholder="Nombre del ejercicio"
                        className="w-full bg-app-elevated border border-white/10 rounded-xl px-3 py-2 text-app-text text-xs focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {STRENGTH_MUSCLE_GROUPS.map(m => (
                          <button
                            key={m}
                            onClick={() => setNewExFormMuscle(m)}
                            className={`px-2 py-1 rounded-full text-[10px] border transition-all ${
                              newExFormMuscle === m
                                ? 'border-app-purple bg-app-purple/20 text-app-purple-light'
                                : 'border-white/10 text-app-muted'
                            }`}
                          >{m}</button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setNewExFormContext(null); setNewExFormName('') }}
                          className="flex-1 py-2 rounded-xl text-xs text-app-muted border border-white/10"
                        >Cancelar</button>
                        <button
                          onClick={handleSaveNewExercise}
                          disabled={!newExFormName.trim()}
                          className="flex-1 py-2 rounded-xl text-xs text-white bg-app-purple disabled:opacity-50"
                        >Guardar y agregar</button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setNewExFormContext('panel'); setNewExFormMuscle(addMuscles.find(m => m !== 'Movilidad') ?? STRENGTH_MUSCLE_GROUPS[0]) }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs flex items-center gap-2 border border-dashed border-app-purple/40 text-app-purple-light mt-1"
                    >
                      <Plus size={14} />
                      Ejercicio nuevo
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {mode === 'libre' && (
        <div className="mt-3">
          {suggestion === null ? (
            <button
              onClick={handleSuggest}
              disabled={!selectedMuscles.length && !exerciseList.length}
              className={`w-full py-3 rounded-xl border border-dashed text-sm transition-all ${
                !selectedMuscles.length && !exerciseList.length
                  ? 'border-white/10 text-app-muted/40 cursor-not-allowed'
                  : 'border-white/15 text-app-muted'
              }`}
            >
              {!selectedMuscles.length && !exerciseList.length ? 'Elegí músculos o agregá un ejercicio primero' : '✨ Sugerencia'}
            </button>
          ) : suggestion === 'empty' ? (
            <div className="bg-app-bg rounded-xl px-4 py-3 border border-white/8 text-center">
              <p className="text-app-muted text-xs">No hay más sugerencias para estos músculos</p>
            </div>
          ) : (
            <div className="bg-app-purple/10 border border-app-purple/20 rounded-xl p-4 animate-fadeIn">
              <p className="text-app-text font-semibold text-sm min-w-0 break-words">{suggestion.exercise.name}</p>
              <p className="text-app-muted text-xs mt-0.5 min-w-0 break-words">{suggestion.exercise.muscle} · {suggestion.reason}</p>
              <div className="flex gap-2 mt-3">
                <button onClick={handleAddSuggestion} className="flex-1 py-2 rounded-xl bg-app-purple text-white text-sm font-medium">
                  Agregar
                </button>
                <button onClick={handleSuggestAnother} className="flex-1 py-2 rounded-xl bg-app-elevated border border-white/10 text-app-muted text-sm">
                  Otra
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {replacingIndex >= 0 && (
        <Modal isOpen onClose={() => { setReplacingIndex(-1); setReplaceSearch('') }} title="Reemplazar ejercicio">
          <div className="space-y-3">
            <input
              autoFocus
              value={replaceSearch}
              onChange={e => setReplaceSearch(e.target.value)}
              placeholder="Buscar ejercicio..."
              className="w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-sm focus:outline-none"
            />
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {allExercises
                .filter(e => {
                  const muscle = exerciseList[replacingIndex]?.originalMuscle ?? exerciseList[replacingIndex]?.muscle
                  return e.muscle === muscle && (replaceSearch === '' || coincideNombre(e, replaceSearch))
                })
                .map(e => (
                  <button key={e.id} onClick={() => replaceWithExercise(replacingIndex, e)}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 bg-app-bg border border-white/5 text-app-text active:bg-white/5"
                  >
                    <span className="min-w-0 font-medium">{exDisplayName(e)}</span>
                    <span className="shrink-0 text-app-muted/60">{e.level}</span>
                  </button>
                ))
              }
            </div>
          </div>
        </Modal>
      )}

      <div className="bg-app-elevated rounded-xl p-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => setCintas(!cintas)}
            className={`w-10 h-6 rounded-full transition-all relative ${cintas ? 'bg-app-green-light' : 'bg-app-bg'}`}
          >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${cintas ? 'left-5' : 'left-1'}`} />
          </div>
          <span className="text-app-text text-sm">Cinta al final</span>
        </label>
        {cintas && (
          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {['Caminata', 'Trote', 'Carrera'].map(t => (
                <button
                  key={t}
                  onClick={() => onChange({ ...data, cintaTipo: t })}
                  className={`py-2 rounded-xl text-xs border ${
                    data.cintaTipo === t ? 'border-app-green-light text-app-green-light bg-app-green/10' : 'border-white/10 text-app-muted'
                  }`}
                >
                  {t}
                </button>
              ))}
              <input type="number" placeholder="Min" value={data.cintaMin ?? ''}
                onChange={e => onChange({ ...data, cintaMin: e.target.value })}
                className="bg-app-bg border border-white/10 rounded-xl px-2 py-2 text-xs text-app-text text-center focus:outline-none"
              />
              <input type="number" placeholder="km/h" value={data.cintaKmh ?? ''}
                onChange={e => onChange({ ...data, cintaKmh: e.target.value })}
                className="bg-app-bg border border-white/10 rounded-xl px-2 py-2 text-xs text-app-text text-center focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-3 cursor-pointer mt-1">
              <div
                onClick={() => onChange({ ...data, cintaConInclinacion: !data.cintaConInclinacion })}
                className={`w-8 h-5 rounded-full transition-all relative shrink-0 ${data.cintaConInclinacion ? 'bg-app-green-light' : 'bg-app-bg border border-white/15'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${data.cintaConInclinacion ? 'left-3.5' : 'left-0.5'}`} />
              </div>
              <span className="text-app-muted text-xs">Con inclinación</span>
            </label>
            {data.cintaConInclinacion && (
              <div className="flex items-center gap-2">
                <span className="text-app-muted text-xs">Inclinación</span>
                <input type="number" placeholder="0" min="0" max="30" step="0.5"
                  value={data.cintaInclinacion ?? ''}
                  onChange={e => onChange({ ...data, cintaInclinacion: e.target.value })}
                  className="w-20 bg-app-bg border border-white/10 rounded-xl px-2 py-1.5 text-xs text-app-text text-center focus:outline-none"
                />
                <span className="text-app-muted text-xs">%</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

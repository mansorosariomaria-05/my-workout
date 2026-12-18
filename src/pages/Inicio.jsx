import { ERROR_EXCLUSIONES } from '../utils/exclusiones'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { isToday, isYesterday, differenceInDays, format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { CloudUpload } from 'lucide-react'
import { useAuthContext } from '../context/AuthContext'
import HoyCard from '../components/inicio/HoyCard'
import PlanSemanal, { EditarSemana } from '../components/inicio/PlanSemanal'
import { WorkoutDetailBlock } from '../components/inicio/DiaDetalle'
import { useSemanaPlan } from '../hooks/useSemanaPlan'
import { guardarEdicionDia } from '../services/planSync'
import { hasSavedAnswers } from '../utils/planAnswers'
import { estadoHoy, tiraSemana, anilloSemana } from '../utils/weekPlan/inicioPlan'
import { useWorkouts } from '../hooks/useWorkouts'
import { useWorkoutDraft } from '../context/WorkoutDraftContext'
import { dateToLocal, getTodayLocal, getWeekStartLocal } from '../utils/dates'
import { REAL_WORKOUT_TYPES } from '../utils/streak'
import { listStreaks, getCutNotice } from '../utils/streakView'
import { useStreak } from '../hooks/useStreak'
import { getWeeklyGoal } from '../utils/progressStats'
import { getInactivityInfo } from '../utils/inactivity'
import { getNoticeSession, currentNotice, showNotice, closeNotice } from '../utils/homeNotices'
import { formatKg, formatScore } from '../utils/format'
import { FRASES_PRE, FRASES_POST } from '../data/frases'
import HeroPortada from '../components/inicio/HeroPortada'
import Modal from '../components/ui/Modal'
import AnilloSemana from '../components/inicio/AnilloSemana'
import { isTrainedMuscle } from '../utils/exerciseTipo'
import { nombreSesion, tituloFuerza } from '../utils/sessionName'
import { readEsfuerzo } from '../utils/optionalFields'

const WEEKLY_SUMMARY_KEY = 'weekly_summary_'
const NOTICE_GAP_MS = 350 // pausa entre dos avisos de la cola
const TYPE_LABELS = { fuerza: 'Fuerza', cardio: 'Cardio', clase: 'Clase', tabata: 'Tabata' }

// ─── Modal "¿Continuás donde lo dejaste?" ─────────────────────────────────────
function formatStartedWhen(startedAt) {
  const d = new Date(startedAt)
  const hhmm = format(d, 'HH:mm')
  const dateStr = dateToLocal(d)
  const today = getTodayLocal()
  if (dateStr === today) return `empezado hoy a las ${hhmm}`
  const y = new Date(); y.setDate(y.getDate() - 1)
  if (dateStr === dateToLocal(y)) return `empezado ayer a las ${hhmm}`
  return `empezado el ${format(d, "d 'de' MMM", { locale: es })} a las ${hhmm}`
}

function formatResumeSummary(draft) {
  const tipo = draft.type === 'fuerza' ? nombreSesion(draft.detail?.exercises) : (TYPE_LABELS[draft.type] ?? draft.type)
  let detail = ''
  if (draft.type === 'fuerza') {
    const n = draft.detail?.exercises?.length ?? 0
    detail = `${n} ejercicio${n === 1 ? '' : 's'}`
  } else if (draft.type === 'cardio') {
    detail = draft.detail?.activity || 'Cardio'
  } else if (draft.type === 'clase') {
    detail = draft.detail?.clase || 'Clase'
  }
  const when = formatStartedWhen(draft.startedAt)
  return [tipo, detail, when].filter(Boolean).join(' · ')
}

// ─── Date helpers ─────────────────────────────────────────────────────────────
function fechaRelativa(dateStr) {
  if (!dateStr) return ''
  const d = parseISO(dateStr + 'T12:00:00')
  if (isToday(d)) return 'hoy'
  if (isYesterday(d)) return 'ayer'
  const dias = differenceInDays(new Date(), d)
  if (dias < 7) return `hace ${dias} días`
  return format(d, "eee d 'de' MMM", { locale: es })
}

// ─── Week stats ───────────────────────────────────────────────────────────────
function getThisWeekCount(workouts) {
  const mondayStr = getWeekStartLocal()
  const dates = new Set(
    workouts.filter(w => w.date >= mondayStr && REAL_WORKOUT_TYPES.includes(w.type)).map(w => w.date)
  )
  return dates.size
}

// ─── Weekly summary modal ─────────────────────────────────────────────────────
function getLastWeekBounds() {
  const now = new Date()
  const day  = now.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const currMonday = new Date(now)
  currMonday.setDate(now.getDate() + diff)
  currMonday.setHours(0, 0, 0, 0)
  const lastMonday = new Date(currMonday)
  lastMonday.setDate(currMonday.getDate() - 7)
  const sundayD = new Date(currMonday)
  sundayD.setDate(currMonday.getDate() - 1)
  return { start: dateToLocal(lastMonday), end: dateToLocal(sundayD) }
}

function computeWeeklyStats(workouts) {
  const { start, end } = getLastWeekBounds()
  const lastWeek = workouts.filter(w => w.date >= start && w.date <= end && REAL_WORKOUT_TYPES.includes(w.type))
  if (!lastWeek.length) return null

  const daysTrained = new Set(lastWeek.map(w => w.date)).size
  const fuerza = lastWeek.filter(w => w.type === 'fuerza').length
  const cardio = lastWeek.filter(w => w.type === 'cardio').length
  const clase  = lastWeek.filter(w => w.type === 'clase').length
  const muscles = new Set()
  lastWeek.filter(w => w.type === 'fuerza').forEach(w => {
    ;(w.muscleGroups ?? []).forEach(m => isTrainedMuscle(m) && muscles.add(m))
    ;(w.exercises ?? []).forEach(e => isTrainedMuscle(e.muscle) && muscles.add(e.muscle))
  })
  const priorBest = {}
  workouts.filter(w => w.date < start && w.type === 'fuerza').forEach(w => {
    ;(w.exercises ?? []).forEach(e => {
      if (!e.exerciseId || !e.sets?.length) return
      const maxW = Math.max(0, ...e.sets.map(s => Number(s.weight) || 0))
      if (maxW > (priorBest[e.exerciseId] ?? 0)) priorBest[e.exerciseId] = maxW
    })
  })
  const prsMap = {}
  lastWeek.filter(w => w.type === 'fuerza').forEach(w => {
    ;(w.exercises ?? []).forEach(e => {
      if (!e.exerciseId || !e.sets?.length) return
      const maxW = Math.max(0, ...e.sets.map(s => Number(s.weight) || 0))
      if (maxW > (priorBest[e.exerciseId] ?? 0) && (!prsMap[e.name] || maxW > prsMap[e.name].to))
        prsMap[e.name] = { from: priorBest[e.exerciseId] ?? 0, to: maxW }
    })
  })
  const fatigues = lastWeek.map(readEsfuerzo).filter(v => v != null) // rpe y, si no hay, fatigue (workouts viejos)
  const avgFatigue = fatigues.length ? fatigues.reduce((a, b) => a + b, 0) / fatigues.length : null
  return { daysTrained, fuerza, cardio, clase, muscles: [...muscles].slice(0, 5), prs: Object.entries(prsMap), avgFatigue }
}

function WeeklySummaryModal({ stats, onClose, onViewProgress }) {
  const { daysTrained, fuerza, cardio, clase, muscles, prs, avgFatigue } = stats
  const quality = daysTrained >= 5 ? { label: 'Ideal ⭐', color: '#D49A3A' }
    : daysTrained >= 4 ? { label: 'Óptimo ✓', color: '#40916C' }
    : daysTrained >= 3 ? { label: 'Aceptable ✓', color: '#4A9EDB' }
    : { label: 'Seguí sumando', color: '#9090A8' }
  const typeStr = [fuerza ? `${fuerza} Fuerza` : '', cardio ? `${cardio} Cardio` : '', clase ? `${clase} Clase` : ''].filter(Boolean).join(' · ')

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 bg-app-bg rounded-xl px-4 py-3">
        <div>
          <p className="text-app-text font-bold text-2xl leading-none">{daysTrained}</p>
          <p className="text-app-muted text-xs mt-0.5">días entrenados</p>
        </div>
        <span className="text-sm font-medium" style={{ color: quality.color }}>{quality.label}</span>
      </div>
      {typeStr && <div className="bg-app-bg rounded-xl px-4 py-2.5"><p className="text-app-muted text-[10px] mb-1">Sesiones</p><p className="text-app-text text-sm">{typeStr}</p></div>}
      {muscles.length > 0 && (
        <div className="bg-app-bg rounded-xl px-4 py-2.5">
          <p className="text-app-muted text-[10px] mb-1.5">Músculos trabajados</p>
          <div className="flex flex-wrap gap-1.5">
            {muscles.map(m => <span key={m} className="text-[10px] bg-app-purple/20 text-app-purple-light px-2 py-0.5 rounded-full">{m}</span>)}
          </div>
        </div>
      )}
      {prs.length > 0 && (
        <div className="bg-app-gold/10 border border-app-gold/20 rounded-xl px-4 py-2.5">
          <p className="text-app-gold text-xs font-medium mb-1.5">Superaste {prs.length} récord{prs.length > 1 ? 's' : ''} 🏆</p>
          {prs.map(([name, { from, to }]) => <p key={name} className="text-app-muted text-xs min-w-0 break-words">{name}: {formatKg(from)} → {formatKg(to)}</p>)}
        </div>
      )}
      {avgFatigue != null && (
        <div className="bg-app-bg rounded-xl px-4 py-2.5 flex items-center justify-between">
          <p className="text-app-muted text-xs">Esfuerzo promedio</p>
          <span className={`text-sm font-semibold ${avgFatigue <= 4 ? 'text-app-green-light' : avgFatigue <= 7 ? 'text-app-amber' : 'text-app-coral'}`}>{formatScore(avgFatigue)}/10</span>
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <button onClick={onViewProgress} className="flex-1 py-2.5 rounded-xl bg-app-purple text-white text-sm font-medium">Ver en Progreso</button>
        <button onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-app-elevated text-app-muted text-sm border border-white/8">Cerrar</button>
      </div>
    </div>
  )
}

// ─── Aviso de inactividad ─────────────────────────────────────────────────────
const INACTIVITY_THRESHOLD_DAYS = 14

function computeInactivityInfo(workouts, profile) {
  const realWorkouts = workouts.filter(w => REAL_WORKOUT_TYPES.includes(w.type) && w.date)
  if (!realWorkouts.length) return null // usuario nuevo, sin entrenamientos reales

  const lastRealDate = realWorkouts.reduce((max, w) => (!max || w.date > max) ? w.date : max, null)
  const daysSince = Math.round(
    (parseISO(getTodayLocal() + 'T12:00:00') - parseISO(lastRealDate + 'T12:00:00')) / 86400000
  )
  if (daysSince < INACTIVITY_THRESHOLD_DAYS) return null

  // Ya se preguntó por este mismo parate (mismo lastRealDate) — no volver a mostrar.
  if (getInactivityInfo(profile)?.lastWorkoutDate === lastRealDate) return null

  return { lastRealDate, daysSince }
}

const MOTIVO_OPTIONS = [
  { key: 'enfermedad', icon: '🤒', label: 'Enfermedad' },
  { key: 'lesion',     icon: '🤕', label: 'Lesión' },
  { key: 'estres',     icon: '😮‍💨', label: 'Estrés / vida' },
  { key: 'descanso',   icon: '🏖️', label: 'Descanso / vacaciones' },
]

function InactivityModal({ daysSince, onSave }) {
  const [showLesionNotice, setShowLesionNotice] = useState(false)

  const handlePick = (motivo) => {
    if (motivo === 'lesion') { setShowLesionNotice(true); return }
    onSave(motivo)
  }

  if (showLesionNotice) {
    return (
      <div className="space-y-4">
        <p className="text-app-text text-sm leading-relaxed">
          Si algo duele, consultá con un profesional antes de retomar ese ejercicio. Tomalo con calma 💜
        </p>
        <button
          onClick={() => onSave('lesion')}
          className="w-full py-3 rounded-xl bg-app-purple text-white text-sm font-semibold"
        >
          Entendido
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-app-muted text-sm leading-relaxed">
        Hace {daysSince} días que no entrenás. ¿Qué pasó? Tus pesos siempre arrancan desde tu última sesión real, y la app te va a sugerir subidas opcionales para volver a tu nivel.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {MOTIVO_OPTIONS.map(({ key, icon, label }) => (
          <button
            key={key}
            onClick={() => handlePick(key)}
            className="flex flex-col items-center gap-1.5 py-4 px-2 rounded-2xl border border-white/10 bg-app-bg text-app-muted hover:border-app-purple/40 active:scale-95 transition-all"
          >
            <span className="text-2xl">{icon}</span>
            <span className="text-xs font-medium text-app-text text-center leading-tight">{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Pregunta por una semana sin entrenar ────────────────────────────────────
// ─── Aviso de racha cortada ──────────────────────────────────────────────────
// notice: getCutNotice() (utils/streakView.js).
function CutStreakModal({ notice, onClose }) {
  return (
    <div className="space-y-4">
      <p className="text-app-muted text-sm leading-relaxed">{notice.text}</p>
      <button onClick={onClose} className="w-full py-3 rounded-xl bg-app-purple text-white text-sm font-semibold">
        Dale
      </button>
    </div>
  )
}

// ─── Frase del día / post-entreno ────────────────────────────────────────────
function FraseDiariaCard({ workouts }) {
  const today = getTodayLocal()
  const trainedToday = workouts.some(w => w.date === today && REAL_WORKOUT_TYPES.includes(w.type))

  let fraseObj
  if (trainedToday) {
    const cacheKey = `post_frase_${today}`
    try {
      const cached = localStorage.getItem(cacheKey)
      fraseObj = cached ? JSON.parse(cached) : null
    } catch { fraseObj = null }
    if (!fraseObj) {
      fraseObj = FRASES_POST[Math.floor(Math.random() * FRASES_POST.length)]
      try { localStorage.setItem(cacheKey, JSON.stringify(fraseObj)) } catch {}
    }
  } else {
    const dayOfYear = Math.round((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000)
    fraseObj = FRASES_PRE[dayOfYear % FRASES_PRE.length]
  }

  const { frase, autor } = fraseObj
  return (
    <div className="mx-4">
      <p className="text-[10px] font-semibold uppercase tracking-widest mb-0.5" style={{ color: '#94A3B8' }}>
        {trainedToday ? 'Así fue hoy' : 'Frase del día'}
      </p>
      <div style={{ backgroundColor: '#1a1625', borderRadius: '16px', padding: '10px 14px 10px 18px', position: 'relative', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', borderRadius: '16px 0 0 16px', background: 'linear-gradient(to bottom, #7C5CBF 0%, transparent 65%)' }} />
        <p style={{ fontSize: '12px', fontStyle: 'italic', color: '#e8e4f5', lineHeight: 1.4, marginBottom: 0 }}>{frase}</p>
        {autor && <p style={{ fontSize: '10px', color: '#94A3B8', fontStyle: 'normal', marginTop: '4px' }}>— {autor}</p>}
      </div>
    </div>
  )
}

// ─── Último entrenamiento ─────────────────────────────────────────────────────
function formatLastWorkout(w) {
  if (!w) return null
  if (w.type === 'fuerza') return tituloFuerza(w)
  if (w.type === 'cardio') {
    const parts = [w.activity].filter(Boolean)
    if (w.distancia) parts.push(w.distancia + 'km')
    return 'Cardio · ' + parts.join(' · ')
  }
  if (w.type === 'clase') {
    const parts = [w.clase].filter(Boolean)
    if (w.duracion) parts.push(w.duracion + 'min')
    return 'Clase · ' + parts.join(' · ')
  }
  if (w.type === 'tabata') return 'Tabata · ' + (w.tabataName ?? '')
  return null
}

// Tarjeta con lo de siempre; al tocarla se despliega el detalle (WorkoutDetailBlock, el mismo de la tarjeta del día) de
// cada entrenamiento de esa fecha, y al tocarla otra vez se cierra. abiertoInicial: para los tests.
export function UltimoEntrenamiento({ workouts, abiertoInicial = false }) {
  const today = getTodayLocal()
  const [abierto, setAbierto] = useState(abiertoInicial)

  const real = workouts.filter(w => REAL_WORKOUT_TYPES.includes(w.type) && w.date)
  if (!real.length) return null

  // workouts from db are ordered by date desc — first date is the most recent
  const mostRecentDate = real[0].date
  const recentWorkouts = real.filter(w => w.date === mostRecentDate)
  const isTodayDate = mostRecentDate === today
  const multi = recentWorkouts.length > 1

  const title = isTodayDate
    ? (multi ? 'Entrenamientos de hoy' : 'Último entrenamiento')
    : (multi ? 'Últimos entrenamientos' : 'Último entrenamiento')

  const fuerzaW  = recentWorkouts.find(w => w.type === 'fuerza')
  const otherW   = recentWorkouts.find(w => w.type === 'cardio' || w.type === 'clase')

  return (
    <div className="mx-4 rounded-xl border border-white/[0.06] overflow-hidden min-w-0" style={{ backgroundColor: '#1a1625' }} data-ultimo={abierto ? 'abierto' : 'cerrado'}>
      <button type="button" onClick={() => setAbierto(o => !o)} aria-expanded={abierto} className="w-full text-left px-3 py-2.5 min-w-0">
        <div className="flex items-baseline gap-1.5 mb-1.5 min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest shrink-0" style={{ color: '#94A3B8' }}>
            {title}
          </p>
          {!isTodayDate && (
            <>
              <span className="text-[9px]" style={{ color: '#4B5563' }}>—</span>
              <span className="text-[9px] font-normal normal-case tracking-normal min-w-0 truncate" style={{ color: '#6B7280' }}>
                {fechaRelativa(mostRecentDate)}
              </span>
            </>
          )}
          <span className={`ml-auto shrink-0 text-app-muted text-xs leading-none inline-block transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true">⌄</span>
        </div>

        {multi && fuerzaW && otherW ? (
          <div className="grid grid-cols-2 gap-2">
            {[fuerzaW, otherW].map((w, i) => {
              const str = formatLastWorkout(w)
              return (
                <div key={i} className="min-w-0 bg-black/20 rounded-lg px-2.5 py-2">
                  <div className="flex items-center gap-1 min-w-0">
                    {str && <p className="text-app-text text-xs font-medium leading-snug flex-1 min-w-0 truncate">{str}</p>}
                    {w._pendingSync && <CloudUpload size={12} color="#94A3B8" title="Pendiente de sincronizar" />}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          recentWorkouts.map((w, i) => {
            const str = formatLastWorkout(w)
            return (
              <div key={i} className={i > 0 ? 'mt-1.5 pt-1.5 border-t border-white/5' : ''}>
                <div className="flex items-center gap-1 min-w-0">
                  {str && <p className="text-app-text text-xs font-medium flex-1 min-w-0 truncate">{str}</p>}
                  {w._pendingSync && <CloudUpload size={12} color="#94A3B8" title="Pendiente de sincronizar" />}
                </div>
              </div>
            )
          })
        )}
      </button>
      {abierto && (
        <div className="px-3 pb-3 space-y-2 min-w-0" data-ultimo-detalle>
          {recentWorkouts.map((w, i) => <WorkoutDetailBlock key={w.id ?? i} workout={w} />)}
        </div>
      )}
    </div>
  )
}

// Bloques del Inicio en orden: saludo (+ aviso del borrador y descarga), anillo y racha, frase del día, plan semanal,
// tarjeta Hoy y último entrenamiento.
export function InicioBloques({ saludo, aviso, descarga, anillo, frase, plan, hoy, ultimo }) {
  return (
    <>
      <div data-bloque="saludo">{saludo}</div>
      {aviso && <div className="mt-2" data-bloque="aviso">{aviso}</div>}
      {descarga && <div data-bloque="descarga">{descarga}</div>}
      <div className="flex-1 flex flex-col mt-2 pb-2 overflow-x-hidden min-w-0">
        <div className="mb-2" data-bloque="anillo">{anillo}</div>
        <div className="mb-2" data-bloque="frase">{frase}</div>
        <div className="mb-2" data-bloque="plan">{plan}</div>
        <div className="mb-2" data-bloque="hoy">{hoy}</div>
        <div className="mb-2" data-bloque="ultimo">{ultimo}</div>
      </div>
    </>
  )
}

// "¿Continuás donde lo dejaste?": debajo del saludo, mientras haya un borrador con contenido.
function AvisoBorrador({ draft, onContinue, onDiscard }) {
  return (
    <div className="mx-4 rounded-xl border border-app-purple/30 px-3 py-2.5 min-w-0" style={{ backgroundColor: '#1a1625' }}>
      <p className="text-app-text text-sm font-semibold">¿Continuás donde lo dejaste?</p>
      <p className="text-app-muted text-xs mt-0.5 min-w-0 break-words">{formatResumeSummary(draft)}</p>
      <div className="flex gap-2 mt-2">
        <button onClick={onContinue} className="flex-1 py-2 rounded-lg bg-app-purple text-white text-xs font-semibold">Continuar</button>
        <button onClick={onDiscard} className="flex-1 py-2 rounded-lg bg-app-elevated text-app-muted text-xs border border-white/8">Descartar</button>
      </div>
    </div>
  )
}
// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Inicio() {
  const { user, settings, profile, updateProfile } = useAuthContext()
  const { plan, original, neverIds, exclusiones } = useSemanaPlan()
  const navigate = useNavigate()
  const { workouts, loading, reload } = useWorkouts()

  const { resolveDraft, clearDraft: clearWorkoutInProgress } = useWorkoutDraft()
  const [resumeDraft, setResumeDraft] = useState(null)
  const [resumeChecked, setResumeChecked] = useState(false)
  // "Solo esta semana" (✏️ del Plan semanal).
  const [editando, setEditando] = useState(false)
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [errorEdicion, setErrorEdicion] = useState(null)

  const diasSemana = getThisWeekCount(workouts)
  const hoy = getTodayLocal()
  const lunes = getWeekStartLocal()
  const { streak, today, cumplidas, fuegoEncendido } = useStreak() // el mismo cálculo que Progreso
  const streakCard = {
    current: streak.current,
    ranking: listStreaks(streak, today).slice(0, 3),
    total: cumplidas.total,
    encendido: fuegoEncendido,
  }
  const weeklyGoal = getWeeklyGoal(profile)
  const irA = (a) => navigate(a.path, a.state ? { state: a.state } : undefined)
  const inactivityInfo = computeInactivityInfo(workouts, profile)

  const saveInactividad = (motivo) => {
    if (!inactivityInfo) return
    updateProfile({
      inactividad: {
        motivo,
        lastWorkoutDate: inactivityInfo.lastRealDate,
        days: inactivityInfo.daysSince,
        answeredAt: getTodayLocal(),
      },
    })
    dismissNotice()
  }

  // Se resuelve en cada montaje: local vs. nube, descarta si tiene 7+ días, y solo ofrece continuar si el
  // borrador ganador tiene contenido real. Mientras no se resuelve, la cola de avisos espera.
  useEffect(() => {
    if (!user?.uid) return
    let active = true
    resolveDraft().then(winner => {
      if (!active) return
      setResumeDraft(winner)
      setResumeChecked(true)
    })
    return () => { active = false }
  }, [user?.uid]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Cola de avisos (orden y reglas en utils/homeNotices.js) ───────────────
  const noticeSession = getNoticeSession(user?.uid)
  const [noticeGap, setNoticeGap] = useState(false)

  // Racha cortada: una vez por racha (profile.ultimoCorteVisto).
  const cutNotice = getCutNotice({ streak, ultimoCorteVisto: profile?.ultimoCorteVisto, today })

  // Resumen semanal: solo los lunes y una vez por semana.
  const summaryKey = WEEKLY_SUMMARY_KEY + getWeekStartLocal()
  const summaryDue = noticeSession.active === 'summary' || (new Date().getDay() === 1 && !localStorage.getItem(summaryKey))
  const weeklySummaryStats = summaryDue ? computeWeeklyStats(workouts) : null

  const noticeReady = !loading && resumeChecked && !noticeGap
  const notice = currentNotice({
    ready: noticeReady,
    candidates: {
      draft: false, // el borrador va como aviso debajo del saludo (AvisoBorrador), no en la cola de modales
      cut: !!cutNotice,
      inactivity: !!inactivityInfo,
      summary: !!weeklySummaryStats,
    },
    session: noticeSession,
  })

  // Cierra el aviso abierto y deja una pausa antes del siguiente, para que un doble toque no lo conteste.
  const dismissNotice = () => {
    closeNotice(noticeSession)
    setNoticeGap(true)
  }

  useEffect(() => {
    if (!noticeReady) return
    if (!notice) {
      if (noticeSession.active) dismissNotice() // dejó de corresponder (p. ej. llegaron datos nuevos)
      return
    }
    showNotice(noticeSession, notice)
    if (notice === 'summary') localStorage.setItem(summaryKey, '1')
  }, [noticeReady, notice]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!noticeGap) return
    const timer = setTimeout(() => setNoticeGap(false), NOTICE_GAP_MS)
    return () => clearTimeout(timer)
  }, [noticeGap])

  // Salir de Inicio con un aviso abierto cuenta como cerrarlo.
  useEffect(() => () => closeNotice(noticeSession), [noticeSession])

  const closeCutNotice = () => {
    if (cutNotice) updateProfile({ ultimoCorteVisto: cutNotice.fin })
    dismissNotice()
  }

  // Continuar no cierra a mano: al salir de Inicio se da por visto, sin mostrar el siguiente en el medio.
  const continueDraft = () => navigate('/registro')
  const discardDraft = () => { clearWorkoutInProgress(); setResumeDraft(null) }

  const tira = tiraSemana({ plan, lunes, hoy, workouts })
  const errorLista = exclusiones.estado === 'error'
  const estado = estadoHoy({ plan, lunes, hoy, workouts, profile })
  if (errorLista) {
    for (const d of tira) {
      if (d.plan?.tipo === 'gimnasio' && !d.plan.rutina && !d.plan.noDisponible) d.plan.errorLectura = ERROR_EXCLUSIONES
    }
  }
  const cambiarDia = async (dia, tipo) => {
    if (!neverIds) return setErrorEdicion(ERROR_EXCLUSIONES)
    setGuardandoEdicion(true); setErrorEdicion(null)
    try {
      await guardarEdicionDia({ uid: user.uid, plan: original, lunes, dia, tipo, hoy, neverIds, workouts })
    } catch {
      setErrorEdicion('No pudimos guardar el cambio. Revisá tu conexión e intentá de nuevo.')
    } finally { setGuardandoEdicion(false) }
  }

  useEffect(() => {
    let lastDate = getTodayLocal()
    const timer = setInterval(() => {
      const now = getTodayLocal()
      if (now !== lastDate) { lastDate = now; reload() }
    }, 60000)
    const onVisible = () => { if (document.visibilityState === 'visible') reload() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [reload])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-app-muted text-sm animate-pulse-slow">Cargando...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-app-bg animate-fadeIn flex flex-col">
      <InicioBloques
        saludo={<HeroPortada />}
        aviso={resumeDraft && <AvisoBorrador draft={resumeDraft} onContinue={continueDraft} onDiscard={discardDraft} />}
        descarga={settings?.deloadActive && (
          <div className="mx-4 mt-2 bg-app-gold/10 border border-app-gold/30 rounded-xl px-3 py-1.5 flex items-center gap-2">
            <span className="text-app-gold text-xs font-medium">🔄 Semana de descarga activa</span>
          </div>
        )}
        anillo={<AnilloSemana anillo={anilloSemana({ plan, lunes, workouts, diasEntrenados: diasSemana, objetivo: weeklyGoal })} streakCard={streakCard} />}
        frase={<FraseDiariaCard workouts={workouts} />}
        plan={(
          <>
          {errorLista && hasSavedAnswers(plan) && <p role="alert">{ERROR_EXCLUSIONES} <button onClick={exclusiones.reintentar}>Reintentar</button></p>}
          {plan?.semanas?.[lunes]?.requiereActualizacion && (
            <button type="button" className="text-app-purple-light text-sm underline" onClick={() => navigate('/plan')}>
              Revisá las rutinas pendientes en Mi semana
            </button>
          )}
          <PlanSemanal
            dias={tira}
            workouts={workouts}
            conPlan={hasSavedAnswers(plan)}
            onSoloEstaSemana={() => { setErrorEdicion(null); setEditando(true) }}
            onTodasLasSemanas={() => navigate('/plan/cuestionario', { state: { from: '/', step: 'semana' } })}
          />
          </>
        )}
        hoy={<HoyCard estado={errorLista && (estado.armando || estado.estado === 'armando') ? { estado: 'no_disponible', mensaje: ERROR_EXCLUSIONES } : estado} onIr={irA} />}
        ultimo={<UltimoEntrenamiento workouts={workouts} />}
      />

      <Modal isOpen={editando} onClose={() => setEditando(false)} title="Solo esta semana">
        <EditarSemana dias={tira} onCambiar={cambiarDia} guardando={guardandoEdicion} error={errorEdicion} />
      </Modal>
      <Modal isOpen={notice === 'summary'} onClose={dismissNotice} title="Resumen de la semana 📊">
        {weeklySummaryStats && (
          <WeeklySummaryModal
            stats={weeklySummaryStats}
            onClose={dismissNotice}
            onViewProgress={() => navigate('/progreso')}
          />
        )}
      </Modal>

      <Modal isOpen={notice === 'cut'} onClose={closeCutNotice} title="Fin de la racha">
        {cutNotice && <CutStreakModal notice={cutNotice} onClose={closeCutNotice} />}
      </Modal>

      <Modal isOpen={notice === 'inactivity'} onClose={() => saveInactividad('sin_respuesta')} title="¡Qué bueno verte de vuelta! 💜">
        {inactivityInfo && <InactivityModal daysSince={inactivityInfo.daysSince} onSave={saveInactividad} />}
      </Modal>

      {/* Pausa entre dos avisos: un segundo toque no cae en lo que hay detrás. */}
      {noticeGap && <div className="fixed inset-0 z-50" aria-hidden="true" />}
    </div>
  )
}

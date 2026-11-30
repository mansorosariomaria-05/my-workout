import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { isToday, isYesterday, differenceInDays, format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { Lightbulb, CloudUpload } from 'lucide-react'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from '../hooks/useWorkouts'
import { useWorkoutDraft } from '../context/WorkoutDraftContext'
import { dateToLocal, getTodayLocal, getWeekStartLocal } from '../utils/dates'
import { REAL_WORKOUT_TYPES, computeStreak } from '../utils/streak'
import { rankStreaks, getCutNotice, formatWeeks } from '../utils/streakView'
import { getWeeklyGoal } from '../utils/progressStats'
import { getInactivityInfo } from '../utils/inactivity'
import { getPendingWeeks } from '../utils/pendingWeeks'
import { getNoticeSession, currentNotice, showNotice, closeNotice } from '../utils/homeNotices'
import { createWeekAnswerer } from '../utils/weekAnswer'
import { sundayOf } from '../utils/weeks'
import { formatKg, formatScore } from '../utils/format'
import { computeDailySuggestion, getCachedStrengthAlternative, canOfferStrengthAlternative } from '../utils/dailySuggestion'
import { getNeverList } from '../services/db'
import { normalizeIdList } from '../utils/exerciseAliases'
import { FRASES_PRE, FRASES_POST } from '../data/frases'
import HeroPortada from '../components/inicio/HeroPortada'
import Logros from '../components/inicio/Logros'
import WeekCalendar from '../components/inicio/WeekCalendar'
import Modal from '../components/ui/Modal'
import WeeklyStreakCard from '../components/progreso/WeeklyStreakCard'

const DAILY_SUGGESTION_KEY = (uid) => `daily_suggestion_${uid}`

function readSuggestionCache(uid) {
  try {
    const raw = localStorage.getItem(DAILY_SUGGESTION_KEY(uid))
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function writeSuggestionCache(uid, entry) {
  try { localStorage.setItem(DAILY_SUGGESTION_KEY(uid), JSON.stringify(entry)) } catch {}
}

// "Hoy no" de la tarjeta de rutina de regreso: guarda la fecha (YYYY-MM-DD) en que se ocultó.
const REGRESO_DISMISSED_KEY = (uid) => `regreso_dismissed_${uid}`

function readRegresoDismissed(uid) {
  try { return localStorage.getItem(REGRESO_DISMISSED_KEY(uid)) } catch { return null }
}

function writeRegresoDismissed(uid, dateStr) {
  try { localStorage.setItem(REGRESO_DISMISSED_KEY(uid), dateStr) } catch {}
}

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
  const tipo = TYPE_LABELS[draft.type] ?? draft.type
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

function ResumeDraftModal({ draft, onContinue, onDiscard }) {
  if (!draft) return null
  return (
    <div className="space-y-4">
      <p className="text-app-text text-sm leading-relaxed">{formatResumeSummary(draft)}</p>
      <div className="flex gap-2 pt-1">
        <button onClick={onContinue} className="flex-1 py-2.5 rounded-xl bg-app-purple text-white text-sm font-medium">Continuar</button>
        <button onClick={onDiscard} className="flex-1 py-2.5 rounded-xl bg-app-elevated text-app-muted text-sm border border-white/8">Descartar</button>
      </div>
    </div>
  )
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
    ;(w.muscleGroups ?? []).forEach(m => muscles.add(m))
    ;(w.exercises ?? []).forEach(e => e.muscle && muscles.add(e.muscle))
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
  const fatigues = lastWeek.filter(w => w.fatigue != null).map(w => w.fatigue)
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
          {prs.map(([name, { from, to }]) => <p key={name} className="text-app-muted text-xs">{name}: {formatKg(from)} → {formatKg(to)}</p>)}
        </div>
      )}
      {avgFatigue != null && (
        <div className="bg-app-bg rounded-xl px-4 py-2.5 flex items-center justify-between">
          <p className="text-app-muted text-xs">Cansancio promedio</p>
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
// Las claves son las de profile.semanasJustificadas.
const SEMANA_OPTIONS = [
  { key: 'viaje',      icon: '✈️', label: 'Viaje' },
  { key: 'enfermedad', icon: '🤒', label: 'Enfermedad' },
  { key: 'lesion',     icon: '🤕', label: 'Lesión' },
  { key: 'otro',       icon: '💬', label: 'Otro motivo' },
]

const formatDayMonth = (dateStr) => `${dateStr.slice(8, 10)}/${dateStr.slice(5, 7)}`

// disabled: hay una respuesta guardándose. El texto se vuelve a montar al cambiar de semana (key) para que se note.
function MissedWeekModal({ monday, disabled, failed, onSave, onSkip }) {
  return (
    <div className="space-y-4">
      <p key={monday} className="text-app-muted text-sm leading-relaxed animate-fadeIn">
        La semana del <span className="text-app-text font-semibold">{formatDayMonth(monday)} al {formatDayMonth(sundayOf(monday))}</span> no registraste entrenamientos. ¿Qué pasó?
      </p>
      <div className="grid grid-cols-2 gap-3">
        {SEMANA_OPTIONS.map(({ key, icon, label }) => (
          <button
            key={key}
            onClick={() => onSave(key)}
            disabled={disabled}
            className="flex flex-col items-center gap-1.5 py-4 px-2 rounded-2xl border border-white/10 bg-app-bg text-app-muted hover:border-app-purple/40 active:scale-95 transition-all disabled:opacity-40"
          >
            <span className="text-2xl">{icon}</span>
            <span className="text-xs font-medium text-app-text text-center leading-tight">{label}</span>
          </button>
        ))}
      </div>
      {failed && <p className="text-app-amber text-xs text-center">No se pudo guardar. Probá de nuevo.</p>}
      <button onClick={onSkip} disabled={disabled} className="w-full py-2.5 rounded-xl bg-app-elevated text-app-muted text-sm border border-white/8 disabled:opacity-40">
        Ahora no
      </button>
    </div>
  )
}

// ─── Aviso de racha cortada ──────────────────────────────────────────────────
// notice: getCutNotice() (utils/streakView.js).
function CutStreakModal({ notice, onClose }) {
  return (
    <div className="space-y-4">
      <div className="text-app-muted text-sm leading-relaxed space-y-2">
        <p>
          Tu racha de <span className="text-app-text font-semibold">{formatWeeks(notice.semanas)}</span> terminó.
          {notice.rankText && <> {notice.rankText}</>}
        </p>
        <p>Esta semana empezás una nueva 💪</p>
      </div>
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
  if (w.type === 'fuerza') {
    const muscles = [...new Set([...(w.muscleGroups ?? []), ...(w.exercises?.map(e => e.muscle).filter(Boolean) ?? [])])].slice(0, 2)
    return 'Fuerza' + (muscles.length ? ' · ' + muscles.join(' + ') : '')
  }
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

function LastAndSuggestion({ workouts }) {
  const today = getTodayLocal()
  const [showNote, setShowNote] = useState(false)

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
    <div className="mx-4 rounded-xl border border-white/[0.06] overflow-hidden" style={{ backgroundColor: '#1a1625' }}>
      <div className="px-3 py-2.5">
        <div className="flex items-baseline gap-1.5 mb-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#94A3B8' }}>
            {title}
          </p>
          {!isTodayDate && (
            <>
              <span className="text-[9px]" style={{ color: '#4B5563' }}>—</span>
              <span className="text-[9px] font-normal normal-case tracking-normal" style={{ color: '#6B7280' }}>
                {fechaRelativa(mostRecentDate)}
              </span>
            </>
          )}
        </div>

        {multi && fuerzaW && otherW ? (
          <div className="grid grid-cols-2 gap-2">
            {[fuerzaW, otherW].map((w, i) => {
              const str = formatLastWorkout(w)
              return (
                <div key={i} className="min-w-0 bg-black/20 rounded-lg px-2.5 py-2">
                  <div className="flex items-center gap-1">
                    {str && <p className="text-app-text text-xs font-medium leading-snug flex-1 min-w-0 break-words">{str}</p>}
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
                <div className="flex items-center gap-1">
                  {str && <p className="text-app-text text-xs font-medium flex-1 min-w-0 break-words">{str}</p>}
                  {w._pendingSync && <CloudUpload size={12} color="#94A3B8" title="Pendiente de sincronizar" />}
                </div>
              </div>
            )
          })
        )}

        <div className="flex items-center justify-end mt-1">
          {!multi && recentWorkouts[0]?.notes && (
            <button
              onClick={() => setShowNote(n => !n)}
              className="flex items-center gap-0.5"
              style={{ color: '#6B7280', fontSize: '10px', fontStyle: 'italic' }}
            >
              {showNote ? 'ocultar ↑' : 'ver nota ↓'}
            </button>
          )}
        </div>
        {showNote && !multi && recentWorkouts[0]?.notes && (
          <p className="text-[10px] mt-1 leading-snug" style={{ color: '#94A3B8' }}>{recentWorkouts[0].notes}</p>
        )}
      </div>
    </div>
  )
}

// ─── Sugerencia del día ───────────────────────────────────────────────────────
// El cálculo puro vive en utils/dailySuggestion.js (computeDailySuggestion) — evaluado contra el
// historial ya cargado en memoria (workouts de useWorkouts), sin fetch propio a Firestore. Ver el
// useEffect de más abajo (dentro de Inicio()) para el cacheo diario en localStorage.
// getStrengthAlt: () => { type: 'fuerza', … } | { type: 'none', reason } — la alternativa de fuerza (con su caché),
// que se pide recién al tocar "Rutina de Fuerza". Sin esa prop no se ofrece el botón.
export function DailySuggestionCard({ suggestion, onDismissRegreso, getStrengthAlt }) {
  const [expanded, setExpanded] = useState(false)
  const [showAlt, setShowAlt] = useState(false)
  const [alt, setAlt] = useState(null)
  // Si la sugerencia cambia de tipo (por ejemplo después de guardar un entrenamiento), se vuelve a la tarjeta normal.
  useEffect(() => { setShowAlt(false); setExpanded(false) }, [suggestion?.type])
  const navigate = useNavigate()
  const { setDraft } = useWorkoutDraft()

  // Cómo empieza cada tipo de sugerencia (la normal de fuerza y la alternativa comparten esto).
  const startSuggestion = (sug) => {
    if (sug.type === 'cardio') {
      navigate('/registro', { state: { type: 'cardio' } })
      return
    }
    if (sug.routineId) {
      navigate('/registro', { state: { type: 'fuerza', routineId: sug.routineId } })
      return
    }
    if (sug.generatedIds?.length) {
      setDraft({
        step: 1,
        type: 'fuerza',
        detail: {
          exercises: [],
          mode: 'libre',
          selectedMuscles: sug.muscles ?? [],
          selectedRoutine: '',
          pendingGeneratedIds: sug.generatedIds,
        },
        fatigue: 5,
        notes: '',
        date: getTodayLocal(),
      })
      navigate('/registro')
    }
  }

  // Botón "Rutina de Fuerza": solo con sugerencia de cardio o descanso. Cambia la tarjeta a la alternativa.
  const offerAlt = typeof getStrengthAlt === 'function' && canOfferStrengthAlternative(suggestion)
  const altOpen = offerAlt && showAlt && !!alt
  const openAlt = () => { setAlt(getStrengthAlt()); setExpanded(false); setShowAlt(true) }
  const closeAlt = () => { setShowAlt(false); setExpanded(false) }
  const strengthBtn = offerAlt && (
    <button
      type="button"
      onClick={openAlt}
      className="px-3 py-1.5 rounded-lg border border-app-purple/40 text-app-purple-light text-xs font-medium bg-transparent active:opacity-70 transition-opacity"
    >
      Rutina de Fuerza
    </button>
  )

  if (!suggestion) {
    return (
      <div className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-pulse" style={{ backgroundColor: '#1a1625' }}>
        <p className="text-app-muted text-xs">Buscando tu sugerencia del día...</p>
      </div>
    )
  }

  if (suggestion.type === 'trained_today') {
    return (
      <p className="mx-4 text-center text-app-text text-sm font-semibold py-2">
        ¡Ya entrenaste! 💪 Descansá el resto del día 🤍
      </p>
    )
  }

  // Rutina de regreso (utils/returnRoutine.js): full body con pesos reducidos, solo si el usuario la elige.
  // "Empezar" arma el borrador con los ids pendientes y detail.regreso — FuerzaFlow aplica la reducción
  // al construir la precarga de ESA sesión; "Hoy no" la oculta por hoy.
  if (suggestion.type === 'regreso') {
    const startRegreso = () => {
      setDraft({
        step: 1,
        type: 'fuerza',
        detail: {
          exercises: [],
          mode: 'libre',
          selectedMuscles: suggestion.muscles ?? [],
          selectedRoutine: '',
          pendingGeneratedIds: suggestion.generatedIds,
          regreso: { pct: suggestion.reductionPct, days: suggestion.daysSince },
        },
        fatigue: 5,
        notes: '',
        date: getTodayLocal(),
      })
      navigate('/registro')
    }
    return (
      <div className="mx-4 rounded-xl border border-app-purple/30 px-3 py-3" style={{ backgroundColor: '#1a1625' }}>
        <p className="text-app-text text-sm font-semibold">🔁 Rutina de regreso</p>
        <p className="text-xs mt-1 leading-snug" style={{ color: '#94A3B8' }}>
          Hace {suggestion.daysSince} días que no entrenás fuerza. Te armé un full body para retomar con pesos ajustados.
        </p>
        <div className="flex gap-2 mt-2.5">
          <button
            onClick={startRegreso}
            className="flex-1 py-2 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
          >
            Empezar
          </button>
          <button
            onClick={onDismissRegreso}
            className="flex-1 py-2 rounded-lg bg-app-elevated text-app-muted text-xs border border-white/8 active:opacity-70 transition-opacity"
          >
            Hoy no
          </button>
        </div>
      </div>
    )
  }

  // Alternativa de fuerza (cardio / descanso): reemplaza el contenido de la tarjeta, con transición suave.
  if (altOpen) {
    const backLink = (
      <button
        type="button"
        onClick={closeAlt}
        className="text-[11px] active:opacity-70 transition-opacity"
        style={{ color: '#94A3B8' }}
      >
        ← Volver a la sugerencia
      </button>
    )
    if (alt.type === 'none') {
      return (
        <div key="alt-none" className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
          <p className="text-app-text text-xs font-semibold">Rutina de Fuerza</p>
          <p className="text-[10px] mt-1 leading-snug" style={{ color: '#94A3B8' }}>{alt.reason}</p>
          <div className="mt-2">{backLink}</div>
        </div>
      )
    }
    const altTitle = alt.routineName ?? alt.title
    return (
      <div key="alt" className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
        <div className="flex items-center gap-2 w-full">
          <div className="flex-shrink-0"><Lightbulb size={14} color="#9b7fd4" /></div>
          <button onClick={() => setExpanded(e => !e)} className="flex-1 min-w-0 text-left">
            <p className="text-app-text text-xs font-medium truncate">Rutina de Fuerza: {altTitle}</p>
            {alt.muscles?.length > 0 && (
              <p className="text-[10px] truncate" style={{ color: '#94A3B8' }}>{alt.muscles.join(' · ')}</p>
            )}
          </button>
        </div>
        {expanded && alt.reason && (
          <p className="text-[10px] mt-1.5 leading-snug" style={{ color: '#94A3B8' }}>{alt.reason}</p>
        )}
        <div className="flex items-center justify-between mt-2.5">
          {backLink}
          <button
            onClick={() => startSuggestion(alt)}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
          >
            Empezar
          </button>
        </div>
      </div>
    )
  }

  if (suggestion.type === 'descanso') {
    return (
      <div key="descanso" className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
        <p className="text-app-text text-xs font-semibold">Descanso 💤</p>
        <p className="text-[10px] mt-1 leading-snug" style={{ color: '#94A3B8' }}>{suggestion.sub}</p>
        {strengthBtn && <div className="flex items-center justify-start mt-2.5">{strengthBtn}</div>}
      </div>
    )
  }

  const title = suggestion.type === 'cardio' ? 'Cardio o Clase 🏃' : (suggestion.routineName ?? suggestion.title)
  const detail = suggestion.sub ?? suggestion.reason
  const label = `Hoy te sugerimos: ${title}`

  const handleStart = () => startSuggestion(suggestion)

  // Cardio con el botón de fuerza: título arriba y, abajo, "Rutina de Fuerza" a la izquierda y "Empezar" a la derecha.
  if (suggestion.type === 'cardio' && strengthBtn) {
    return (
      <div key="cardio" className="mx-4">
        <div className="rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
          <div className="flex items-center gap-2 w-full">
            <div className="flex-shrink-0"><Lightbulb size={14} color="#9b7fd4" /></div>
            <p className="flex-1 min-w-0 text-app-text text-xs font-medium truncate">{label}</p>
          </div>
          <div className="flex items-center justify-between mt-2.5">
            {strengthBtn}
            <button
              onClick={handleStart}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
            >
              Empezar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-4">
      <div
        className="rounded-xl border border-white/[0.06] px-3 py-2.5"
        style={{ backgroundColor: '#1a1625' }}
      >
        <div className="flex items-center gap-2 w-full">
          <div className="flex-shrink-0"><Lightbulb size={14} color="#9b7fd4" /></div>
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex-1 min-w-0 text-left"
          >
            <p className="text-app-text text-xs font-medium truncate">{label}</p>
          </button>
          <button
            onClick={handleStart}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
          >
            Empezar
          </button>
        </div>
        {expanded && detail && (
          <p className="text-[10px] mt-1.5 leading-snug" style={{ color: '#94A3B8' }}>{detail}</p>
        )}
      </div>
    </div>
  )
}

// ─── Stats cards ─────────────────────────────────────────────────────────────
const STATS_CARD_HEIGHT = '140px'

function StatsCards({ diasSemana, goal, streakCard }) {
  // El anillo se llena con el objetivo semanal del perfil (profile.diasSemana), no con un tope fijo.
  const maxDays = Math.max(1, goal)
  const clampedDays = Math.min(diasSemana, maxDays)
  const radius = 30
  const circ = 2 * Math.PI * radius
  const progress = clampedDays / maxDays
  const dash = circ - progress * circ

  const ratio = diasSemana / maxDays
  const ringColor = diasSemana === 0 ? 'rgba(255,255,255,0.1)'
    : ratio < 0.5 ? '#E05252'
    : ratio < 0.75 ? '#D49A3A'
    : ratio < 1 ? '#4A9EDB'
    : ratio === 1 ? '#40916C'
    : '#F5C842'

  const dayMessage = diasSemana > maxDays ? '¡Esta semana fue ideal! ⭐'
    : diasSemana === maxDays ? '¡Semana óptima! ✅'
    : null

  return (
    <div className="flex gap-3 mx-4">

      {/* Card izquierda — días */}
      <div className="relative flex-1 py-3 px-3 rounded-2xl border border-white/[0.06] flex flex-col items-center justify-center" style={{ backgroundColor: '#1a1625', height: STATS_CARD_HEIGHT }}>
        <span className="absolute top-1.5 left-2.5 text-[9px] text-app-muted">Esta semana</span>
        <div className="relative w-20 h-20 mb-1">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
            <circle
              cx="36" cy="36" r={radius} fill="none"
              stroke={ringColor} strokeWidth="5"
              strokeDasharray={circ}
              strokeDashoffset={diasSemana === 0 ? circ : dash}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold leading-none" style={{ color: ringColor }}>{diasSemana}</span>
            <span className="text-[9px] text-app-muted mt-0.5">días</span>
          </div>
        </div>
        {dayMessage && (
          <p className="text-[10px] font-medium text-center leading-tight" style={{ color: ringColor }}>{dayMessage}</p>
        )}
      </div>

      {/* Card derecha — "Racha semanal", se da vuelta al tocarla (dorso: mejores rachas) */}
      <div className="flex-1 min-w-0">
        <WeeklyStreakCard {...streakCard} height={STATS_CARD_HEIGHT} />
      </div>

    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Inicio() {
  const { user, settings, profile, updateProfile } = useAuthContext()
  const navigate = useNavigate()
  const { workouts, loading, reload, getWeeklyStreak3Plus } = useWorkouts()
  const { resolveDraft, clearDraft: clearWorkoutInProgress } = useWorkoutDraft()
  const [suggestion, setSuggestion] = useState(null)
  const [neverIds, setNeverIds] = useState(null)
  const [regresoDismissTick, setRegresoDismissTick] = useState(0)
  const [showSatBanner, setShowSatBanner] = useState(false)
  const [resumeDraft, setResumeDraft] = useState(null)
  const [resumeChecked, setResumeChecked] = useState(false)

  const diasSemana = getThisWeekCount(workouts)
  const { total: weeksWith3Plus } = getWeeklyStreak3Plus() // total histórico, memoizado en useWorkouts
  // Racha en curso, récord e historial. `today` está en las dependencias para que cambie con el día.
  const today = getTodayLocal()
  const semanasJustificadas = profile?.semanasJustificadas
  const streak = useMemo(
    () => computeStreak(workouts, semanasJustificadas ?? {}, today),
    [workouts, semanasJustificadas, today],
  )
  const streakCard = {
    current: streak.current,
    record: streak.record,
    ranking: rankStreaks(streak, today).slice(0, 3),
    total: weeksWith3Plus,
  }
  const weeklyGoal = getWeeklyGoal(profile)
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

  // Pregunta de semana sin entrenar: la respuesta en curso bloquea los botones (utils/weekAnswer.js).
  const [answering, setAnswering] = useState(null)
  const pendingWeeks = getPendingWeeks(workouts, profile?.semanasJustificadas)
  // La semana a la vista no cambia hasta que su respuesta se guardó.
  const askedWeek = answering && answering.status !== 'settling' ? answering.week : (pendingWeeks[0] ?? answering?.week)

  // Racha cortada: solo sin semanas por responder, y una vez por racha (profile.ultimoCorteVisto).
  const cutNotice = getCutNotice({ streak, pendingWeeks, ultimoCorteVisto: profile?.ultimoCorteVisto, today })

  // Resumen semanal: solo los lunes y una vez por semana.
  const summaryKey = WEEKLY_SUMMARY_KEY + getWeekStartLocal()
  const summaryDue = noticeSession.active === 'summary' || (new Date().getDay() === 1 && !localStorage.getItem(summaryKey))
  const weeklySummaryStats = summaryDue ? computeWeeklyStats(workouts) : null

  const noticeReady = !loading && resumeChecked && !noticeGap
  const notice = currentNotice({
    ready: noticeReady,
    candidates: {
      draft: !!resumeDraft,
      week: pendingWeeks.length > 0 || !!answering,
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
      if (noticeSession.active) dismissNotice() // dejó de corresponder (p. ej. ya no quedan semanas)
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

  // El guardado va por ref para mergear siempre sobre el perfil más reciente.
  // updateProfile hace merge superficial: se manda el objeto completo para no perder respuestas anteriores.
  const saveWeekRef = useRef(null)
  saveWeekRef.current = (week, motivo) => updateProfile({
    semanasJustificadas: { ...(profile?.semanasJustificadas ?? {}), [week]: motivo },
  })
  const [answerWeek] = useState(() => createWeekAnswerer({
    save: (week, motivo) => saveWeekRef.current(week, motivo),
    onChange: setAnswering,
  }))

  const skipWeekQuestion = () => {
    if (answering && answering.status !== 'error') return // se está guardando
    setAnswering(null)
    dismissNotice()
  }

  const closeCutNotice = () => {
    if (cutNotice) updateProfile({ ultimoCorteVisto: cutNotice.fin })
    dismissNotice()
  }

  // Continuar no cierra a mano: al salir de Inicio se da por visto, sin mostrar el siguiente en el medio.
  const continueDraft = () => navigate('/registro')
  const discardDraft = () => { clearWorkoutInProgress(); dismissNotice() }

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

  // Lista "never" (ejercicios que el usuario no quiere ver sugeridos): solo la usa la rutina de regreso.
  // Si no carga en 3 s o falla (offline), se sigue con lista vacía.
  useEffect(() => {
    if (!user?.uid) return
    let active = true
    const timeout = new Promise(resolve => setTimeout(() => resolve([]), 3000))
    Promise.race([getNeverList(user.uid), timeout])
      .catch(() => [])
      .then(ids => { if (active) setNeverIds(Array.isArray(ids) ? ids : []) })
    return () => { active = false }
  }, [user?.uid])

  const dismissRegreso = () => {
    if (!user?.uid) return
    writeRegresoDismissed(user.uid, getTodayLocal())
    setRegresoDismissTick(t => t + 1)
  }

  useEffect(() => {
    if (!user?.uid) return
    if (loading && !workouts.length) return // sin datos todavía — la card queda en estado de carga
    const today = getTodayLocal()
    const realCount = workouts.filter(w => REAL_WORKOUT_TYPES.includes(w.type)).length
    // "Hoy no" de la rutina de regreso: por hoy se muestra la sugerencia normal.
    const skipReturn = readRegresoDismissed(user.uid) === today
    // La reducción de la rutina de regreso depende del nivel y del motivo de inactividad: si cambian
    // (ej. se responde el aviso de 14 días), la sugerencia cacheada de hoy se recalcula.
    const profileKey = `${profile?.nivel ?? ''}|${profile?.inactividad?.motivo ?? ''}|${profile?.inactividad?.lastWorkoutDate ?? ''}`
    const cached = readSuggestionCache(user.uid)
    if (
      cached && cached.date === today && cached.realCount === realCount &&
      !!cached.skipReturn === skipReturn && (cached.profileKey ?? '') === profileKey
    ) {
      // La sugerencia cacheada del día puede traer ids de ejercicios fusionados (alias): se traducen al leerla.
      const sug = cached.suggestion
      setSuggestion(sug?.generatedIds ? { ...sug, generatedIds: normalizeIdList(sug.generatedIds) } : sug)
      return
    }
    if (neverIds === null) return // esperando la lista "never" antes de calcular (máx. 3 s)
    const computed = computeDailySuggestion({ workouts, profile, today, neverIds, skipReturn })
    setSuggestion(computed)
    writeSuggestionCache(user.uid, { date: today, realCount, suggestion: computed, skipReturn, profileKey })
  }, [user?.uid, loading, workouts, profile, neverIds, regresoDismissTick]) // eslint-disable-line react-hooks/exhaustive-deps

  // Alternativa de fuerza del botón "Rutina de Fuerza": caché diario propio (daily_strength_alt_{uid}) con
  // { date, realCount, suggestion }; se reusa si es de hoy y no cambió la cantidad de workouts reales.
  const getStrengthAlt = () => getCachedStrengthAlternative({ uid: user?.uid, workouts, profile, today: getTodayLocal() })

  useEffect(() => {
    if (loading) return
    if (new Date().getDay() !== 1) return
    const key = `saturday_banner_${getWeekStartLocal()}`
    if (localStorage.getItem(key)) return
    const lastSat = new Date()
    lastSat.setDate(lastSat.getDate() - 2)
    const satStr = dateToLocal(lastSat)
    const REAL = ['fuerza', 'cardio', 'clase', 'tabata']
    if (workouts.some(w => w.date === satStr && REAL.includes(w.type))) {
      setShowSatBanner(true)
      localStorage.setItem(key, '1')
    }
  }, [workouts, loading])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-app-muted text-sm animate-pulse-slow">Cargando...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-app-bg animate-fadeIn flex flex-col">
      <HeroPortada />

      {settings?.deloadActive && (
        <div className="mx-4 mt-2 bg-app-gold/10 border border-app-gold/30 rounded-xl px-3 py-1.5 flex items-center gap-2">
          <span className="text-app-gold text-xs font-medium">🔄 Semana de descarga activa</span>
        </div>
      )}

      <div className="flex-1 flex flex-col mt-2 pb-2 overflow-x-hidden">
        <div className="mb-2"><StatsCards diasSemana={diasSemana} goal={weeklyGoal} streakCard={streakCard} /></div>
        {showSatBanner && (
          <div className="mb-2 mx-4">
            <div className="flex items-center gap-3 rounded-xl px-4 py-3"
              style={{ backgroundColor: 'rgba(124,92,191,0.12)', border: '1px solid rgba(124,92,191,0.25)' }}>
              <span className="text-lg shrink-0">💪</span>
              <p className="text-sm leading-snug" style={{ color: '#9B7FD4' }}>
                Entrenaste el sábado. Hoy podés elegir descansar o hacer algo suave.
              </p>
            </div>
          </div>
        )}
        <div className="mb-2"><FraseDiariaCard workouts={workouts} /></div>
        <div className="mb-3"><WeekCalendar workouts={workouts} /></div>
        <div className="mb-2"><LastAndSuggestion workouts={workouts} /></div>
        <div className="mb-2"><DailySuggestionCard suggestion={suggestion} onDismissRegreso={dismissRegreso} getStrengthAlt={getStrengthAlt} /></div>
        <div className="mb-2"><Logros workouts={workouts} compact /></div>
      </div>

      <Modal isOpen={notice === 'summary'} onClose={dismissNotice} title="Resumen de la semana 📊">
        {weeklySummaryStats && (
          <WeeklySummaryModal
            stats={weeklySummaryStats}
            onClose={dismissNotice}
            onViewProgress={() => navigate('/progreso')}
          />
        )}
      </Modal>

      <Modal isOpen={notice === 'week'} onClose={skipWeekQuestion} title="Semana sin entrenar">
        {notice === 'week' && (
          <MissedWeekModal
            monday={askedWeek}
            disabled={!!answering && answering.status !== 'error'}
            failed={answering?.status === 'error'}
            onSave={motivo => answerWeek(askedWeek, motivo)}
            onSkip={skipWeekQuestion}
          />
        )}
      </Modal>

      <Modal isOpen={notice === 'cut'} onClose={closeCutNotice} title="Fin de la racha">
        {cutNotice && <CutStreakModal notice={cutNotice} onClose={closeCutNotice} />}
      </Modal>

      <Modal isOpen={notice === 'inactivity'} onClose={() => saveInactividad('sin_respuesta')} title="¡Qué bueno verte de vuelta! 💜">
        {inactivityInfo && <InactivityModal daysSince={inactivityInfo.daysSince} onSave={saveInactividad} />}
      </Modal>

      <Modal isOpen={notice === 'draft'} onClose={dismissNotice} title="¿Continuás donde lo dejaste?">
        <ResumeDraftModal draft={resumeDraft} onContinue={continueDraft} onDiscard={discardDraft} />
      </Modal>

      {/* Pausa entre dos avisos: un segundo toque no cae en lo que hay detrás. */}
      {noticeGap && <div className="fixed inset-0 z-50" aria-hidden="true" />}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../ui/Button'
import { FRASES_POST } from '../../data/frases'
import { detectPRs, detectImprovements } from '../../utils/prUtils'
import { formatKg, formatDeltaKg, formatNumber, formatKm } from '../../utils/format'
import { finiteFatigue } from '../../utils/progressStats'
import { readRunType, readRpe, runTypeLabel } from '../../utils/optionalFields'
import { formatDuration, formatPace, computeSpeedKmh, getEffectiveDurationSeconds, getEffectivePaceSecondsPerKm } from '../../utils/cardio'
import { nombreSesion } from '../../utils/sessionName'

const CONFETTI_COLORS = ['#7C5CBF', '#40916C', '#4A9EDB', '#F59E0B', '#E57373', '#9B7FD4']

function Confetti() {
  const pieces = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 92}%`, // ≤ 92 %: el papelito (hasta 14 px) no pasa del borde derecho
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: `${Math.random() * 0.6}s`,
    duration: `${1.5 + Math.random()}s`,
    size: `${6 + Math.random() * 8}px`,
  }))
  return (
    <>
      {pieces.map(p => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left, top: '-10px', background: p.color,
            width: p.size, height: p.size,
            animationDuration: p.duration, animationDelay: p.delay,
          }}
        />
      ))}
    </>
  )
}

function getMondayStr(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  const day = d.getDay()
  const offset = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + offset)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function getSundayStr(mondayStr) {
  const d = new Date(mondayStr + 'T12:00:00')
  d.setDate(d.getDate() + 6)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function getDayAchievement(workout, workouts) {
  const workoutMonday = getMondayStr(workout.date)
  const workoutSunday = getSundayStr(workoutMonday)
  const today = new Date()
  const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')
  const currentMonday = getMondayStr(todayStr)
  if (workoutMonday !== currentMonday) {
    return { text: '¡Entrenamiento guardado! 💪', color: 'text-app-purple-light', bg: 'bg-app-purple/10 border-app-purple/20' }
  }
  const thisWeekDates = new Set(
    workouts.filter(w => w.date >= workoutMonday && w.date <= workoutSunday).map(w => w.date)
  )
  thisWeekDates.add(workout.date)
  const count = thisWeekDates.size
  if (count >= 5) return { text: '¡Semana Ideal! ⭐', color: 'text-app-amber', bg: 'bg-app-amber/10 border-app-amber/20' }
  if (count === 4) return { text: '¡Óptimo conseguido! 🌟', color: 'text-app-green-light', bg: 'bg-app-green/10 border-app-green-light/20' }
  if (count === 3) return { text: '¡Ya entrenaste 3 días esta semana! 💪', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' }
  if (count === 2) return { text: `Ya van ${count} días esta semana 💪`, color: 'text-app-purple-light', bg: 'bg-app-purple/10 border-app-purple/20' }
  return { text: 'Empezaste la semana 💪', color: 'text-app-purple-light', bg: 'bg-app-purple/10 border-app-purple/20' }
}


export default function WorkoutSummary({ workout, onDone, workouts = [], pendingSync = false }) {
  // All hooks must be called unconditionally
  const [visible, setVisible]         = useState(true)
  const [secondsLeft, setSecondsLeft] = useState(5)
  const navigate   = useNavigate()
  const countdownRef  = useRef(null)
  const autoCloseRef  = useRef(null)
  const [postFrase] = useState(() => {
    const today = new Date()
    const key = `post_frase_${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    try {
      const saved = localStorage.getItem(key)
      if (saved) return JSON.parse(saved)
    } catch {}
    const frase = FRASES_POST[Math.floor(Math.random() * FRASES_POST.length)]
    try { localStorage.setItem(key, JSON.stringify(frase)) } catch {}
    return frase
  })

  const goHome = () => { setVisible(false); onDone?.(); navigate('/') }

  useEffect(() => {
    countdownRef.current = setInterval(() => {
      setSecondsLeft(s => {
        if (s <= 1) { clearInterval(countdownRef.current); return 0 }
        return s - 1
      })
    }, 1000)
    autoCloseRef.current = setTimeout(goHome, 8000)
    return () => {
      clearInterval(countdownRef.current)
      clearTimeout(autoCloseRef.current)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Regular workout summary ──────────────────────────────────────────────────
  const totalSets      = workout.exercises?.reduce((a, e) => a + (e.sets?.length ?? 0), 0) ?? 0
  const fatigue        = finiteFatigue(workout) // null = sin marcar: no se muestra
  const total          = workouts.length + 1
  const milestone      = [10, 20, 30, 50].find(m => total === m)
  const prs            = detectPRs(workout, workouts)
  const improvements   = detectImprovements(workout, workouts)
  const dayAchievement = getDayAchievement(workout, workouts)
  const canClose       = secondsLeft === 0

  if (!visible) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-app-bg/95 overflow-y-auto">
      <Confetti />
      <div className="text-center px-6 py-6 w-full max-w-sm animate-scaleIn">
        <div className="text-5xl mb-3">🎉</div>
        <h2 className="text-app-text text-xl font-bold mb-0.5">¡Entrenamiento completado!</h2>
        {pendingSync ? (
          <p className="text-app-amber text-xs mb-4 leading-snug">
            Guardado en tu dispositivo. Se va a subir solo cuando haya conexión.
          </p>
        ) : (
          <p className="text-app-muted text-xs mb-4">Guardado correctamente</p>
        )}

        <div className="bg-app-surface rounded-2xl p-4 mb-3 text-left space-y-2">
          {workout.type === 'fuerza' && (
            <>
              <p className="text-app-text font-semibold text-sm truncate min-w-0">{nombreSesion(workout.exercises)}</p>
              <div className="flex justify-between gap-3">
                <span className="text-app-muted text-sm shrink-0">Ejercicios</span>
                <span className="text-app-text font-semibold text-right min-w-0 break-words">{workout.exercises?.length ?? 0}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-app-muted text-sm shrink-0">Series totales</span>
                <span className="text-app-text font-semibold text-right min-w-0 break-words">{totalSets}</span>
              </div>
            </>
          )}
          {workout.type === 'cardio' && (() => {
            const durationSeconds = getEffectiveDurationSeconds(workout)
            const isBici = workout.activity === 'Bici'
            const paceOrSpeed = isBici
              ? (durationSeconds && workout.distancia ? `${computeSpeedKmh(durationSeconds, workout.distancia)} km/h` : null)
              : (getEffectivePaceSecondsPerKm(workout) != null ? formatPace(getEffectivePaceSecondsPerKm(workout)) : null)
            return (
              <>
                <div className="flex justify-between gap-3">
                  <span className="text-app-muted text-sm shrink-0">Actividad</span>
                  <span className="text-app-text font-semibold text-right min-w-0 break-words">{workout.activity}</span>
                </div>
                {durationSeconds > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-app-muted text-sm shrink-0">Tiempo</span>
                    <span className="text-app-text font-semibold text-right min-w-0 break-words">{formatDuration(durationSeconds)}</span>
                  </div>
                )}
                {workout.distancia > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-app-muted text-sm shrink-0">Distancia</span>
                    <span className="text-app-text font-semibold text-right min-w-0 break-words">{formatKm(workout.distancia)}</span>
                  </div>
                )}
                {paceOrSpeed && (
                  <div className="flex justify-between gap-3">
                    <span className="text-app-muted text-sm shrink-0">{isBici ? 'Velocidad' : 'Ritmo'}</span>
                    <span className="text-app-text font-semibold text-right min-w-0 break-words">{paceOrSpeed}</span>
                  </div>
                )}
                {readRunType(workout) && (
                  <div className="flex justify-between gap-3">
                    <span className="text-app-muted text-sm shrink-0">Tipo de salida</span>
                    <span className="text-app-text font-semibold text-right min-w-0 break-words">{runTypeLabel(readRunType(workout))}</span>
                  </div>
                )}
              </>
            )
          })()}
          {workout.type === 'clase' && (
            <div className="flex justify-between gap-3">
              <span className="text-app-muted text-sm shrink-0">Clase</span>
              <span className="text-app-text font-semibold text-right min-w-0 break-words">{workout.clase}</span>
            </div>
          )}
          {readRpe(workout) != null && (
            <div className="flex justify-between gap-3">
              <span className="text-app-muted text-sm shrink-0">Esfuerzo</span>
              <span className="text-app-text font-semibold text-right min-w-0 break-words">{readRpe(workout)}/10</span>
            </div>
          )}
          {fatigue != null && (
            <div className="flex justify-between gap-3">
              <span className="text-app-muted text-sm shrink-0">Cansancio</span>
              <span className={`font-semibold ${
                fatigue <= 4 ? 'text-app-green-light' : fatigue <= 7 ? 'text-app-amber' : 'text-app-coral'
              }`}>{fatigue}/10</span>
            </div>
          )}
        </div>

        <div className={`rounded-xl px-4 py-3 mb-3 border ${dayAchievement.bg}`}>
          <p className={`text-sm font-medium ${dayAchievement.color}`}>{dayAchievement.text}</p>
        </div>

        {prs.length > 0 && (
          <div className="bg-app-gold/10 border border-app-gold/20 rounded-xl px-4 py-3 mb-3">
            {prs.map((pr, i) => (
              <p key={i} className="text-app-gold text-sm font-medium">
                ¡Nuevo récord en {pr.name}! 🏆 {formatKg(pr.weight)}
              </p>
            ))}
          </div>
        )}

        {improvements.filter(imp => !prs.some(pr => pr.name === imp.name)).map((imp, i) => (
          <div key={i} className="rounded-xl px-4 py-2.5 mb-3" style={{ backgroundColor: 'rgba(64,145,108,0.12)', border: '1px solid rgba(64,145,108,0.25)' }}>
            <p className="text-sm" style={{ color: '#40916C' }}>
              {imp.type === 'weight'
                ? `¡Subiste ${(formatDeltaKg(imp.deltaW) ?? formatKg(imp.deltaW)).replace(/^\+/, '')} en ${imp.name}! 💪`
                : imp.unit === 'secs'
                  ? `¡Aguantaste ${formatNumber(imp.deltaR)} seg más en ${imp.name}! 🎯`
                  : `¡Hiciste ${formatNumber(imp.deltaR)} rep${imp.deltaR > 1 ? 's' : ''} más en ${imp.name}! 🎯`}
            </p>
          </div>
        ))}

        {milestone && (
          <div className="bg-app-purple/10 border border-app-purple/20 rounded-xl px-4 py-3 mb-3">
            <p className="text-app-purple-light text-sm font-medium">
              ¡{milestone} entrenamientos completados! 💎
            </p>
          </div>
        )}

        <div
          className="rounded-xl px-4 pt-3 pb-4 mb-3 border border-app-purple/15 text-left animate-fadeIn"
          style={{ backgroundColor: '#13131F' }}
        >
          <p className="text-white leading-relaxed" style={{ fontSize: '13px' }}>{postFrase.frase}</p>
          {postFrase.autor && (
            <p className="text-[10px] mt-1.5" style={{ color: '#9B7FD4' }}>— {postFrase.autor}</p>
          )}
        </div>

        <Button variant="secondary" size="lg" onClick={goHome} disabled={!canClose}
          className={!canClose ? 'opacity-50' : ''}
        >
          {!canClose ? `Ver inicio (${secondsLeft}s)` : 'Ver inicio'}
        </Button>
      </div>
    </div>
  )
}

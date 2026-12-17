import { REAL_WORKOUT_TYPES } from '../../utils/streak'
import { compareWorkoutsAsc } from '../../utils/workoutOrder'
import { formatDuration, formatPace, computeSpeedKmh, getEffectiveDurationSeconds, getEffectivePaceSecondsPerKm } from '../../utils/cardio'
import { readRunType, readRpe, runTypeLabel } from '../../utils/optionalFields'
import { formatNumber, formatPercent, formatKm } from '../../utils/format'
import { getExerciseUnit, formatSetText } from '../../utils/exerciseUnit'
import { nombreSesion } from '../../utils/sessionName'
import { isTrainedMuscle, workoutMuscleGroups } from '../../utils/exerciseTipo'


const TYPE_META = {
  fuerza: { label: 'Fuerza', emoji: '💪', dot: 'bg-app-purple',      text: 'text-app-purple-light' },
  cardio: { label: 'Cardio', emoji: '🏃', dot: 'bg-app-green-light', text: 'text-app-green-light' },
  clase:  { label: 'Clase',  emoji: '🧘', dot: 'bg-app-blue-light',  text: 'text-app-blue-light' },
  tabata: { label: 'Tabata', emoji: '⏱️', dot: 'bg-app-amber',       text: 'text-app-amber' },
}

// Músculos trabajados de una sesión de fuerza (sin Movilidad).
export const musculosDe = (w) => [...new Set((w.muscleGroups?.length ? w.muscleGroups : workoutMuscleGroups(w.exercises ?? [])).filter(isTrainedMuscle))]


// Detalle de un entrenamiento (solo lectura) — mismo estilo compacto para los 4 tipos.
export function WorkoutDetailBlock({ workout }) {
  const meta = TYPE_META[workout.type] ?? { label: workout.type, emoji: '📋', dot: 'bg-app-purple', text: 'text-app-purple-light' }
  const label = workout.type === 'fuerza' ? nombreSesion(workout.exercises) : meta.label

  return (
    <div className="bg-app-bg rounded-xl p-3 space-y-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
        <span className={`text-xs font-semibold truncate min-w-0 ${meta.text}`}>{meta.emoji} {label}</span>
        {workout.deload && <span className="text-app-gold text-[10px] ml-1 shrink-0">🔄 Descarga</span>}
      </div>

      {workout.type === 'fuerza' && (
        <div className="space-y-1.5">
          {workout.exercises?.map((e, i) => (
            <p key={i} className="text-app-text text-xs leading-snug">
              <span className="font-medium min-w-0 break-words">{e.name}</span>
              {e.sets?.length > 0 && (
                <span className="text-app-muted"> — {e.sets.map(s => formatSetText(s, getExerciseUnit(e))).join(' · ')}</span>
              )}
            </p>
          ))}
          {musculosDe(workout).length > 0 && (
            <p className="text-app-muted text-[11px] min-w-0 break-words">Músculos: {musculosDe(workout).join(' · ')}</p>
          )}
          {workout.cinta && (
            <p className="text-app-muted text-xs">
              Cinta{workout.cinta.tipo ? ` · ${workout.cinta.tipo}` : ''}
              {[
                workout.cinta.min ? `${workout.cinta.min} min` : null,
                workout.cinta.kmh ? `${formatNumber(workout.cinta.kmh)} km/h` : null,
                workout.cinta.inclinacion ? `${formatPercent(workout.cinta.inclinacion)} inclinación` : null,
              ].filter(Boolean).map(s => ` · ${s}`).join('')}
            </p>
          )}
        </div>
      )}

      {workout.type === 'cardio' && (() => {
        const durationSeconds = getEffectiveDurationSeconds(workout)
        const isBici = workout.activity === 'Bici'
        const paceOrSpeed = isBici
          ? (durationSeconds && workout.distancia ? `${computeSpeedKmh(durationSeconds, workout.distancia)} km/h` : null)
          : (getEffectivePaceSecondsPerKm(workout) != null ? formatPace(getEffectivePaceSecondsPerKm(workout)) : null)
        return (
          <p className="text-app-text text-xs">
            {workout.activity}
            {workout.activity && ' — '}
            {[
              durationSeconds ? formatDuration(durationSeconds) : null,
              workout.distancia ? formatKm(workout.distancia) : null,
              paceOrSpeed,
              runTypeLabel(readRunType(workout)),
            ].filter(Boolean).join(' · ')}
          </p>
        )
      })()}

      {workout.type === 'clase' && (
        <p className="text-app-text text-xs">
          {workout.clase}
          {workout.clase && workout.duracion && ' — '}
          {workout.duracion ? `${workout.duracion} min` : ''}
        </p>
      )}

      {workout.type === 'tabata' && (
        <p className="text-app-text text-xs">{workout.tabataName ?? 'Sesión de Tabata'}</p>
      )}

      {readRpe(workout) != null && (
        <p className="text-app-muted text-[10px]">
          <span className="text-app-text font-medium">Esfuerzo {readRpe(workout)}/10</span>
        </p>
      )}
      {workout.fatigue != null && (
        <p className="text-app-muted text-[10px]">
          Cansancio: <span className="text-app-text font-medium">{workout.fatigue}/10</span>
        </p>
      )}
      {workout.notes && (
        <p className="text-app-muted text-[10px] leading-snug pt-1 border-t border-white/5 min-w-0 break-words">{workout.notes}</p>
      )}
    </div>
  )
}

// Entrenamientos reales de una fecha, en orden cronológico (compareWorkoutsAsc).
export const entrenamientosDelDia = (workouts, fecha) =>
  (workouts ?? []).filter(w => w.date === fecha && REAL_WORKOUT_TYPES.includes(w.type)).sort(compareWorkoutsAsc)

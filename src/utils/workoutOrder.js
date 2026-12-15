// Orden de workouts: la fecha ('YYYY-MM-DD') no tiene hora, así que dos sesiones del mismo día se desempatan por el
// momento de creación. Ver LOGICA_TECNICA.md sección 1 (Convenciones → Orden de workouts).

// Momento de creación en milisegundos, o null si no se conoce. Fuentes, en orden:
//  - createdAt de Firestore (Timestamp: toMillis()),
//  - createdAt serializado por el caché de localStorage ({ seconds, nanoseconds } o { _seconds, _nanoseconds }),
//  - createdAt numérico (ms) o Date (workouts recién guardados en esta sesión),
//  - _draftCreatedAt de un borrador pendiente de sincronizar.
export function workoutCreatedMs(w) {
  const c = w?.createdAt
  if (c != null) {
    if (typeof c === 'number' && Number.isFinite(c)) return c
    if (c instanceof Date && Number.isFinite(c.getTime())) return c.getTime()
    if (typeof c === 'object') {
      if (typeof c.toMillis === 'function') {
        const ms = c.toMillis()
        if (Number.isFinite(ms)) return ms
      }
      const s = c.seconds ?? c._seconds
      const ns = c.nanoseconds ?? c._nanoseconds ?? 0
      if (typeof s === 'number' && Number.isFinite(s)) return s * 1000 + (Number(ns) || 0) / 1e6
    }
  }
  const d = w?._draftCreatedAt
  return typeof d === 'number' && Number.isFinite(d) ? d : null
}

// Más reciente primero: fecha descendente y, a igual fecha, creación descendente. Al que le falta el momento de
// creación queda después del que lo tiene; si les falta a los dos, devuelve 0 (Array.prototype.sort es estable,
// así que se conserva el orden que traían).
export function compareWorkoutsDesc(a, b) {
  const byDate = (b?.date ?? '').localeCompare(a?.date ?? '')
  if (byDate) return byDate
  const ca = workoutCreatedMs(a)
  const cb = workoutCreatedMs(b)
  if (ca == null && cb == null) return 0
  if (ca == null) return 1
  if (cb == null) return -1
  return cb - ca
}

// Cronológico (más viejo primero): el inverso exacto de compareWorkoutsDesc.
export const compareWorkoutsAsc = (a, b) => compareWorkoutsDesc(b, a)

// Copia ordenada, más reciente primero.
export const sortWorkoutsDesc = (list) => [...(list ?? [])].sort(compareWorkoutsDesc)

// Sesiones de fuerza de un ejercicio, más reciente primero: [{ date, sets, fatigue, createdAt, _draftCreatedAt }].
// limit: cuántas devolver (null = todas). Base de la precarga, la doble progresión y el modo regreso (useWorkouts).
export function exerciseSessions(workouts, exerciseId, limit = null) {
  const relevant = (workouts ?? [])
    .filter(w => w?.type === 'fuerza' && w.exercises?.some(e => e.exerciseId === exerciseId))
    .sort(compareWorkoutsDesc)
  return (limit == null ? relevant : relevant.slice(0, limit)).map(w => {
    const ex = w.exercises.find(e => e.exerciseId === exerciseId)
    return { date: w.date, sets: ex?.sets ?? [], fatigue: w.fatigue, createdAt: w.createdAt ?? null, _draftCreatedAt: w._draftCreatedAt ?? null }
  })
}

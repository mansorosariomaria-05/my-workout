// Rotación semanal determinista: un número de semana absoluto (semanas desde epoch) que cambia cada lunes y
// permite elegir de un pool el mismo elemento toda la semana y otro la siguiente, sin guardar nada.
// Origen: la selección de medallas semanales (eliminada junto con los logros); se conserva para el plan semanal.

const WEEK_MS = 7 * 86400000

// mondayStr: 'YYYY-MM-DD' del lunes de la semana (p. ej. getWeekStartLocal()). Se ancla al mediodía local para que
// zona horaria y horario de verano no cambien el resultado.
export function weekNumber(mondayStr) {
  return Math.floor(new Date(mondayStr + 'T12:00:00').getTime() / WEEK_MS)
}

// Elemento del pool que toca esta semana (pool[weekNum % length]); null si el pool está vacío.
export function pickForWeek(pool, weekNum) {
  if (!pool?.length) return null
  return pool[((weekNum % pool.length) + pool.length) % pool.length]
}

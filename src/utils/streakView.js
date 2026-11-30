// Presentación de la racha de computeStreak (utils/streak.js): ranking de mejores rachas, historial, semanas sin
// entrenar, formato de fechas y aviso de racha cortada. Funciones puras. Ver LOGICA_TECNICA.md sección 1.
import { MONTH_SHORT } from './viewPeriod.js'
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf } from './weeks.js'
import { getEmptyWeeks } from './pendingWeeks.js'

// Cuántas semanas completas hacia atrás puede haber ocurrido el corte para avisarlo.
export const CUT_NOTICE_LOOKBACK = 4

export const formatWeeks = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`

// Motivos con los que se puede responder una semana sin entrenar (claves de profile.semanasJustificadas).
export const WEEK_REASONS = [
  { key: 'viaje',      icon: '✈️', label: 'Viaje' },
  { key: 'enfermedad', icon: '🤒', label: 'Enfermedad' },
  { key: 'lesion',     icon: '🤕', label: 'Lesión' },
  { key: 'otro',       icon: '💬', label: 'Otro motivo' },
]

export const weekReasonLabel = (key) => WEEK_REASONS.find(r => r.key === key)?.label ?? 'Sin responder'

export const formatDayMonth = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
export const formatDayMonthYear = (d) => `${formatDayMonth(d)}/${d.slice(2, 4)}`

// Las rachas cortadas y, si current ≥ 1, la que está en curso (que nunca termina después de hoy).
function allStreaks(streak, today) {
  const all = (streak?.history ?? []).map(h => ({ ...h, enCurso: false }))
  if (streak?.current >= 1) {
    const fin = streak.currentFin > today ? today : streak.currentFin
    all.push({ inicio: streak.currentInicio, fin, semanas: streak.current, enCurso: true })
  }
  return all
}

// De la más larga a la más corta; ante un empate, la más reciente primero.
export function rankStreaks(streak, today = getTodayLocal()) {
  return allStreaks(streak, today).sort((a, b) => b.semanas - a.semanas || b.inicio.localeCompare(a.inicio))
}

// Historial: de la más reciente a la más vieja. esRecord marca la primera del ranking.
export function listStreaks(streak, today = getTodayLocal()) {
  const record = rankStreaks(streak, today)[0]?.inicio
  return allStreaks(streak, today)
    .sort((a, b) => b.inicio.localeCompare(a.inicio))
    .map(r => ({ ...r, esRecord: r.inicio === record }))
}

const CUT_CAUSES = {
  sin_responder: 'sin responder',
  otro: 'otro motivo',
  cuarta_justificada: '4ª semana justificada seguida',
}

// Causa del corte de una racha del historial (null para la que está en curso). La 4ª justificada no se corrige
// desde la causa: la semana ya está justificada.
export function describeCut(row) {
  if (!row?.corte) return null
  return {
    week: row.corte,
    text: `Se cortó la semana del ${formatDayMonthYear(row.corte)} · ${CUT_CAUSES[row.motivo]}`,
    editable: row.motivo !== 'cuarta_justificada',
  }
}

// Todas las semanas sin entrenar con su respuesta, de la más reciente a la más vieja.
export function listEmptyWeeks(workouts, semanasJustificadas = {}, today = getTodayLocal()) {
  return getEmptyWeeks(workouts, today)
    .reverse()
    .map(monday => ({ monday, motivo: semanasJustificadas?.[monday] ?? null }))
}

export const EMPTY_WEEKS_PAGE = 12

// pages: cuántas tandas se pidieron ("Ver más" suma una).
export function paginate(list, pages = 1, size = EMPTY_WEEKS_PAGE) {
  return { visible: list.slice(0, pages * size), hasMore: list.length > pages * size }
}

// "mar–may 2026" · "mar 2026" (mismo mes) · "nov 2025–feb 2026" (cruza de año).
export function formatStreakRange(inicio, fin) {
  const month = (d) => MONTH_SHORT[Number(d.slice(5, 7)) - 1]
  const [from, to] = [inicio.slice(0, 4), fin.slice(0, 4)]
  if (from !== to) return `${month(inicio)} ${from}–${month(fin)} ${to}`
  if (month(inicio) === month(fin)) return `${month(fin)} ${to}`
  return `${month(inicio)}–${month(fin)} ${to}`
}

// Frase según el puesto en el ranking (1 = la mejor). Del 4º en adelante, nada.
export function cutRankText(puesto) {
  if (puesto === 1) return '¡Fue tu récord!'
  if (puesto === 2 || puesto === 3) return `Fue tu ${puesto}ª mejor racha.`
  return null
}

// Aviso de la racha cortada más reciente, o null. closing cambia si ya hay otra racha en curso. No corresponde si:
//   · quedan semanas por responder (justificar una puede deshacer el corte);
//   · el corte no ocurrió en las últimas 4 semanas completas;
//   · ya se vio (ultimoCorteVisto = fecha de fin de esa racha).
export function getCutNotice({ streak, pendingWeeks, ultimoCorteVisto, today = getTodayLocal() }) {
  if (pendingWeeks?.length) return null
  const last = streak?.history?.at(-1)
  if (!last || last.fin === ultimoCorteVisto) return null
  if (last.corte < addDays(mondayOf(today), -7 * CUT_NOTICE_LOOKBACK)) return null
  const puesto = rankStreaks(streak, today).findIndex(r => r.inicio === last.inicio) + 1
  const closing = streak.current >= 1
    ? `Ya llevás ${formatWeeks(streak.current)} en la nueva 💪`
    : 'Esta semana empezás una nueva 💪'
  return { semanas: last.semanas, fin: last.fin, puesto, rankText: cutRankText(puesto), closing }
}

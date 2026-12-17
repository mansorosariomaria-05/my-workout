// Presentación de la racha de computeStreak (utils/streak.js): ranking de rachas, mensaje motivador, formato de
// fechas y aviso de racha cortada. Funciones puras. Ver LOGICA_TECNICA.md sección 1.
import { MONTH_SHORT } from './viewPeriod.js'
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf } from './weeks.js'

// Cuántas semanas completas hacia atrás puede haber ocurrido el corte para avisarlo.
// El aviso de racha cortada solo vale para un corte de la semana pasada (la en curso nunca corta): así un corte viejo
// que aparece solo por recalcular el historial con la regla nueva no avisa.
export const CUT_NOTICE_LOOKBACK = 1

export const formatWeeks = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`

// Ranking de rachas: las ya cortadas y, si current ≥ 1, la que está en curso (que nunca termina después de hoy).
// De la más larga a la más corta; ante un empate, la más reciente primero. Lo usan el historial de Progreso y el
// dorso de la tarjeta de Inicio. Cada fila: { inicio, fin, semanas, enCurso }.
export function listStreaks(streak, today = getTodayLocal()) {
  const all = (streak?.history ?? []).map(({ inicio, fin, semanas }) => ({ inicio, fin, semanas, enCurso: false }))
  if (streak?.current >= 1) {
    const fin = streak.currentFin > today ? today : streak.currentFin
    all.push({ inicio: streak.currentInicio, fin, semanas: streak.current, enCurso: true })
  }
  return all.sort((a, b) => b.semanas - a.semanas || b.inicio.localeCompare(a.inicio))
}

// Frase que va arriba del podio, o null si todavía no hubo ninguna racha.
export function getStreakMessage(streak) {
  const current = streak?.current ?? 0
  const record = streak?.record ?? 0
  if (!record) return null
  if (!current) {
    return `Ya lograste ${record} ${record === 1 ? 'semana seguida' : 'semanas seguidas'}. Podés volver a hacerlo, y superarlo.`
  }
  if (current >= record) return 'Estás en tu mejor racha. Cada semana es un récord nuevo.'
  return `Tu récord es de ${formatWeeks(record)}. Estás a ${record - current} de igualarlo.`
}

// "mar – may 2026" · "mar 2026" (mismo mes) · "nov 2025 – feb 2026" (cruza de año).
export function formatStreakRange(inicio, fin) {
  const month = (d) => MONTH_SHORT[Number(d.slice(5, 7)) - 1]
  const [from, to] = [inicio.slice(0, 4), fin.slice(0, 4)]
  if (from !== to) return `${month(inicio)} ${from} – ${month(fin)} ${to}`
  if (month(inicio) === month(fin)) return `${month(fin)} ${to}`
  return `${month(inicio)} – ${month(fin)} ${to}`
}

// Aviso de la racha cortada más reciente, o null. No corresponde si:
//   · el corte es anterior a la semana pasada (CUT_NOTICE_LOOKBACK = 1);
//   · ya se vio (ultimoCorteVisto = fecha de fin de esa racha).
export function getCutNotice({ streak, ultimoCorteVisto, today = getTodayLocal() }) {
  const last = streak?.history?.at(-1)
  if (!last || last.fin === ultimoCorteVisto) return null
  if (last.corte < addDays(mondayOf(today), -7 * CUT_NOTICE_LOOKBACK)) return null
  return {
    semanas: last.semanas,
    fin: last.fin,
    text: `Tu racha se cortó, pero ya lograste ${formatWeeks(last.semanas)}. Podés volver a hacerlo.`,
  }
}

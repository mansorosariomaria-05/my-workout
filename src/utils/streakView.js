// Presentación de la racha de computeStreak (utils/streak.js): ranking de mejores rachas, formato de fechas y
// aviso de racha cortada. Funciones puras. Ver LOGICA_TECNICA.md sección 1.
import { MONTH_SHORT } from './viewPeriod.js'
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf } from './weeks.js'

// Cuántas semanas completas hacia atrás puede haber ocurrido el corte para avisarlo.
export const CUT_NOTICE_LOOKBACK = 4

export const formatWeeks = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`

// Todas las rachas (las cortadas y, si current ≥ 1, la que está en curso), de la más larga a la más corta;
// ante un empate, la más reciente primero. La racha en curso nunca termina después de hoy.
export function rankStreaks(streak, today = getTodayLocal()) {
  const all = (streak?.history ?? []).map(h => ({ inicio: h.inicio, fin: h.fin, semanas: h.semanas, enCurso: false }))
  if (streak?.current >= 1) {
    const fin = streak.currentFin > today ? today : streak.currentFin
    all.push({ inicio: streak.currentInicio, fin, semanas: streak.current, enCurso: true })
  }
  return all.sort((a, b) => b.semanas - a.semanas || b.inicio.localeCompare(a.inicio))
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

// Aviso de la racha cortada más reciente, o null. No corresponde si:
//   · quedan semanas por responder (justificar una puede deshacer el corte);
//   · el corte no ocurrió en las últimas 4 semanas completas;
//   · ya se vio (ultimoCorteVisto = fecha de fin de esa racha).
export function getCutNotice({ streak, pendingWeeks, ultimoCorteVisto, today = getTodayLocal() }) {
  if (pendingWeeks?.length) return null
  const last = streak?.history?.at(-1)
  if (!last || last.fin === ultimoCorteVisto) return null
  if (last.corte < addDays(mondayOf(today), -7 * CUT_NOTICE_LOOKBACK)) return null
  const puesto = rankStreaks(streak, today).findIndex(r => r.inicio === last.inicio) + 1
  return { semanas: last.semanas, fin: last.fin, puesto, rankText: cutRankText(puesto) }
}

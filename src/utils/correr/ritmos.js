import { addDays } from '../weeks'
import { getEffectivePaceSecondsPerKm } from '../cardio'
import { PACE_MIN_SECONDS, PACE_MAX_SECONDS } from '../running'
import { RITMO_DIAS, RITMO_CORTA, RITMO_LARGA, RITMO_REDONDEO, RITMO_TEXTO_SIN_DATOS } from './constantes'

// Ritmos de las corridas. Puro: today llega como parámetro.

const esRunning = (w) => w?.type === 'cardio' && typeof w.activity === 'string' && w.activity.trim().toLowerCase() === 'running'

const mediana = (xs) => {
  const v = [...xs].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

// ritmoBase (seg/km): mediana del ritmo (paceSecondsPerKm, o duración ÷ distancia en workouts viejos) de las
// corridas de Running de hoy−59 a hoy, sin las de runType 'competencia' y sin ritmos imposibles (< 3:00 o > 12:00).
// Sin historial de ritmo: null.
export function calcularRitmoBase(workouts, today) {
  const desde = addDays(today, -(RITMO_DIAS - 1))
  const ritmos = (workouts ?? [])
    .filter(w => esRunning(w) && w.runType !== 'competencia' && typeof w.date === 'string' && w.date >= desde && w.date <= today)
    .map(w => Number(getEffectivePaceSecondsPerKm(w)))
    .filter(p => Number.isFinite(p) && p >= PACE_MIN_SECONDS && p <= PACE_MAX_SECONDS)
  if (ritmos.length) return { segundos: Math.round(mediana(ritmos)), fuente: 'historial' }
  return { segundos: null, fuente: null }
}

const redondear5 = (s) => Math.round(s / RITMO_REDONDEO) * RITMO_REDONDEO

// { ritmoMin, ritmoMax } (seg/km, redondeados a 5 s) para una corrida 'corta' o 'larga'; sin ritmo base u otro tipo,
// sin rango.
export function rangoRitmo(base, tipo) {
  const d = tipo === 'corta' ? RITMO_CORTA : tipo === 'larga' ? RITMO_LARGA : null
  if (base == null || !d) return { ritmoMin: null, ritmoMax: null }
  return { ritmoMin: redondear5(base + d[0]), ritmoMax: redondear5(base + d[1]) }
}

export const formatRitmo = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

// "6:30–6:50 /km", o "a ritmo cómodo, que puedas hablar" sin rango.
export const ritmoTexto = (c) =>
  c?.ritmoMin != null && c?.ritmoMax != null ? `${formatRitmo(c.ritmoMin)}–${formatRitmo(c.ritmoMax)} /km` : RITMO_TEXTO_SIN_DATOS

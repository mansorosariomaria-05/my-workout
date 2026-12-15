import { addDays } from '../weeks'
import { getEffectivePaceSecondsPerKm } from '../cardio'
import { PACE_MIN_SECONDS, PACE_MAX_SECONDS } from '../running'
import {
  RITMO_DIAS, RITMO_CORTA, RITMO_LARGA, RITMO_REDONDEO, RITMO_TIEMPO_RECIENTE_EXTRA, RITMO_TEXTO_SIN_DATOS,
} from './constantes'

// Ritmos del plan. Puro: today llega como parámetro.

const KM_RECIENTE = { '5K': 5, '10K': 10, '21K': 21.0975 }

const esRunning = (w) => w?.type === 'cardio' && typeof w.activity === 'string' && w.activity.trim().toLowerCase() === 'running'

const hmsASegundos = (str) => {
  const m = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(String(str ?? '').trim())
  if (!m) return null
  const s = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
  return s > 0 ? s : null
}

const mediana = (xs) => {
  const v = [...xs].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

// ritmoBase (seg/km): mediana del ritmo (paceSecondsPerKm, o duración ÷ distancia en workouts viejos) de las
// corridas de Running de hoy−59 a hoy, sin las de runType 'competencia' y sin ritmos imposibles (< 3:00 o > 12:00).
// Sin historial de ritmo: con carrera.tiempoReciente, el ritmo de ese tiempo + 60 s; si no, null.
export function calcularRitmoBase(workouts, today, carrera = null) {
  const desde = addDays(today, -(RITMO_DIAS - 1))
  const ritmos = (workouts ?? [])
    .filter(w => esRunning(w) && w.runType !== 'competencia' && typeof w.date === 'string' && w.date >= desde && w.date <= today)
    .map(w => Number(getEffectivePaceSecondsPerKm(w)))
    .filter(p => Number.isFinite(p) && p >= PACE_MIN_SECONDS && p <= PACE_MAX_SECONDS)
  if (ritmos.length) return { segundos: Math.round(mediana(ritmos)), fuente: 'historial' }
  const t = carrera?.tiempoReciente
  const seg = hmsASegundos(t?.tiempo)
  if (seg && KM_RECIENTE[t?.distancia]) return { segundos: Math.round(seg / KM_RECIENTE[t.distancia]) + RITMO_TIEMPO_RECIENTE_EXTRA, fuente: 'tiempo_reciente' }
  return { segundos: null, fuente: null }
}

const redondear5 = (s) => Math.round(s / RITMO_REDONDEO) * RITMO_REDONDEO

// { ritmoMin, ritmoMax } (seg/km, redondeados a 5 s) para una corrida; null sin ritmo base. La práctica de 21K usa el
// rango de la larga; caminar y trotar y la competencia no llevan rango.
export function rangoRitmo(base, tipo) {
  const d = tipo === 'corta' ? RITMO_CORTA : (tipo === 'larga' || tipo === 'practica_21k') ? RITMO_LARGA : null
  if (base == null || !d) return { ritmoMin: null, ritmoMax: null }
  return { ritmoMin: redondear5(base + d[0]), ritmoMax: redondear5(base + d[1]) }
}

export const formatRitmo = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

// "6:30–6:50 /km", o "a ritmo cómodo, que puedas hablar" sin rango.
export const ritmoTexto = (c) =>
  c?.ritmoMin != null && c?.ritmoMax != null ? `${formatRitmo(c.ritmoMin)}–${formatRitmo(c.ritmoMax)} /km` : RITMO_TEXTO_SIN_DATOS

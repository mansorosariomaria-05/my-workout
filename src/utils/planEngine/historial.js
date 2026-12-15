import { addDays } from '../weeks'
import { VENTANA_DIAS, REF_SEMANAS } from './constantes'

// Referencias del plan desde el historial real de Running. Funciones puras: today llega como parámetro.

export const round1 = (n) => Math.round(n * 10) / 10
// Redondeo hacia abajo a 0,1 km: así redondear nunca hace pasar una salida por encima del tope del 10 %.
export const floor1 = (n) => Math.floor(n * 10 + 1e-6) / 10

const esRunning = (w) => w?.type === 'cardio' && typeof w.activity === 'string' && w.activity.trim().toLowerCase() === 'running'
const numero = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null }

// Carreras reales con distancia > 0 y fecha ≤ hoy: [{ date, km }], de la más antigua a la más reciente.
export function corridasReales(workouts, today) {
  return (workouts ?? [])
    .filter(w => esRunning(w) && typeof w.date === 'string' && w.date <= today)
    .map(w => ({ date: w.date, km: Number(w.distancia) }))
    .filter(r => Number.isFinite(r.km) && r.km > 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

// largaRef: salida más larga de los últimos 30 días (hoy−29 a hoy); sin historial, carrera.largaActualKm.
// kmSemanaRef: km de las últimas 4 semanas (hoy−27 a hoy) ÷ 4; sin historial, carrera.kmSemanaActual.
export function referencias(workouts, today, carrera = null) {
  const runs = corridasReales(workouts, today)
  const d30 = addDays(today, -(VENTANA_DIAS - 1))
  const d28 = addDays(today, -(REF_SEMANAS * 7 - 1))
  const r30 = runs.filter(r => r.date >= d30)
  const r28 = runs.filter(r => r.date >= d28)
  return {
    largaRef: r30.length ? round1(Math.max(...r30.map(r => r.km))) : (numero(carrera?.largaActualKm) ?? 0),
    kmSemanaRef: r28.length ? round1(r28.reduce((a, r) => a + r.km, 0) / REF_SEMANAS) : (numero(carrera?.kmSemanaActual) ?? 0),
    largaDeHistorial: r30.length > 0,
    kmDeHistorial: r28.length > 0,
  }
}

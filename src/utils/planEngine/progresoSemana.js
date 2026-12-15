import { addDays } from '../weeks'
import { sesionesSemana, esPrincipal } from './textos'

// Avance de una semana del plan: qué sesiones ya están hechas, con los workouts de esa semana (lunes a domingo).
// Función pura.
//  · Gimnasio: se tildan tantas sesiones como workouts de fuerza haya.
//  · Corridas de Running: la más larga de la semana tilda la larga (o la carrera, o el 21K de práctica) si mide al
//    menos el 80 % de lo planificado; las demás tildan las cortas (o caminar y trotar), en orden de fecha.
//  · Carrera intermedia: la tilda una corrida de esa semana con runType 'competencia' o que mida al menos el 80 % de su
//    distancia (se resuelve primero).
//  · Lo que sobra no se tilda dos veces.
export const UMBRAL_LARGA = 0.8

const esFuerza = (w) => w?.type === 'fuerza'
const esRunning = (w) => w?.type === 'cardio' && typeof w.activity === 'string' && w.activity.trim().toLowerCase() === 'running'

export function progresoSemana(semana, workouts, respuestas) {
  const sesiones = sesionesSemana(semana, respuestas)
  const hecha = sesiones.map(() => false)
  if (semana?.lunes) {
    const fin = addDays(semana.lunes, 6)
    const enSemana = (workouts ?? []).filter(w => typeof w?.date === 'string' && w.date >= semana.lunes && w.date <= fin)

    let fuerza = enSemana.filter(esFuerza).length
    sesiones.forEach((s, k) => { if (s.tipo === 'gimnasio' && fuerza > 0) { hecha[k] = true; fuerza-- } })

    let runs = enSemana.filter(esRunning)
      .map((w, i) => ({ km: Number(w.distancia) || 0, date: w.date, i, competencia: w.runType === 'competencia' }))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.i - b.i))
    sesiones.forEach((s, k) => {
      if (s.tipo !== 'carrera_intermedia' || !runs.length) return
      const r = runs.find(x => x.competencia) ?? runs.find(x => x.km > 0 && x.km >= UMBRAL_LARGA * s.km - 1e-9)
      if (r) { hecha[k] = true; runs = runs.filter(x => x !== r) }
    })
    const principal = sesiones.findIndex(s => esPrincipal(s.tipo))
    if (principal >= 0 && runs.length) {
      const mayor = runs.reduce((a, b) => (b.km > a.km ? b : a))
      if (mayor.km > 0 && mayor.km >= UMBRAL_LARGA * sesiones[principal].km - 1e-9) {
        hecha[principal] = true
        runs = runs.filter(r => r !== mayor)
      }
    }
    sesiones.forEach((s, k) => {
      if ((s.tipo === 'corta' || s.tipo === 'caminar_trotar') && runs.length) { hecha[k] = true; runs.shift() }
    })
  }
  const lista = sesiones.map((s, k) => ({ ...s, hecha: hecha[k] }))
  return { sesiones: lista, hechas: hecha.filter(Boolean).length, total: lista.length }
}

// Primera sesión pendiente (en el orden de la lista), o null si la semana está completa.
export const proximaSesion = (progreso) => progreso?.sesiones.find(s => !s.hecha) ?? null

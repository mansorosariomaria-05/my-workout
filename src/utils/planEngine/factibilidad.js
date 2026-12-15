import { addDays, daysBetween, mondayOf } from '../weeks'
import {
  DISTANCIAS, LARGA_OBJETIVO_KM, TAPER_SEMANAS, PROGRESION_MAX, DESCARGA_CADA, PREVIA_UMBRAL_KM, PREVIA_SEMANAS,
  PREVIA_INICIO_KM,
} from './constantes'

// Semanas mínimas seguras para llegar a la salida larga objetivo de una distancia:
//   semanasProgresion = largaRef ≥ objetivo ? 0 : ceil(ln(objetivo / largaRef) / ln(1,10))
//   semanasDescarga   = floor(semanasProgresion / 3)
//   semanasMinimas    = (8 de fase previa si largaRef < 3 km) + progresión + descargas + taper + 1 (pico)
// Con fase previa, la progresión parte de 4 km. Ejemplo: largaRef 10 km, 42K → 12 + 4 + 3 + 1 = 20.
export function calcularMinimo(largaRef, distancia) {
  const objetivo = LARGA_OBJETIVO_KM[distancia]
  const previa = !(largaRef >= PREVIA_UMBRAL_KM)
  const inicio = previa ? PREVIA_INICIO_KM : largaRef
  const semanasProgresion = inicio >= objetivo ? 0 : Math.ceil(Math.log(objetivo / inicio) / Math.log(PROGRESION_MAX) - 1e-9)
  const semanasDescarga = Math.floor(semanasProgresion / (DESCARGA_CADA - 1))
  const semanasTaper = TAPER_SEMANAS[distancia]
  const semanasPrevia = previa ? PREVIA_SEMANAS : 0
  return {
    objetivo, previa, inicio: Math.min(inicio, objetivo), semanasPrevia, semanasProgresion, semanasDescarga, semanasTaper,
    semanasMinimas: semanasPrevia + semanasProgresion + semanasDescarga + semanasTaper + 1,
  }
}

// Semanas desde el lunes de la semana actual hasta la semana de la carrera, ambas inclusive.
export const semanasDisponibles = (today, fechaCarrera) =>
  Math.floor(daysBetween(mondayOf(today), mondayOf(fechaCarrera)) / 7) + 1

// Fecha más cercana que cumple el mínimo: la semana número `semanasMinimas`, el mismo día de la semana que la
// fecha elegida (si la carrera era un domingo, la sugerida también).
export function fechaSugerida(today, fechaCarrera, semanasMinimas) {
  const lunes = addDays(mondayOf(today), 7 * (semanasMinimas - 1))
  return addDays(lunes, daysBetween(mondayOf(fechaCarrera), fechaCarrera))
}

// La distancia más larga (más corta que la elegida) cuyo mínimo entra en el plazo; null si ninguna.
export function distanciaIntermedia(largaRef, distancia, disponibles) {
  for (let i = DISTANCIAS.indexOf(distancia) - 1; i >= 0; i--) {
    if (calcularMinimo(largaRef, DISTANCIAS[i]).semanasMinimas <= disponibles) return DISTANCIAS[i]
  }
  return null
}

// Resumen de factibilidad: mínimo, disponibles y, si no alcanza, las opciones (fecha sugerida y distancia intermedia).
export function evaluarFactibilidad({ largaRef, distancia, fechaCarrera, today }) {
  const minimo = calcularMinimo(largaRef, distancia)
  const disponibles = semanasDisponibles(today, fechaCarrera)
  const insuficiente = disponibles < minimo.semanasMinimas
  return {
    minimo,
    disponibles,
    insuficiente,
    opciones: insuficiente ? {
      fechaSugerida: fechaSugerida(today, fechaCarrera, minimo.semanasMinimas),
      distanciaIntermedia: distanciaIntermedia(largaRef, distancia, disponibles),
    } : null,
  }
}

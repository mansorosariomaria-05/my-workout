import { addDays, mondayOf } from '../weeks'
import {
  LARGA_OBJETIVO_KM, DISTANCIA_KM, TAPER_FACTORES, PROGRESION_MAX, VENTANA_DIAS, VENTANA_SEMANAS, LIVIANA_CADA,
  LIVIANA_FACTOR, PICO_SEMANAS_ANTES, CONSOLIDACION_FACTOR, CORTA_FRACCION, CORTA_MIN_KM, CORTA_MAX_KM,
  PREVIA_SEMANAS, PREVIA_PROGRAMA, HITO_21K_KM, REPARTO_SEMANA, GIMNASIO_ULTIMAS_SEMANAS, GIMNASIO_ULTIMAS_MAX,
  GIMNASIO_TAPER, MOTOR_VERSION,
} from './constantes'
import { referencias, corridasReales, round1, floor1 } from './historial'
import { evaluarFactibilidad } from './factibilidad'
import { calcularRitmoBase, rangoRitmo } from './ritmos'

// Motor del plan para el objetivo "carrera" (versión 2: simple). Funciones puras: sin Firestore ni fecha del sistema
// (today llega como parámetro); mismas entradas → mismo plan. Apunta a TERMINAR la carrera: corridas cortas y largas
// con distancia y rango de ritmo, sin trabajo de velocidad; el gimnasio va primero. No asigna días ni elige
// ejercicios. Los objetivos secundarios, la meta de tiempo y las actividades fijas todavía no modifican el plan.

export const round05 = (x) => Math.round(x * 2) / 2
export const floor05 = (x) => Math.floor(x * 2 + 1e-6) / 2

// km de la semana (sin la competencia).
export const kmSemana = (corridas) => round1(corridas.filter(c => c.tipo !== 'competencia').reduce((a, c) => a + c.km, 0))
// km de la larga (o del 21K de práctica) de una semana; 0 si no tiene.
export const largaDe = (semana) => semana?.corridas?.find(c => c.tipo === 'larga' || c.tipo === 'practica_21k')?.km ?? 0

// Reparto de la semana según los días disponibles (menos de 2 cuenta como 2; más de 7, como 7).
export function repartoSemana(diasDisponibles) {
  const d = Math.min(7, Math.max(2, diasDisponibles?.length ?? 0))
  return REPARTO_SEMANA[d]
}

// Gimnasio de la semana: 'pesada' en general; 'ultimas' (8 semanas antes del taper) máximo 2 y 'mantenimiento';
// 'taper' (incluida la semana de la carrera) 1 y 'liviana'.
export function gimnasioSemana(reparto, momento) {
  let sesiones = reparto.gimnasio
  let enfoque = 'pesada'
  if (momento === 'ultimas') { sesiones = Math.min(sesiones, GIMNASIO_ULTIMAS_MAX); enfoque = 'mantenimiento' }
  if (momento === 'taper') { sesiones = GIMNASIO_TAPER; enfoque = 'liviana' }
  return { sesiones, enfoque, combinadas: Math.min(reparto.combinadas, sesiones) }
}

// Corta: 45 % de la larga de la semana, entre 4 y 10 km, redondeada a 0,5 y nunca por encima del tope del 10 %.
export const cortaKm = (larga, tope) => Math.min(Math.min(CORTA_MAX_KM, Math.max(CORTA_MIN_KM, round05(CORTA_FRACCION * larga))), tope)

// Estructura de las semanas disponibles (desde la actual hasta la de la carrera), en orden:
// previa → base → construcción → pico (+ consolidación) → taper → semana de la carrera.
//  - Taper: las últimas TAPER_SEMANAS (la última es la de la carrera). Pico: 1. Previa: 8 si corresponde.
//  - Si sobran semanas, primero se agregan semanas de consolidación entre el pico y el taper hasta que el pico quede
//    3 semanas antes de la carrera; el resto son más semanas de base y construcción (el aumento semanal es más chico).
//  - Con riesgo (plazo insuficiente): sin consolidación; si faltan semanas se recortan previa, base y construcción.
export function estructuraSemanas(minimo, disponibles, conRiesgo) {
  const T = minimo.semanasTaper
  let resto = disponibles
  const taperLen = Math.min(T, resto); resto -= taperLen
  const picoLen = Math.min(1, resto); resto -= picoLen
  const previaLen = minimo.previa ? Math.min(PREVIA_SEMANAS, resto) : 0; resto -= previaLen
  let consolidacion = 0
  if (!conRiesgo && picoLen) {
    const extra = Math.max(0, resto - (minimo.semanasProgresion + minimo.semanasDescarga))
    consolidacion = Math.min(extra, Math.max(0, PICO_SEMANAS_ANTES - T))
  }
  const B = resto - consolidacion
  const M = disponibles - previaLen
  const baseLen = B ? Math.min(B, Math.max(1, Math.round(0.33 * M))) : 0
  const slots = []
  for (let k = 1; k <= previaLen; k++) slots.push({ fase: 'previa', k })
  for (let k = 1; k <= B; k++) slots.push({ fase: k <= baseLen ? 'base' : 'construccion', k })
  if (picoLen) slots.push({ fase: 'pico', pico: true })
  for (let k = 1; k <= consolidacion; k++) slots.push({ fase: 'pico', consolidacion: true })
  for (let k = 1; k < taperLen; k++) slots.push({ fase: 'taper', k })
  if (taperLen) slots.push({ fase: 'carrera', k: taperLen })
  return { slots, taperLen, previaLen, consolidacion }
}

function generarSemanas({ distancia, fechaCarrera, today, largaRef, runs, reparto, minimo, disponibles, conRiesgo, nInicial, hitoPrevio, ritmoBase }) {
  const O = LARGA_OBJETIVO_KM[distancia]
  const lunesActual = mondayOf(today)
  const { slots, taperLen } = estructuraSemanas(minimo, disponibles, conRiesgo)
  const factores = TAPER_FACTORES[minimo.semanasTaper].slice(minimo.semanasTaper - taperLen)
  const inicioTaper = slots.length - taperLen
  const iPico = slots.findIndex(s => s.pico)
  const nuevas = []
  let hito = hitoPrevio
  let nivel = Math.min(minimo.inicio, O) // larga de la última semana normal
  let picoKm = null
  let desdeLiviana = 0 // semanas normales seguidas desde la última liviana

  const ventanaMax = (i, lunes) => {
    const desde = addDays(lunes, -VENTANA_DIAS)
    let m = 0
    for (const r of runs) if (r.date >= desde) m = Math.max(m, r.km)
    if (today >= desde) m = Math.max(m, largaRef)
    for (let j = Math.max(0, i - VENTANA_SEMANAS); j < i; j++) {
      for (const c of nuevas[j].corridas) if (c.tipo !== 'competencia') m = Math.max(m, c.km)
    }
    return m
  }
  // Semanas normales (sin livianas) que quedan desde i hasta el pico, inclusive, con la cadencia actual.
  const restantes = (i) => {
    let n = 0
    let d = desdeLiviana
    for (let j = i; j <= iPico; j++) {
      if (!slots[j].pico && d === LIVIANA_CADA - 1) { d = 0; continue }
      n++; d++
    }
    return Math.max(1, n)
  }
  const corrida = (tipo, km, extra = {}) => ({ tipo, km, ...rangoRitmo(ritmoBase, tipo), ...extra })

  slots.forEach((slot, i) => {
    const lunes = addDays(lunesActual, 7 * i)
    // Tope del 10 % con un decimal (redondeado hacia abajo): con salidas chicas, redondearlo a 0,5 km lo dejaría
    // clavado (10 % de 4 km es 0,4 km). Los km van a 0,5 salvo cuando manda el tope.
    const tope = floor1(PROGRESION_MAX * ventanaMax(i, lunes))
    const momento = i >= inicioTaper ? 'taper' : i >= inicioTaper - GIMNASIO_ULTIMAS_SEMANAS ? 'ultimas' : 'normal'
    let tipo = 'normal'
    let etiqueta = null
    let larga = 0
    let corridas

    if (slot.fase === 'previa') {
      const p = PREVIA_PROGRAMA[slot.k - 1]
      tipo = 'previa'
      etiqueta = 'previa'
      corridas = Array.from({ length: reparto.cortas + 1 }, () => corrida('caminar_trotar', p.km, { minutos: p.minutos, nota: p.nota }))
    } else if (slot.fase === 'taper' || slot.fase === 'carrera') {
      const f = factores[slot.k - 1]
      const ref = picoKm ?? Math.min(O, tope)
      larga = round05(f * ref)
      const cortas = Array.from({ length: reparto.cortas }, () => corrida('corta', cortaKm(larga, tope)))
      if (slot.fase === 'carrera') {
        tipo = 'carrera'
        etiqueta = 'carrera'
        corridas = [...cortas, { tipo: 'competencia', km: DISTANCIA_KM[distancia], ritmoMin: null, ritmoMax: null, fecha: fechaCarrera, nota: `Carrera de ${distancia}` }]
      } else {
        tipo = 'taper'
        etiqueta = 'bajamos'
        corridas = [...cortas, corrida('larga', Math.min(larga, tope))]
      }
    } else if (slot.consolidacion) {
      larga = Math.min(round05(CONSOLIDACION_FACTOR * picoKm), tope)
      corridas = [...Array.from({ length: reparto.cortas }, () => corrida('corta', cortaKm(larga, tope))), corrida('larga', larga)]
    } else {
      // Base, construcción y pico: progresión pareja hacia el pico, con el tope del 10 % mandando.
      const cadencia = !slot.pico && desdeLiviana === LIVIANA_CADA - 1
      const candidata = Math.min(O, round05(nivel + (O - nivel) / restantes(i)), tope)
      // Hito 21K de práctica (42K): la semana anterior tiene que ser liviana; si no lo es, esta pasa a liviana.
      const antesDelHito = !cadencia && !slot.pico && !hito && distancia === '42K' && candidata >= HITO_21K_KM && nuevas[i - 1]?.tipo !== 'liviana'
      if (cadencia || antesDelHito) {
        const prev = largaDe(nuevas[i - 1]) || nivel
        larga = round05(LIVIANA_FACTOR * prev)
        tipo = 'liviana'
        etiqueta = 'liviana'
        desdeLiviana = 0
        corridas = [...Array.from({ length: reparto.cortas }, () => corrida('corta', cortaKm(larga, tope))), corrida('larga', larga)]
      } else {
        larga = candidata
        nivel = larga
        desdeLiviana++
        const esHito = !hito && distancia === '42K' && larga >= HITO_21K_KM
        if (esHito) { hito = true; etiqueta = 'practica_21k' }
        if (slot.pico) picoKm = larga
        corridas = [...Array.from({ length: reparto.cortas }, () => corrida('corta', cortaKm(larga, tope))), corrida(esHito ? 'practica_21k' : 'larga', larga)]
      }
    }

    nuevas.push({
      n: nInicial + i,
      lunes,
      fase: slot.fase,
      tipo,
      etiqueta,
      kmObjetivo: kmSemana(corridas),
      corridas,
      gimnasio: gimnasioSemana(reparto, momento),
    })
  })
  return nuevas
}

// Plan de carrera completo. previo: el plan guardado (sus semanas con lunes anterior al de la semana actual se
// conservan tal cual). Devuelve { estado: 'generado' | 'plazo_insuficiente', factibilidad, semanas }.
export function planCarrera({ respuestas, workouts, today, previo = null }) {
  const c = respuestas?.carrera ?? {}
  const distancia = c.distancia
  const fechaCarrera = respuestas.fechaObjetivo
  const refs = referencias(workouts, today, c)
  const ev = evaluarFactibilidad({ largaRef: refs.largaRef, distancia, fechaCarrera, today })
  const lunesActual = mondayOf(today)
  const pasadas = (previo?.semanas ?? []).filter(s => typeof s?.lunes === 'string' && s.lunes < lunesActual)
  const reparto = repartoSemana(respuestas.diasDisponibles)
  const ritmo = calcularRitmoBase(workouts, today, c)
  const base = {
    distancia,
    fechaCarrera,
    semanasMinimas: ev.minimo.semanasMinimas,
    semanasDisponibles: ev.disponibles,
    largaRef: refs.largaRef,
    kmSemanaRef: refs.kmSemanaRef,
    objetivoLargaKm: ev.minimo.objetivo,
    fasePrevia: ev.minimo.previa,
    ritmoBase: ritmo.segundos,
    ritmoFuente: ritmo.fuente,
    opciones: ev.opciones,
  }
  if (ev.insuficiente && (respuestas.aceptaRiesgo !== true || ev.disponibles < 1)) {
    return { estado: 'plazo_insuficiente', motorVersion: MOTOR_VERSION, factibilidad: { ...base, riesgo: false, faltaPicoKm: null, picoKm: null }, semanas: pasadas }
  }
  const nuevas = generarSemanas({
    distancia, fechaCarrera, today, largaRef: refs.largaRef, runs: corridasReales(workouts, today), reparto,
    minimo: ev.minimo, disponibles: ev.disponibles, conRiesgo: ev.insuficiente, nInicial: pasadas.length + 1,
    // Sin hito si la larga ya pasó los 21 km antes (historial o semanas pasadas del plan): nunca "llega" a 21 en el plan.
    hitoPrevio: refs.largaRef >= HITO_21K_KM || pasadas.some(s => s.etiqueta === 'practica_21k' || s.hito || largaDe(s) >= HITO_21K_KM),
    ritmoBase: ritmo.segundos,
  })
  const picoKm = Math.max(0, ...nuevas.map(largaDe))
  return {
    estado: 'generado',
    motorVersion: MOTOR_VERSION,
    factibilidad: { ...base, riesgo: ev.insuficiente, faltaPicoKm: round1(Math.max(0, ev.minimo.objetivo - picoKm)), picoKm },
    semanas: [...pasadas, ...nuevas],
  }
}

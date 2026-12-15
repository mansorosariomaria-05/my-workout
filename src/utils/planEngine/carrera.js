import { addDays, mondayOf } from '../weeks'
import {
  LARGA_OBJETIVO_KM, DISTANCIA_KM, TAPER_FACTORES, PROGRESION_MAX, VENTANA_DIAS, VENTANA_SEMANAS, DESCARGA_CADA,
  DESCARGA_FACTOR, PREVIA_SEMANAS, PREVIA_PROGRAMA, CORRIDAS_SEMANA, CORRIDAS_SEMANA_MAX, CUATRO_MIN_KM_SEMANA,
  CUATRO_MIN_DIAS, CALIDAD_MAX, CALIDAD_BASE, CALIDAD_MAX_FRACCION, CALIDAD_MIN_KM, ROTACION_CALIDAD,
  SUAVE_MAX_FRACCION_LARGA, SUAVE_FRACCION_LARGA, CALIDAD_FRACCION_LARGA, RITMO_LARGA_PICO, RITMO_TAPER_FRACCION,
  FASE_BASE_FRACCION, FASE_PICO_FRACCION, PICO_MAX_SEMANAS, PICO_SEMANAS_ANTES, HITO_21K_KM, FUERZA_POR_FASE,
  TIPOS_CALIDAD, RITMO_MIN_KM,
} from './constantes'
import { referencias, corridasReales, floor1, round1 } from './historial'
import { evaluarFactibilidad } from './factibilidad'

// Motor del plan para el objetivo "carrera". Funciones puras: sin Firestore ni fecha del sistema (today llega como
// parámetro); mismas entradas → mismo plan. No asigna días ni elige ejercicios. Los objetivos secundarios todavía
// no modifican el plan. Reglas y fuentes: constantes.js y LOGICA_TECNICA.md.

const esFondo = (distancia) => distancia === '21K' || distancia === '42K'
const kmTexto = (km) => String(km).replace('.', ',')

const NOTA_CALIDAD = {
  tempo: 'Entrada en calor, un bloque continuo a ritmo exigente pero sostenible y vuelta a la calma',
  intervalos: 'Entrada en calor, repeticiones rápidas con pausa trotando y vuelta a la calma',
  ritmo_carrera: 'Unos km al ritmo que pensás correr la carrera',
}

const zonaDe = (tipo, distancia) =>
  tipo === 'tempo' ? 2 : tipo === 'intervalos' ? 3 : tipo === 'ritmo_carrera' ? (esFondo(distancia) ? 2 : 3) : tipo === 'competencia' ? 3 : 1

const suave = (km) => ({ tipo: 'suave', km, zona: 1 })
const calidad = (tipo, km, distancia) => ({ tipo, km, zona: zonaDe(tipo, distancia), nota: NOTA_CALIDAD[tipo] })

// km de entrenamiento de una semana (sin la competencia).
export const kmSemana = (corridas) => round1(corridas.filter(c => c.tipo !== 'competencia').reduce((a, c) => a + c.km, 0))
export const largaDe = (semana) => semana?.corridas?.find(c => c.tipo === 'larga')?.km ?? 0

// 3 corridas por semana; 4 solo si ya corrió 21K, hace ≥ 40 km/semana y tiene ≥ 5 días disponibles.
export function corridasPorSemana(carrera, kmSemanaRef, diasDisponibles) {
  return carrera?.yaCorrio21k === true && kmSemanaRef >= CUATRO_MIN_KM_SEMANA && (diasDisponibles?.length ?? 0) >= CUATRO_MIN_DIAS
    ? CORRIDAS_SEMANA_MAX : CORRIDAS_SEMANA
}

// Semana normal: la larga L, nCalidad sesiones de calidad y el resto suaves (50 % de la larga). La calidad
// (incluido el bloque a ritmo de carrera de la larga) entra con margen en el 20 % del total; si queda por debajo
// de 1,5 km se reemplaza por una suave.
function componer({ L, n, nCalidad, kmRitmo = 0, distancia, siguienteCalidad }) {
  const Lf = floor1(L)
  const suaveKm = floor1(Lf * SUAVE_FRACCION_LARGA)
  const nSuaves = n - 1 - nCalidad
  const X = floor1(kmRitmo)
  const presupuesto = (CALIDAD_MAX_FRACCION * (Lf + nSuaves * suaveKm) - X) / (1 - CALIDAD_MAX_FRACCION)
  const q = nCalidad ? floor1(Math.min(CALIDAD_FRACCION_LARGA * Lf, (0.9 * presupuesto) / nCalidad)) : 0
  const corridas = []
  for (let i = 0; i < nCalidad; i++) corridas.push(q >= CALIDAD_MIN_KM ? calidad(siguienteCalidad(), q, distancia) : suave(suaveKm))
  for (let i = 0; i < nSuaves; i++) corridas.push(suave(suaveKm))
  const larga = { tipo: 'larga', km: Lf, zona: 1 }
  if (X > 0) { larga.kmRitmo = X; larga.nota = `Incluye ${kmTexto(X)} km a ritmo de carrera` }
  corridas.push(larga)
  return corridas
}

// Descarga: la semana anterior × 0,75, con una sola sesión de calidad (las demás pasan a suaves).
function descargar(anterior) {
  let calidadUsada = 0
  return anterior.corridas.map(c => {
    const km = floor1(c.km * DESCARGA_FACTOR)
    if (TIPOS_CALIDAD.includes(c.tipo)) return calidadUsada++ < CALIDAD_BASE ? { ...c, km } : suave(km)
    if (c.tipo === 'larga') return { tipo: 'larga', km, zona: 1 }
    return { ...c, km }
  })
}

// Taper: volumen = factor × la semana previa al taper, misma frecuencia, un poco de ritmo de carrera.
function semanaTaper(ref, f, n, distancia) {
  const Kt = f * kmSemana(ref.corridas)
  const Lt = floor1(f * largaDe(ref))
  const r = floor1(RITMO_TAPER_FRACCION * Kt)
  const s = Math.min(floor1((Kt - Lt - r) / (n - 2)), floor1(SUAVE_MAX_FRACCION_LARGA * Lt))
  return [calidad('ritmo_carrera', r, distancia), ...Array.from({ length: n - 2 }, () => suave(s)), { tipo: 'larga', km: Lt, zona: 1 }]
}

// Semana de la carrera: la competencia reemplaza a la larga. Entrenamiento = factor × (semana previa sin su larga),
// en n − 1 salidas (un poco de ritmo de carrera y regenerativos), más la competencia en la fecha de la carrera.
function semanaDeCarrera(ref, f, n, distancia, fechaCarrera) {
  const train = f * (kmSemana(ref.corridas) - largaDe(ref))
  const r = floor1(RITMO_TAPER_FRACCION * train)
  const competencia = { tipo: 'competencia', km: DISTANCIA_KM[distancia], zona: 3, fecha: fechaCarrera, nota: `Carrera de ${distancia}` }
  if (r < RITMO_MIN_KM) {
    // Muy poco volumen (5K/10K): el ritmo de carrera va como aceleraciones dentro de un regenerativo.
    const g = floor1(train / (n - 1))
    return [
      { tipo: 'regenerativo', km: g, zona: 1, nota: 'Con 4 a 6 aceleraciones cortas a ritmo de carrera' },
      ...Array.from({ length: n - 2 }, () => ({ tipo: 'regenerativo', km: g, zona: 1 })),
      competencia,
    ]
  }
  const g = floor1((train - r) / (n - 2))
  return [
    calidad('ritmo_carrera', r, distancia),
    ...Array.from({ length: n - 2 }, () => ({ tipo: 'regenerativo', km: g, zona: 1 })),
    competencia,
  ]
}

// Reparto de las semanas disponibles (desde la actual hasta la de la carrera) en fases.
//  - Taper (la última es la semana de la carrera) y 1 de pico; la fase previa si corresponde.
//  - El resto es base + construcción: cada 4ª semana, descarga; P semanas de progresión.
//  - Con semanas de sobra: primero se alarga el pico hasta que la salida más larga quede 3 semanas antes de la
//    carrera (~15 % del plan, máximo 4) y el resto alarga la base manteniendo la larga (sin progresar).
//  - Con plazo insuficiente (riesgo): no hay semanas de mantener; todas las semanas de base y construcción progresan.
export function repartirSemanas(minimo, disponibles, conRiesgo) {
  const T = minimo.semanasTaper
  let resto = disponibles
  const taperLen = Math.min(T, resto); resto -= taperLen
  let picoLen = Math.min(1, resto); resto -= picoLen
  const previaLen = minimo.previa ? Math.min(PREVIA_SEMANAS, resto) : 0; resto -= previaLen
  const M = disponibles - previaLen
  let B = resto
  let holds = 0
  if (!conRiesgo) {
    const extra = resto - (minimo.semanasProgresion + minimo.semanasDescarga)
    const picoDeseado = Math.min(PICO_MAX_SEMANAS, Math.max(PICO_SEMANAS_ANTES + 1 - T, Math.round(FASE_PICO_FRACCION * M)))
    const sumaPico = Math.max(0, Math.min(extra, picoDeseado - 1))
    picoLen += sumaPico
    B = resto - sumaPico
    holds = Math.max(0, B - Math.floor(B / DESCARGA_CADA) - minimo.semanasProgresion)
  }
  const slots = []
  for (let k = 1; k <= previaLen; k++) slots.push({ fase: 'previa', tipo: 'previa', k })
  let h = 0
  let ultimaHold = 0
  const build = []
  for (let k = 1; k <= B; k++) {
    if (k % DESCARGA_CADA === 0) build.push({ tipo: 'descarga', modo: 'descarga', k })
    else if (h < holds) { h++; ultimaHold = k; build.push({ tipo: 'normal', modo: 'mantener', k }) }
    else build.push({ tipo: 'normal', modo: 'progresar', k })
  }
  const baseLen = B ? Math.min(B, Math.max(1, ultimaHold, Math.round(FASE_BASE_FRACCION * M))) : 0
  build.forEach(s => slots.push({ ...s, fase: s.k <= baseLen ? 'base' : 'construccion' }))
  for (let k = 1; k <= picoLen; k++) slots.push({ fase: 'pico', tipo: 'normal', modo: 'pico', k })
  for (let k = 1; k < taperLen; k++) slots.push({ fase: 'taper', tipo: 'taper', k })
  if (taperLen) slots.push({ fase: 'carrera', tipo: 'carrera', k: taperLen })
  return { slots, taperLen, picoLen, previaLen, holds, B }
}

// Semanas nuevas desde la actual. La regla del 10 %: ninguna salida (salvo la fase previa, que se mide en minutos, y
// la competencia) supera 1,10 × la más larga de la ventana: historial real con fecha ≥ lunes − 30 días (y la larga de
// referencia declarada, que cuenta como corrida de hoy) + las 4 semanas planificadas anteriores.
function generarSemanas({ distancia, fechaCarrera, today, largaRef, runs, n, yaCorrio21k, minimo, disponibles, conRiesgo, nInicial, hitoPrevio }) {
  const O = LARGA_OBJETIVO_KM[distancia]
  const lunesActual = mondayOf(today)
  const { slots, taperLen } = repartirSemanas(minimo, disponibles, conRiesgo)
  const factores = TAPER_FACTORES[minimo.semanasTaper].slice(minimo.semanasTaper - taperLen)
  const rot = ROTACION_CALIDAD[esFondo(distancia) ? 'larga' : 'corta']
  let rotIdx = 0
  const siguienteCalidad = () => rot[rotIdx++ % rot.length]
  const S = floor1(minimo.inicio)
  const nuevas = []
  let hito = hitoPrevio
  let ref = null // semana previa al taper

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

  slots.forEach((slot, i) => {
    const lunes = addDays(lunesActual, 7 * i)
    const tope = floor1(PROGRESION_MAX * ventanaMax(i, lunes))
    let corridas
    if (slot.fase === 'previa') {
      const p = PREVIA_PROGRAMA[slot.k - 1]
      corridas = Array.from({ length: CORRIDAS_SEMANA }, () => ({ tipo: 'suave', km: p.km, zona: 1, minutos: p.minutos, nota: p.nota }))
    } else if (slot.modo === 'descarga') {
      corridas = descargar(nuevas[i - 1])
    } else if (slot.modo === 'mantener' || slot.modo === 'progresar') {
      const L = Math.min(slot.modo === 'mantener' ? S : O, tope)
      const nCalidad = slot.fase === 'base' ? CALIDAD_BASE : Math.min(CALIDAD_MAX, n - 2)
      corridas = componer({ L, n, nCalidad, distancia, siguienteCalidad })
    } else if (slot.modo === 'pico') {
      const L = floor1(Math.min(O, tope))
      const kmRitmo = esFondo(distancia) ? RITMO_LARGA_PICO * L : 0
      const nCalidad = kmRitmo > 0 ? 1 : Math.min(CALIDAD_MAX, n - 2)
      corridas = componer({ L, n, nCalidad, kmRitmo, distancia, siguienteCalidad })
    } else {
      // Sin semana previa (plazo muy corto): referencia = una semana de pico posible hoy.
      if (!ref) ref = { corridas: componer({ L: Math.min(O, tope), n, nCalidad: 1, distancia, siguienteCalidad }) }
      const f = factores[slot.k - 1]
      corridas = slot.tipo === 'carrera' ? semanaDeCarrera(ref, f, n, distancia, fechaCarrera) : semanaTaper(ref, f, n, distancia)
    }
    const semana = {
      n: nInicial + i,
      lunes,
      fase: slot.fase,
      tipo: slot.tipo,
      kmObjetivo: kmSemana(corridas),
      corridas,
      fuerza: { ...FUERZA_POR_FASE[slot.fase] },
    }
    if (!hito && distancia === '42K' && yaCorrio21k === false && largaDe(semana) >= HITO_21K_KM) {
      semana.hito = 'Primer 21K'
      hito = true
    }
    nuevas.push(semana)
    if (slot.fase !== 'taper' && slot.fase !== 'carrera') ref = semana.fase === 'previa' ? null : semana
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
  const n = corridasPorSemana(c, refs.kmSemanaRef, respuestas.diasDisponibles)
  const base = {
    distancia,
    fechaCarrera,
    semanasMinimas: ev.minimo.semanasMinimas,
    semanasDisponibles: ev.disponibles,
    largaRef: refs.largaRef,
    kmSemanaRef: refs.kmSemanaRef,
    objetivoLargaKm: ev.minimo.objetivo,
    fasePrevia: ev.minimo.previa,
    corridasPorSemana: n,
    opciones: ev.opciones,
  }
  if (ev.insuficiente && (respuestas.aceptaRiesgo !== true || ev.disponibles < 1)) {
    return { estado: 'plazo_insuficiente', factibilidad: { ...base, riesgo: false, faltaPicoKm: null }, semanas: pasadas }
  }
  const nuevas = generarSemanas({
    distancia, fechaCarrera, today, largaRef: refs.largaRef, runs: corridasReales(workouts, today), n,
    yaCorrio21k: c.yaCorrio21k, minimo: ev.minimo, disponibles: ev.disponibles, conRiesgo: ev.insuficiente,
    nInicial: pasadas.length + 1, hitoPrevio: pasadas.some(s => s.hito === 'Primer 21K'),
  })
  const picoKm = Math.max(0, ...nuevas.map(largaDe))
  return {
    estado: 'generado',
    factibilidad: { ...base, riesgo: ev.insuficiente, faltaPicoKm: round1(Math.max(0, ev.minimo.objetivo - picoKm)), picoKm },
    semanas: [...pasadas, ...nuevas],
  }
}

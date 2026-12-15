import { describe, it, expect } from 'vitest'
import { addDays, mondayOf } from '../weeks'
import { calcularMinimo, semanasDisponibles, fechaSugerida, distanciaIntermedia } from './factibilidad'
import { referencias } from './historial'
import { corridasPorSemana, largaDe, kmSemana } from './carrera'
import { generarPlan, planGeneradoDoc, estadoTarjetaPlan, resumenSemana } from './index'
import { TAPER_FACTORES, TAPER_SEMANAS, LARGA_OBJETIVO_KM, DISTANCIAS, TIPOS_CALIDAD } from './constantes'
import { planDoc, emptyRespuestas } from '../planAnswers'

const TODAY = '2026-12-15' // martes; lunes de la semana: 2026-12-14
const run = (daysAgo, km) => ({ type: 'cardio', activity: 'Running', date: addDays(TODAY, -daysAgo), distancia: km })
const respuestas = ({ distancia = '21K', fecha = addDays(TODAY, 7 * 20), larga = null, kmSemana = null, ya21 = false, dias = 4, acepta = false } = {}) => ({
  ...emptyRespuestas(),
  objetivoPrincipal: 'carrera',
  fechaObjetivo: fecha,
  diasDisponibles: ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'].slice(0, dias),
  aceptaRiesgo: acepta,
  carrera: { distancia, meta: 'terminar', tiempoObjetivo: null, kmSemanaActual: kmSemana, largaActualKm: larga, yaCorrio21k: ya21, tiempoReciente: null, diaLarga: 'dom' },
})
const plan = (opts = {}, workouts = [], today = TODAY, previo = null) => generarPlan({ respuestas: respuestas(opts), workouts, today, previo })
const nuevasDe = (p, today = TODAY) => p.semanas.filter(s => s.lunes >= mondayOf(today))
const esCalidad = (c) => TIPOS_CALIDAD.includes(c.tipo)
const kmCalidad = (s) => s.corridas.reduce((a, c) => a + (esCalidad(c) ? c.km : 0) + (c.kmRitmo ?? 0), 0)

// Historiales de prueba.
const HISTORIALES = {
  sinHistorial0: { workouts: [], larga: 0 },
  sinHistorial2: { workouts: [], larga: 2 },
  declarado8: { workouts: [], larga: 8 },
  corto: { workouts: [run(3, 3), run(10, 4), run(17, 3.5)], larga: null },
  medio: { workouts: [run(1, 6), run(4, 10), run(8, 5), run(12, 9), run(20, 8), run(40, 25)], larga: null },
  largo: { workouts: [run(2, 8), run(6, 16), run(13, 18), run(27, 22)], larga: null },
}

// Regla del 10 %, verificada de forma independiente: cada salida (salvo fase previa y competencia) ≤ 1,10 × la más
// larga de la ventana = carreras reales con fecha ≥ lunes − 30 (y la larga de referencia, como corrida de hoy) +
// las 4 semanas planificadas anteriores.
function verificarDiezPorCiento(p, workouts, today = TODAY) {
  const reales = workouts.filter(w => w.date <= today).map(w => ({ date: w.date, km: Number(w.distancia) }))
  const nuevas = nuevasDe(p, today)
  let revisadas = 0
  nuevas.forEach((s, i) => {
    const desde = addDays(s.lunes, -30)
    let m = Math.max(0, ...reales.filter(r => r.date >= desde).map(r => r.km))
    if (today >= desde) m = Math.max(m, p.factibilidad.largaRef)
    for (let j = Math.max(0, i - 4); j < i; j++) {
      for (const c of nuevas[j].corridas) if (c.tipo !== 'competencia') m = Math.max(m, c.km)
    }
    if (s.fase === 'previa') return
    for (const c of s.corridas) {
      if (c.tipo === 'competencia') continue
      expect(c.km, `semana ${s.n} ${c.tipo}`).toBeLessThanOrEqual(1.10 * m + 1e-9)
      revisadas++
    }
  })
  return revisadas
}

describe('factibilidad', () => {
  it('largaRef 10 km → 42K: 20 semanas mínimas', () => {
    expect(calcularMinimo(10, '42K')).toMatchObject({ semanasProgresion: 12, semanasDescarga: 4, semanasTaper: 3, semanasMinimas: 20, previa: false })
  })
  it('largaRef ≥ objetivo: sin progresión (taper + pico)', () => {
    expect(calcularMinimo(20, '21K')).toMatchObject({ semanasProgresion: 0, semanasDescarga: 0, semanasMinimas: 3 })
    expect(calcularMinimo(7, '5K').semanasMinimas).toBe(2)
  })
  it('largaRef 0 (o < 3 km) → fase previa de 8 semanas y progresión desde 4 km', () => {
    const m = calcularMinimo(0, '10K')
    expect(m.previa).toBe(true)
    expect(m.semanasPrevia).toBe(8)
    expect(m.semanasProgresion).toBe(Math.ceil(Math.log(11 / 4) / Math.log(1.1)))
    expect(m.semanasMinimas).toBe(8 + 11 + 3 + 1 + 1)
    expect(calcularMinimo(2.9, '5K').previa).toBe(true)
    expect(calcularMinimo(3, '5K').previa).toBe(false)
  })
  it('semanas disponibles: desde el lunes actual hasta la semana de la carrera, inclusive', () => {
    expect(semanasDisponibles(TODAY, '2026-12-20')).toBe(1)
    expect(semanasDisponibles(TODAY, '2026-12-21')).toBe(2)
    expect(semanasDisponibles(TODAY, '2027-05-02')).toBe(20)
  })
  it('fecha sugerida: la semana del mínimo, el mismo día de la semana', () => {
    expect(fechaSugerida(TODAY, '2027-03-07', 20)).toBe('2027-05-02') // domingo → domingo
    expect(semanasDisponibles(TODAY, fechaSugerida(TODAY, '2027-03-07', 20))).toBe(20)
  })
  it('distancia intermedia: la más larga que entra en el plazo', () => {
    expect(distanciaIntermedia(10, '42K', 12)).toBe('21K')
    expect(distanciaIntermedia(10, '42K', 3)).toBe('10K')
    expect(distanciaIntermedia(0, '10K', 5)).toBe(null)
  })
})

describe('referencias desde el historial', () => {
  it('larga = la más larga de 30 días; km/semana = últimas 4 semanas ÷ 4', () => {
    const w = [run(0, 5), run(10, 12), run(27, 7), run(29, 9), run(31, 30), { ...run(2, 50), activity: 'Bici' }]
    expect(referencias(w, TODAY)).toMatchObject({ largaRef: 12, kmSemanaRef: 6 })
  })
  it('sin historial usa las respuestas', () => {
    expect(referencias([], TODAY, { largaActualKm: 14, kmSemanaActual: 30 })).toMatchObject({ largaRef: 14, kmSemanaRef: 30 })
    expect(referencias([], TODAY, {})).toMatchObject({ largaRef: 0, kmSemanaRef: 0 })
  })
  it('4 corridas solo con 21K hecho, ≥ 40 km/semana y ≥ 5 días', () => {
    expect(corridasPorSemana({ yaCorrio21k: true }, 40, ['a', 'b', 'c', 'd', 'e'])).toBe(4)
    expect(corridasPorSemana({ yaCorrio21k: false }, 60, ['a', 'b', 'c', 'd', 'e'])).toBe(3)
    expect(corridasPorSemana({ yaCorrio21k: true }, 39, ['a', 'b', 'c', 'd', 'e'])).toBe(3)
    expect(corridasPorSemana({ yaCorrio21k: true }, 50, ['a', 'b', 'c', 'd'])).toBe(3)
  })
})

// Matriz de planes: historiales × distancias × plazos, con "seguir igual" aceptado (cubre planes con y sin riesgo).
const MATRIZ = []
for (const [nombre, h] of Object.entries(HISTORIALES)) {
  for (const distancia of DISTANCIAS) {
    for (const semanas of [3, 8, 14, 20, 30, 45]) {
      MATRIZ.push({ nombre, h, distancia, semanas, p: plan({ distancia, fecha: addDays(TODAY, 7 * (semanas - 1) + 5), larga: h.larga, kmSemana: 20, acepta: true }, h.workouts) })
    }
  }
}

describe('reglas del plan generado', () => {
  it('ninguna salida supera 1,10 × la más larga de los 30 días anteriores (incluido seguir igual)', () => {
    let total = 0
    for (const { p, h } of MATRIZ) {
      expect(p.estado).toBe('generado')
      total += verificarDiezPorCiento(p, h.workouts)
    }
    expect(total).toBeGreaterThan(1000)
    expect(MATRIZ.some(({ p }) => p.factibilidad.riesgo)).toBe(true)
    expect(MATRIZ.some(({ p }) => !p.factibilidad.riesgo)).toBe(true)
  })

  it('sin riesgo, la larga llega al objetivo; con riesgo informa cuánto falta', () => {
    for (const { p, distancia } of MATRIZ) {
      const pico = Math.max(...p.semanas.map(largaDe))
      if (!p.factibilidad.riesgo) expect(pico).toBe(LARGA_OBJETIVO_KM[distancia])
      expect(p.factibilidad.faltaPicoKm).toBeCloseTo(Math.max(0, LARGA_OBJETIVO_KM[distancia] - pico), 5)
    }
  })

  it('descarga cada 4ª semana de base y construcción: larga y km × 0,75', () => {
    let vistas = 0
    for (const { p } of MATRIZ) {
      const build = p.semanas.filter(s => s.fase === 'base' || s.fase === 'construccion')
      build.forEach((s, i) => {
        expect(s.tipo === 'descarga').toBe((i + 1) % 4 === 0)
        if (s.tipo !== 'descarga') return
        const prev = build[i - 1]
        expect(largaDe(s)).toBeCloseTo(Math.floor(largaDe(prev) * 0.75 * 10 + 1e-6) / 10, 5)
        expect(Math.abs(s.kmObjetivo - 0.75 * prev.kmObjetivo)).toBeLessThanOrEqual(0.1 * s.corridas.length + 1e-9)
        vistas++
      })
    }
    expect(vistas).toBeGreaterThan(50)
  })

  it('taper: factores sobre la semana previa, misma frecuencia y algo de ritmo de carrera', () => {
    for (const { p, distancia } of MATRIZ.filter(m => !m.p.factibilidad.riesgo)) {
      const T = TAPER_SEMANAS[distancia]
      const taper = p.semanas.slice(-T)
      const ref = p.semanas[p.semanas.length - T - 1]
      expect(ref.fase).toBe('pico')
      taper.forEach((s, j) => {
        const f = TAPER_FACTORES[T][j]
        expect(s.corridas.length).toBe(ref.corridas.length)
        if (s.tipo === 'carrera') {
          expect(Math.abs(s.kmObjetivo - f * (ref.kmObjetivo - largaDe(ref)))).toBeLessThanOrEqual(0.1 * s.corridas.length + 1e-9)
        } else {
          expect(s.tipo).toBe('taper')
          expect(Math.abs(s.kmObjetivo - f * ref.kmObjetivo)).toBeLessThanOrEqual(0.1 * s.corridas.length + 1e-9)
          expect(s.corridas.some(c => c.tipo === 'ritmo_carrera')).toBe(true)
        }
      })
    }
  })

  it('calidad: máximo 2 (1 en base y descarga) y ≤ 20 % de los km; suaves ≤ 60 % de la larga', () => {
    for (const { p } of MATRIZ) {
      for (const s of nuevasDe(p)) {
        const n = s.corridas.filter(esCalidad).length
        expect(n).toBeLessThanOrEqual(2)
        if (s.fase === 'base' || s.tipo === 'descarga') expect(n).toBeLessThanOrEqual(1)
        if (s.fase !== 'previa') expect(kmCalidad(s)).toBeLessThanOrEqual(0.2 * s.kmObjetivo + 1e-9)
        const larga = largaDe(s)
        if (larga > 0) for (const c of s.corridas.filter(c => c.tipo === 'suave')) expect(c.km).toBeLessThanOrEqual(0.6 * larga + 1e-9)
      }
    }
  })

  it('21K/42K más tempo que intervalos; 5K/10K más intervalos; en pico la larga lleva ritmo de carrera (21K/42K)', () => {
    const cuenta = (p, t) => p.semanas.flatMap(s => s.corridas).filter(c => c.tipo === t).length
    const p42 = plan({ distancia: '42K', larga: 10 })
    const p10 = plan({ distancia: '10K', larga: 5 })
    expect(cuenta(p42, 'tempo')).toBeGreaterThan(cuenta(p42, 'intervalos'))
    expect(cuenta(p10, 'intervalos')).toBeGreaterThan(cuenta(p10, 'tempo'))
    for (const s of p42.semanas.filter(s => s.fase === 'pico')) expect(s.corridas.find(c => c.tipo === 'larga').kmRitmo).toBeGreaterThan(0)
    for (const s of p10.semanas.filter(s => s.fase === 'pico')) expect(s.corridas.find(c => c.tipo === 'larga').kmRitmo).toBeUndefined()
  })

  it('estructura: fases en orden, pico 3 semanas antes cuando hay lugar y fuerza por fase', () => {
    const orden = ['previa', 'base', 'construccion', 'pico', 'taper', 'carrera']
    for (const { p } of MATRIZ) {
      const fases = p.semanas.map(s => orden.indexOf(s.fase))
      expect(fases).toEqual([...fases].sort((a, b) => a - b))
      for (const s of p.semanas) {
        const esperado = { previa: [2, 'pesada'], base: [2, 'pesada'], construccion: [2, 'pesada'], pico: [1, 'mantenimiento'], taper: [1, 'liviana'], carrera: [1, 'liviana'] }[s.fase]
        expect([s.fuerza.sesiones, s.fuerza.enfoque]).toEqual(esperado)
      }
    }
    const p = plan({ distancia: '21K', larga: 14, fecha: addDays(TODAY, 7 * 19 + 5) })
    const R = p.semanas.length - 1
    expect(p.semanas[R - 3].fase).toBe('pico')
    expect(largaDe(p.semanas[R - 3])).toBe(18)
  })

  it('con semanas de sobra la base mantiene la larga sin progresar', () => {
    const p = plan({ distancia: '10K', larga: 8, fecha: addDays(TODAY, 7 * 29 + 5) })
    expect(largaDe(p.semanas[0])).toBe(8)
    expect(largaDe(p.semanas[1])).toBe(8)
    expect(p.semanas.filter(s => s.fase === 'base').length).toBeGreaterThan(p.semanas.length * 0.3)
  })

  it('fase previa: caminata y trote, después la progresión desde 4 km', () => {
    const p = plan({ distancia: '10K', larga: 0, fecha: addDays(TODAY, 7 * 30 + 5) })
    const previa = p.semanas.filter(s => s.fase === 'previa')
    expect(previa).toHaveLength(8)
    expect(previa.every(s => s.tipo === 'previa' && s.corridas.length === 3 && s.corridas[0].minutos > 0)).toBe(true)
    expect(previa[7].corridas[0].nota).toBe('30 min de trote seguidos')
    expect(largaDe(p.semanas[8])).toBe(4)
  })

  it('semana de la carrera: competencia en la fecha de la carrera', () => {
    for (const { p, distancia } of MATRIZ) {
      const ultima = p.semanas[p.semanas.length - 1]
      expect(ultima.tipo).toBe('carrera')
      const comp = ultima.corridas.filter(c => c.tipo === 'competencia')
      expect(comp).toHaveLength(1)
      expect(comp[0].fecha).toBe(p.factibilidad.fechaCarrera)
      expect(mondayOf(comp[0].fecha)).toBe(ultima.lunes)
      expect(comp[0].km).toBe({ '5K': 5, '10K': 10, '21K': 21.1, '42K': 42.2 }[distancia])
    }
  })

  it('hito "Primer 21K": 42K sin haber corrido 21K, la primera semana con larga ≥ 21', () => {
    const p = plan({ distancia: '42K', larga: 10, fecha: addDays(TODAY, 7 * 21 + 5) })
    const conHito = p.semanas.filter(s => s.hito)
    expect(conHito).toHaveLength(1)
    expect(conHito[0].hito).toBe('Primer 21K')
    const i = p.semanas.indexOf(conHito[0])
    expect(largaDe(conHito[0])).toBeGreaterThanOrEqual(21)
    expect(p.semanas.slice(0, i).every(s => largaDe(s) < 21)).toBe(true)
    expect(plan({ distancia: '42K', larga: 10, ya21: true, fecha: addDays(TODAY, 7 * 21 + 5) }).semanas.some(s => s.hito)).toBe(false)
    expect(plan({ distancia: '21K', larga: 10 }).semanas.some(s => s.hito)).toBe(false)
  })

  it('es determinístico', () => {
    const a = plan({ distancia: '42K', larga: 12 }, HISTORIALES.medio.workouts)
    const b = plan({ distancia: '42K', larga: 12 }, HISTORIALES.medio.workouts)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  it('no deja valores undefined (Firestore los rechaza)', () => {
    for (const { p } of MATRIZ) expect(JSON.stringify(p)).toBe(JSON.stringify(p, (k, v) => (v === undefined ? null : v)))
  })
})

describe('plazo insuficiente', () => {
  const opts = { distancia: '42K', larga: 10, fecha: addDays(TODAY, 7 * 11 + 5) } // domingo de la semana 12; mínimo 20
  it('sin aceptar el riesgo: estado plazo_insuficiente, sin semanas nuevas, con las opciones', () => {
    const p = plan(opts)
    expect(p.estado).toBe('plazo_insuficiente')
    expect(p.semanas).toEqual([])
    expect(p.factibilidad).toMatchObject({ semanasMinimas: 20, semanasDisponibles: 12, riesgo: false })
    expect(p.factibilidad.opciones).toEqual({ fechaSugerida: addDays(TODAY, 7 * 19 + 5), distanciaIntermedia: '21K' })
  })
  it('a. la fecha sugerida da un plan sin riesgo', () => {
    const { fechaSugerida: f } = plan(opts).factibilidad.opciones
    const p = plan({ ...opts, fecha: f })
    expect(p.estado).toBe('generado')
    expect(p.factibilidad).toMatchObject({ riesgo: false, semanasDisponibles: 20, faltaPicoKm: 0 })
  })
  it('b. la distancia intermedia da un plan sin riesgo', () => {
    const p = plan({ ...opts, distancia: plan(opts).factibilidad.opciones.distanciaIntermedia })
    expect(p.estado).toBe('generado')
    expect(p.factibilidad.riesgo).toBe(false)
  })
  it('c. seguir igual: plan con riesgo, la larga llega al máximo alcanzable sin violar el 10 %', () => {
    const p = plan({ ...opts, acepta: true })
    expect(p.estado).toBe('generado')
    expect(p.factibilidad.riesgo).toBe(true)
    expect(p.semanas).toHaveLength(12)
    expect(p.factibilidad.faltaPicoKm).toBeGreaterThan(0)
    expect(p.factibilidad.picoKm + p.factibilidad.faltaPicoKm).toBeCloseTo(30, 5)
    verificarDiezPorCiento(p, [])
  })
  it('carrera ya pasada: plazo insuficiente aunque acepte el riesgo', () => {
    expect(plan({ ...opts, fecha: addDays(TODAY, -10), acepta: true }).estado).toBe('plazo_insuficiente')
  })
})

describe('regeneración', () => {
  it('conserva las semanas pasadas tal cual y recalcula desde la semana actual', () => {
    const fecha = addDays(TODAY, 7 * 24 + 5)
    const previo = plan({ distancia: '21K', larga: 8, fecha })
    const hoy2 = addDays(TODAY, 21)
    const w = [run(-5, 12)] // corrió 12 km hace poco (fecha relativa a TODAY: 5 días después)
    const nuevo = generarPlan({ respuestas: respuestas({ distancia: '21K', larga: 8, fecha, dias: 5 }), workouts: w, today: hoy2, previo })
    expect(nuevo.semanas.slice(0, 3)).toEqual(previo.semanas.slice(0, 3))
    expect(nuevo.semanas[3].lunes).toBe(mondayOf(hoy2))
    expect(nuevo.semanas.map(s => s.n)).toEqual(nuevo.semanas.map((_, i) => i + 1))
    expect(nuevo.semanas[nuevo.semanas.length - 1].lunes).toBe(mondayOf(fecha))
    expect(nuevo.factibilidad.largaRef).toBe(12)
    verificarDiezPorCiento(nuevo, w, hoy2)
  })
  it('plazo insuficiente al regenerar: quedan solo las semanas pasadas', () => {
    const previo = plan({ distancia: '42K', larga: 10, fecha: addDays(TODAY, 7 * 25 + 6) })
    const nuevo = generarPlan({ respuestas: respuestas({ distancia: '42K', larga: 10, fecha: addDays(TODAY, 7 * 8) }), workouts: [], today: addDays(TODAY, 14), previo })
    expect(nuevo.estado).toBe('plazo_insuficiente')
    expect(nuevo.semanas).toEqual(previo.semanas.slice(0, 2))
  })
  it('el hito no se repite si ya estaba en una semana pasada', () => {
    const fecha = addDays(TODAY, 7 * 21 + 5)
    const previo = plan({ distancia: '42K', larga: 10, fecha })
    const i = previo.semanas.findIndex(s => s.hito)
    const hoy2 = addDays(previo.semanas[i + 1].lunes, 1)
    const nuevo = generarPlan({ respuestas: respuestas({ distancia: '42K', larga: 10, fecha, acepta: true }), workouts: [], today: hoy2, previo })
    expect(nuevo.semanas.filter(s => s.hito)).toHaveLength(1)
  })
})

describe('guardado: respuestas y plan generado no se pisan', () => {
  const merge = (doc, data) => ({ ...doc, ...data })
  it('guardar respuestas no toca estado, semanas ni factibilidad; generar no toca respuestas', () => {
    const p = plan({ distancia: '10K', larga: 6 })
    const generado = planGeneradoDoc(p)
    expect(Object.keys(generado).sort()).toEqual(['estado', 'factibilidad', 'semanas'])
    const respuestasDoc = planDoc(respuestas({ distancia: '10K', larga: 6 }))
    expect(Object.keys(respuestasDoc).some(k => k in generado)).toBe(false)
    const doc1 = merge(merge({}, respuestasDoc), generado)
    const doc2 = merge(doc1, planDoc({ ...respuestas({ distancia: '10K', larga: 6 }), nivel: 'avanzado' }))
    expect(doc2.semanas).toEqual(p.semanas)
    expect(doc2.factibilidad).toEqual(p.factibilidad)
    expect(doc2.respuestas.nivel).toBe('avanzado')
    const doc3 = merge(doc2, planGeneradoDoc(plan({ distancia: '10K', larga: 7 })))
    expect(doc3.respuestas).toEqual(doc2.respuestas)
  })
  it('sin motor para el objetivo: solo estado respuestas', () => {
    expect(generarPlan({ respuestas: { ...emptyRespuestas(), objetivoPrincipal: 'masa' }, workouts: [], today: TODAY })).toEqual({ estado: 'respuestas' })
    expect(planGeneradoDoc({ estado: 'respuestas' })).toEqual({ estado: 'respuestas' })
  })
})

describe('tarjeta del Inicio', () => {
  it('estados', () => {
    expect(estadoTarjetaPlan(null, TODAY).kind).toBe('vacio')
    expect(estadoTarjetaPlan({ respuestas: { objetivoPrincipal: 'masa' } }, TODAY).kind).toBe('pronto')
    expect(estadoTarjetaPlan({ respuestas: { objetivoPrincipal: 'carrera' }, estado: 'respuestas' }, TODAY).kind).toBe('preparacion')
    const p = plan({ distancia: '10K', larga: 6 })
    const doc = { respuestas: respuestas({ distancia: '10K', larga: 6 }), ...planGeneradoDoc(p) }
    expect(estadoTarjetaPlan(doc, TODAY)).toMatchObject({ kind: 'semana', index: 0, total: p.semanas.length, riesgo: false })
    expect(estadoTarjetaPlan(doc, addDays(TODAY, 7 * 40)).kind).toBe('terminado')
    expect(estadoTarjetaPlan({ ...doc, ...planGeneradoDoc(plan({ distancia: '42K', larga: 5, fecha: addDays(TODAY, 30) })) }, TODAY).kind).toBe('plazo')
  })
  it('resumen de la semana', () => {
    const s = plan({ distancia: '10K', larga: 6 }).semanas[0]
    expect(resumenSemana(s)).toBe(`${String(s.kmObjetivo).replace('.', ',')} km · larga ${String(largaDe(s)).replace('.', ',')} km · 2 fuerza`)
    expect(kmSemana(s.corridas)).toBe(s.kmObjetivo)
  })
})

describe('seguir igual vale para una fecha y una distancia', () => {
  it('reiniciaRiesgo solo si cambia la fecha o la distancia', async () => {
    const { reiniciaRiesgo } = await import('./index')
    const a = respuestas({ distancia: '21K', fecha: '2027-03-07', acepta: true })
    expect(reiniciaRiesgo(a, { ...a, nivel: 'avanzado' })).toBe(false)
    expect(reiniciaRiesgo(a, { ...a, fechaObjetivo: '2027-03-14' })).toBe(true)
    expect(reiniciaRiesgo(a, { ...a, carrera: { ...a.carrera, distancia: '10K' } })).toBe(true)
    expect(reiniciaRiesgo(a, { ...a, fechaObjetivo: '2027-03-14', aceptaRiesgo: false })).toBe(false)
  })
})

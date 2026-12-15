import { describe, it, expect } from 'vitest'
import { addDays, mondayOf } from '../weeks'
import { calcularMinimo, semanasDisponibles, fechaSugerida, distanciaIntermedia } from './factibilidad'
import { referencias } from './historial'
import { largaDe, kmSemana, repartoSemana } from './carrera'
import {
  generarPlan, planGeneradoDoc, estadoTarjetaPlan, resumenSemana, necesitaRegenerar, reiniciaRiesgo, MOTOR_VERSION,
} from './index'
import { TAPER_FACTORES, TAPER_SEMANAS, LARGA_OBJETIVO_KM, DISTANCIAS, REPARTO_SEMANA } from './constantes'
import { planDoc, emptyRespuestas } from '../planAnswers'

const TODAY = '2026-12-15' // martes; lunes de la semana: 2026-12-14
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const run = (daysAgo, km, pace = 400) => ({ type: 'cardio', activity: 'Running', date: addDays(TODAY, -daysAgo), distancia: km, paceSecondsPerKm: pace })
const respuestas = ({ distancia = '21K', fecha = addDays(TODAY, 7 * 20), larga = null, kmSemana = null, dias = 4, acepta = false, reciente = null, otras = [] } = {}) => ({
  ...emptyRespuestas(),
  objetivoPrincipal: 'carrera',
  fechaObjetivo: fecha,
  diasDisponibles: DIAS.slice(0, dias),
  aceptaRiesgo: acepta,
  otrasCarreras: otras,
  carrera: { distancia, meta: 'terminar', tiempoObjetivo: null, kmSemanaActual: kmSemana, largaActualKm: larga, yaCorrio21k: false, tiempoReciente: reciente, diaLarga: 'dom' },
})
const plan = (opts = {}, workouts = [], today = TODAY, previo = null) => generarPlan({ respuestas: respuestas(opts), workouts, today, previo })
const nuevasDe = (p, today = TODAY) => p.semanas.filter(s => s.lunes >= mondayOf(today))
const r05 = (x) => Math.round(x * 2) / 2
const f1 = (x) => Math.floor(x * 10 + 1e-6) / 10
const clampCorta = (L) => Math.min(10, Math.max(4, r05(0.45 * L)))
const enSemanas = (n) => addDays(TODAY, 7 * (n - 1) + 5) // domingo de la semana n

const HISTORIALES = {
  sinHistorial0: { workouts: [], larga: 0 },
  sinHistorial2: { workouts: [], larga: 2 },
  declarado8: { workouts: [], larga: 8 },
  corto: { workouts: [run(3, 3), run(10, 4), run(17, 3.5)], larga: null },
  medio: { workouts: [run(1, 6), run(4, 10), run(8, 5), run(12, 9), run(20, 8), run(40, 25)], larga: null },
  largo: { workouts: [run(2, 8), run(6, 16), run(13, 18), run(27, 22)], larga: null },
}

// Máximo de la ventana del 10 %, calculado de forma independiente: carreras reales con fecha ≥ lunes − 30 (y la larga
// de referencia, como corrida de hoy) + las 4 semanas planificadas anteriores.
function ventanaMax(p, workouts, i, today = TODAY) {
  const nuevas = nuevasDe(p, today)
  const s = nuevas[i]
  const desde = addDays(s.lunes, -30)
  let m = Math.max(0, ...workouts.filter(w => w.date <= today && w.date >= desde).map(w => Number(w.distancia)))
  if (today >= desde) m = Math.max(m, p.factibilidad.largaRef)
  for (let j = Math.max(0, i - 4); j < i; j++) for (const c of nuevas[j].corridas) if (c.tipo !== 'competencia') m = Math.max(m, c.km)
  return m
}
function verificarDiezPorCiento(p, workouts, today = TODAY) {
  let revisadas = 0
  nuevasDe(p, today).forEach((s, i) => {
    if (s.fase === 'previa') return
    const m = ventanaMax(p, workouts, i, today)
    for (const c of s.corridas) {
      if (c.tipo === 'competencia' || c.tipo === 'carrera_intermedia') continue
      expect(c.km, `semana ${s.n} ${c.tipo}`).toBeLessThanOrEqual(1.10 * m + 1e-9)
      revisadas++
    }
  })
  return revisadas
}

describe('factibilidad (la fórmula no cambia)', () => {
  it('largaRef 10 km → 42K: 20 semanas mínimas', () => {
    expect(calcularMinimo(10, '42K')).toMatchObject({ semanasProgresion: 12, semanasDescarga: 4, semanasTaper: 3, semanasMinimas: 20, previa: false })
  })
  it('largaRef ≥ objetivo: sin progresión', () => {
    expect(calcularMinimo(20, '21K')).toMatchObject({ semanasProgresion: 0, semanasMinimas: 3 })
  })
  it('largaRef 0 → fase previa de 8 semanas y progresión desde 4 km', () => {
    const m = calcularMinimo(0, '10K')
    expect(m).toMatchObject({ previa: true, semanasPrevia: 8, semanasMinimas: 8 + 11 + 3 + 1 + 1 })
  })
  it('semanas disponibles, fecha sugerida y distancia intermedia', () => {
    expect(semanasDisponibles(TODAY, '2027-05-02')).toBe(20)
    expect(fechaSugerida(TODAY, '2027-03-07', 20)).toBe('2027-05-02')
    expect(distanciaIntermedia(10, '42K', 12)).toBe('21K')
    expect(distanciaIntermedia(0, '10K', 5)).toBe(null)
  })
  it('referencias desde el historial', () => {
    expect(referencias([run(0, 5), run(10, 12), run(27, 7), run(29, 9), run(31, 30)], TODAY)).toMatchObject({ largaRef: 12, kmSemanaRef: 6 })
    expect(referencias([], TODAY, { largaActualKm: 14, kmSemanaActual: 30 })).toMatchObject({ largaRef: 14, kmSemanaRef: 30 })
  })
})

// 144 planes: 6 historiales × 4 distancias × 6 plazos, con "seguir igual" y de 2 a 7 días.
const MATRIZ = []
for (const [nombre, h] of Object.entries(HISTORIALES)) {
  for (const distancia of DISTANCIAS) {
    [3, 8, 14, 20, 30, 45].forEach((semanas, k) => {
      const dias = 2 + ((k + DISTANCIAS.indexOf(distancia)) % 6)
      MATRIZ.push({ nombre, h, distancia, semanas, dias, p: plan({ distancia, fecha: enSemanas(semanas), larga: h.larga, kmSemana: 20, acepta: true, dias }, h.workouts) })
    })
  }
}

describe('tipos de corrida y ritmos en el plan', () => {
  it('solo corta, larga, competencia, 21K de práctica y caminar y trotar; sin zonas ni calidad', () => {
    const tipos = new Set(MATRIZ.flatMap(({ p }) => p.semanas.flatMap(s => s.corridas.map(c => c.tipo))))
    expect([...tipos].every(t => ['corta', 'larga', 'competencia', 'practica_21k', 'caminar_trotar'].includes(t))).toBe(true)
    for (const { p } of MATRIZ) {
      expect(JSON.stringify(p)).not.toContain('"zona"')
      for (const s of p.semanas) for (const c of s.corridas) {
        expect(c).toHaveProperty('ritmoMin')
        expect(c).toHaveProperty('ritmoMax')
      }
    }
  })
  it('rangos desde el historial: corta base ± 10 s, larga base + 15 a + 45 s', () => {
    const w = [run(2, 8, 400), run(6, 10, 410), run(13, 6, 390)]
    const p = plan({ distancia: '10K', fecha: enSemanas(16) }, w)
    expect(p.factibilidad.ritmoBase).toBe(400)
    const s = p.semanas[0]
    expect(s.corridas.find(c => c.tipo === 'corta')).toMatchObject({ ritmoMin: 390, ritmoMax: 410 })
    expect(s.corridas.find(c => c.tipo === 'larga')).toMatchObject({ ritmoMin: 415, ritmoMax: 445 })
  })
  it('sin datos de ritmo: rango null', () => {
    const p = plan({ distancia: '10K', larga: 6 })
    expect(p.factibilidad.ritmoBase).toBe(null)
    expect(p.semanas[0].corridas.every(c => c.ritmoMin === null && c.ritmoMax === null)).toBe(true)
  })
})

describe('reglas del plan', () => {
  it('ninguna salida supera 1,10 × la más larga de los 30 días anteriores (144 planes, con seguir igual)', () => {
    let total = 0
    for (const { p, h } of MATRIZ) {
      expect(p.estado).toBe('generado')
      total += verificarDiezPorCiento(p, h.workouts)
    }
    expect(total).toBeGreaterThan(1000)
    expect(MATRIZ.some(({ p }) => p.factibilidad.riesgo)).toBe(true)
    expect(MATRIZ.some(({ p }) => !p.factibilidad.riesgo)).toBe(true)
  })

  // El tope del 10 % se redondea hacia abajo a 0,1 km: en un plan justo que arranca de la fase previa (4 km) puede
  // dejar el pico hasta 0,5 km corto (5K: 6,8 en vez de 7). faltaPicoKm lo informa.
  it('sin riesgo, la larga llega al pico (a menos de 0,5 km); con riesgo informa cuánto falta', () => {
    let exactos = 0
    for (const { p, distancia } of MATRIZ) {
      const pico = Math.max(...p.semanas.map(largaDe))
      if (!p.factibilidad.riesgo) {
        expect(pico).toBeGreaterThanOrEqual(LARGA_OBJETIVO_KM[distancia] - 0.5)
        if (pico === LARGA_OBJETIVO_KM[distancia]) exactos++
        if (!p.factibilidad.fasePrevia) expect(pico).toBe(LARGA_OBJETIVO_KM[distancia])
      }
      expect(p.factibilidad.faltaPicoKm).toBeCloseTo(Math.max(0, LARGA_OBJETIVO_KM[distancia] - pico), 5)
    }
    expect(exactos).toBeGreaterThan(40)
  })

  it('progresión pareja con mucho plazo: 51 semanas, largaRef 7,8 km → pico 30 km 3 semanas antes', () => {
    const p = plan({ distancia: '42K', larga: 7.8, fecha: enSemanas(51), dias: 4 })
    expect(p.semanas).toHaveLength(51)
    const R = p.semanas.length - 1
    expect(largaDe(p.semanas[R - 3])).toBe(30)
    expect(p.semanas.slice(0, R - 3).every(s => largaDe(s) < 30)).toBe(true)
    const normales = p.semanas.slice(0, R - 2).filter(s => s.tipo === 'normal').map(largaDe)
    for (let i = 1; i < normales.length; i++) {
      expect(normales[i]).toBeGreaterThanOrEqual(normales[i - 1])
      expect(normales[i] - normales[i - 1]).toBeLessThanOrEqual(1.5)
    }
    // No queda plana: casi todas las semanas normales suben.
    const planas = normales.slice(1).filter((x, i) => x === normales[i]).length
    expect(planas).toBeLessThanOrEqual(3)
    expect(normales[1]).toBeGreaterThan(normales[0])
  })

  it('el pico cae 3 semanas antes de la carrera cuando el plazo lo permite', () => {
    for (const d of DISTANCIAS) {
      const p = plan({ distancia: d, larga: 6, fecha: enSemanas(30) })
      const R = p.semanas.length - 1
      expect(largaDe(p.semanas[R - 3]), d).toBe(LARGA_OBJETIVO_KM[d])
      expect(p.semanas.slice(R - 2).every(s => largaDe(s) < LARGA_OBJETIVO_KM[d]), d).toBe(true)
    }
  })

  it('semana liviana cada 4: larga y cortas × 0,75', () => {
    let vistas = 0
    for (const { p, distancia } of MATRIZ) {
      const build = nuevasDe(p).filter(s => s.fase === 'base' || s.fase === 'construccion')
      let seguidas = 0
      build.forEach((s, i) => {
        if (distancia !== '42K') expect(s.tipo === 'liviana').toBe((i + 1) % 4 === 0)
        if (s.tipo !== 'liviana') { seguidas++; expect(seguidas).toBeLessThanOrEqual(3); return }
        seguidas = 0
        expect(largaDe(s)).toBe(r05(0.75 * (i > 0 ? largaDe(build[i - 1]) : p.factibilidad.largaRef)))
        vistas++
      })
    }
    expect(vistas).toBeGreaterThan(50)
  })

  it('taper: larga = factor × la del pico', () => {
    for (const { p, distancia } of MATRIZ.filter(m => !m.p.factibilidad.riesgo)) {
      const T = TAPER_SEMANAS[distancia]
      const pico = Math.max(...p.semanas.map(largaDe))
      p.semanas.slice(-T, -1).forEach((s, j) => {
        expect(s.tipo).toBe('taper')
        expect(largaDe(s)).toBe(r05(TAPER_FACTORES[T][j] * pico))
      })
    }
  })

  it('corta: 45 % de la larga de la semana, entre 4 y 10 km (salvo que mande el tope del 10 %)', () => {
    let vistas = 0
    for (const { p, h } of MATRIZ) {
      nuevasDe(p).forEach((s, i) => {
        const L = largaDe(s)
        if (!L) return
        const tope = f1(1.1 * ventanaMax(p, h.workouts, i))
        for (const c of s.corridas.filter(c => c.tipo === 'corta')) {
          expect(c.km).toBe(Math.min(clampCorta(L), tope))
          vistas++
        }
      })
    }
    expect(vistas).toBeGreaterThan(1000)
    const s = plan({ distancia: '42K', larga: 20, fecha: enSemanas(20) }).semanas[0]
    expect(s.corridas.find(c => c.tipo === 'corta').km).toBe(clampCorta(largaDe(s)))
  })

  it('km redondeados a 0,5 (salvo fase previa y cuando manda el tope del 10 %)', () => {
    const p = plan({ distancia: '21K', larga: 9, fecha: enSemanas(24) })
    for (const s of p.semanas) for (const c of s.corridas) if (c.tipo === 'corta' || c.tipo === 'larga') expect(c.km * 2).toBe(Math.round(c.km * 2))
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

  it('fase previa: caminar y trotar en minutos, después la progresión desde 4 km', () => {
    const p = plan({ distancia: '10K', larga: 0, fecha: enSemanas(31) })
    const previa = p.semanas.filter(s => s.fase === 'previa')
    expect(previa).toHaveLength(8)
    expect(previa.every(s => s.corridas.every(c => c.tipo === 'caminar_trotar' && c.minutos > 0))).toBe(true)
    expect(previa[7].corridas[0].nota).toBe('30 min de trote seguidos')
    expect(largaDe(p.semanas[8])).toBe(4)
  })

  it('es determinístico y sin valores undefined', () => {
    const a = plan({ distancia: '42K', larga: 12 }, HISTORIALES.medio.workouts)
    const b = plan({ distancia: '42K', larga: 12 }, HISTORIALES.medio.workouts)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    for (const { p } of MATRIZ) expect(JSON.stringify(p)).toBe(JSON.stringify(p, (k, v) => (v === undefined ? null : v)))
  })
})

describe('hito 21K de práctica (42K)', () => {
  it('la primera semana con larga ≥ 21 km lleva el 21K de práctica y la anterior es liviana', () => {
    for (const fecha of [enSemanas(20), enSemanas(26), enSemanas(51)]) {
      const p = plan({ distancia: '42K', larga: 10, fecha })
      const conHito = p.semanas.filter(s => s.corridas.some(c => c.tipo === 'practica_21k'))
      expect(conHito).toHaveLength(1)
      const i = p.semanas.indexOf(conHito[0])
      expect(largaDe(conHito[0])).toBeGreaterThanOrEqual(21)
      expect(conHito[0].etiqueta).toBe('practica_21k')
      expect(conHito[0].corridas.some(c => c.tipo === 'larga')).toBe(false)
      expect(p.semanas.slice(0, i).every(s => largaDe(s) < 21)).toBe(true)
      expect(p.semanas[i - 1].tipo).toBe('liviana')
    }
  })
  it('sin hito si la larga ya pasaba los 21 km antes del plan', () => {
    const w = [run(2, 8), run(6, 16), run(13, 22)]
    const p = plan({ distancia: '42K', fecha: enSemanas(20) }, w)
    expect(p.semanas.some(s => s.etiqueta === 'practica_21k')).toBe(false)
    expect(p.semanas[0].tipo).toBe('normal')
  })
  it('sin hito si la larga nunca llega a 21 km, o si la carrera no es 42K', () => {
    const corto = plan({ distancia: '42K', larga: 8, fecha: enSemanas(8), acepta: true })
    expect(Math.max(...corto.semanas.map(largaDe))).toBeLessThan(21)
    expect(corto.semanas.some(s => s.etiqueta === 'practica_21k')).toBe(false)
    expect(plan({ distancia: '21K', larga: 10 }).semanas.some(s => s.etiqueta === 'practica_21k')).toBe(false)
  })
})

describe('reparto de la semana: gimnasio primero', () => {
  const esperado = { 2: [1, 1, 1], 3: [2, 1, 1], 4: [3, 1, 1], 5: [3, 1, 0], 6: [3, 2, 0], 7: [3, 2, 0] }
  it('de 2 a 7 días: sesiones de gimnasio, cortas y combinadas', () => {
    for (let d = 2; d <= 7; d++) {
      const [gym, cortas, comb] = esperado[d]
      expect(repartoSemana(DIAS.slice(0, d))).toEqual(REPARTO_SEMANA[d])
      const p = plan({ distancia: '21K', larga: 8, fecha: enSemanas(30), dias: d })
      const s = p.semanas[0]
      expect(s.gimnasio, `${d} días`).toEqual({ sesiones: gym, enfoque: 'pesada', combinadas: comb })
      expect(s.corridas.filter(c => c.tipo === 'corta')).toHaveLength(cortas)
      expect(s.corridas.filter(c => c.tipo === 'larga')).toHaveLength(1)
    }
  })
  it('últimas 8 semanas antes del taper: máximo 2 y mantenimiento; taper: 1 y liviana', () => {
    for (let d = 2; d <= 7; d++) {
      const p = plan({ distancia: '42K', larga: 10, fecha: enSemanas(30), dias: d })
      const T = TAPER_SEMANAS['42K']
      const inicioTaper = p.semanas.length - T
      p.semanas.forEach((s, i) => {
        const comb = Math.min(esperado[d][2], s.gimnasio.sesiones)
        if (i >= inicioTaper) expect(s.gimnasio).toEqual({ sesiones: 1, enfoque: 'liviana', combinadas: comb })
        else if (i >= inicioTaper - 8) expect(s.gimnasio).toEqual({ sesiones: Math.min(2, esperado[d][0]), enfoque: 'mantenimiento', combinadas: comb })
        else expect(s.gimnasio).toEqual({ sesiones: esperado[d][0], enfoque: 'pesada', combinadas: esperado[d][2] })
      })
    }
  })
})

describe('etiquetas', () => {
  it('una por semana: previa, liviana, 21K de práctica, bajamos, carrera o null', () => {
    const p = plan({ distancia: '42K', larga: 0, fecha: enSemanas(45) })
    for (const s of p.semanas) {
      const esperada = s.fase === 'previa' ? 'previa'
        : s.tipo === 'liviana' ? 'liviana'
        : s.corridas.some(c => c.tipo === 'practica_21k') ? 'practica_21k'
        : s.tipo === 'taper' ? 'bajamos'
        : s.tipo === 'carrera' ? 'carrera' : null
      expect(s.etiqueta, `semana ${s.n}`).toBe(esperada)
    }
    const etiquetas = new Set(p.semanas.map(s => s.etiqueta))
    for (const e of ['previa', 'liviana', 'practica_21k', 'bajamos', 'carrera', null]) expect(etiquetas.has(e)).toBe(true)
  })
})

describe('plazo insuficiente', () => {
  const opts = { distancia: '42K', larga: 10, fecha: enSemanas(12) }
  it('sin aceptar el riesgo: plazo_insuficiente con las opciones', () => {
    const p = plan(opts)
    expect(p.estado).toBe('plazo_insuficiente')
    expect(p.semanas).toEqual([])
    expect(p.factibilidad).toMatchObject({ semanasMinimas: 20, semanasDisponibles: 12, riesgo: false })
    expect(p.factibilidad.opciones).toEqual({ fechaSugerida: enSemanas(20), distanciaIntermedia: '21K' })
  })
  it('a. fecha sugerida y b. distancia intermedia: planes sin riesgo', () => {
    const { fechaSugerida: f, distanciaIntermedia: d } = plan(opts).factibilidad.opciones
    expect(plan({ ...opts, fecha: f }).factibilidad).toMatchObject({ riesgo: false, faltaPicoKm: 0 })
    expect(plan({ ...opts, distancia: d }).factibilidad.riesgo).toBe(false)
  })
  it('c. seguir igual: riesgo, pico alcanzable y sin violar el 10 %', () => {
    const p = plan({ ...opts, acepta: true })
    expect(p.factibilidad.riesgo).toBe(true)
    expect(p.semanas).toHaveLength(12)
    expect(p.factibilidad.picoKm + p.factibilidad.faltaPicoKm).toBeCloseTo(30, 5)
    verificarDiezPorCiento(p, [])
  })
})

describe('regeneración', () => {
  it('conserva las semanas pasadas tal cual y recalcula desde la semana actual', () => {
    const fecha = enSemanas(25)
    const previo = plan({ distancia: '21K', larga: 8, fecha })
    const hoy2 = addDays(TODAY, 21)
    const w = [run(-5, 12)]
    const nuevo = generarPlan({ respuestas: respuestas({ distancia: '21K', larga: 8, fecha, dias: 5 }), workouts: w, today: hoy2, previo })
    expect(nuevo.semanas.slice(0, 3)).toEqual(previo.semanas.slice(0, 3))
    expect(nuevo.semanas[3].lunes).toBe(mondayOf(hoy2))
    expect(nuevo.semanas.map(s => s.n)).toEqual(nuevo.semanas.map((_, i) => i + 1))
    verificarDiezPorCiento(nuevo, w, hoy2)
  })
  it('planes de la versión vieja del motor: se regeneran conservando sus semanas pasadas como están', () => {
    const r = respuestas({ distancia: '21K', larga: 8, fecha: enSemanas(20) })
    const viejaSemana = (n, lunes) => ({ n, lunes, fase: 'base', tipo: 'normal', kmObjetivo: 15, corridas: [{ tipo: 'tempo', km: 3, zona: 2 }, { tipo: 'suave', km: 4, zona: 1 }, { tipo: 'larga', km: 8, zona: 1 }], fuerza: { sesiones: 2, enfoque: 'pesada' } })
    const viejo = {
      version: 1, respuestas: r, estado: 'generado', factibilidad: { riesgo: false },
      semanas: [viejaSemana(1, '2026-12-14'), viejaSemana(2, '2026-12-21'), viejaSemana(3, '2026-12-28')],
    }
    expect(necesitaRegenerar(viejo)).toBe(true)
    const hoy2 = '2026-12-23'
    const res = generarPlan({ respuestas: r, workouts: [], today: hoy2, previo: viejo })
    expect(res.semanas.slice(0, 1)).toEqual(viejo.semanas.slice(0, 1))
    expect(res.semanas[1].lunes).toBe('2026-12-21')
    expect(res.semanas[1].gimnasio).toBeDefined()
    expect(res.semanas.slice(1).flatMap(s => s.corridas).every(c => !('zona' in c))).toBe(true)
    const doc = { ...viejo, ...planGeneradoDoc(res) }
    expect(doc.motorVersion).toBe(MOTOR_VERSION)
    expect(necesitaRegenerar(doc)).toBe(false)
    expect(resumenSemana(viejo.semanas[0])).toBe('Larga 8 km · gimnasio 2')
  })
  it('necesitaRegenerar: solo carrera', () => {
    expect(necesitaRegenerar({ respuestas: { ...emptyRespuestas(), objetivoPrincipal: 'masa' }, estado: 'respuestas' })).toBe(false)
    expect(necesitaRegenerar({ respuestas: respuestas(), estado: 'respuestas' })).toBe(true)
    expect(necesitaRegenerar(null)).toBe(false)
  })
})

describe('guardado: respuestas y plan generado no se pisan', () => {
  it('campos disjuntos y merge', () => {
    const p = plan({ distancia: '10K', larga: 6 })
    const generado = planGeneradoDoc(p)
    expect(Object.keys(generado).sort()).toEqual(['estado', 'factibilidad', 'motorVersion', 'semanas'])
    const respuestasDoc = planDoc(respuestas({ distancia: '10K', larga: 6 }))
    expect(Object.keys(respuestasDoc).some(k => k in generado)).toBe(false)
    const doc = { ...respuestasDoc, ...generado, ...planDoc({ ...respuestas({ distancia: '10K', larga: 6 }), nivel: 'avanzado' }) }
    expect(doc.semanas).toEqual(p.semanas)
    expect(doc.respuestas.nivel).toBe('avanzado')
  })
  it('sin motor para el objetivo: solo estado respuestas', () => {
    expect(generarPlan({ respuestas: { ...emptyRespuestas(), objetivoPrincipal: 'masa' }, workouts: [], today: TODAY })).toEqual({ estado: 'respuestas' })
    expect(planGeneradoDoc({ estado: 'respuestas' })).toEqual({ estado: 'respuestas' })
  })
  it('seguir igual vale para una fecha y una distancia', () => {
    const a = respuestas({ distancia: '21K', fecha: '2027-03-07', acepta: true })
    expect(reiniciaRiesgo(a, { ...a, nivel: 'avanzado' })).toBe(false)
    expect(reiniciaRiesgo(a, { ...a, fechaObjetivo: '2027-03-14' })).toBe(true)
    expect(reiniciaRiesgo(a, { ...a, carrera: { ...a.carrera, distancia: '10K' } })).toBe(true)
  })
})

describe('tarjeta del Inicio', () => {
  it('estados', () => {
    expect(estadoTarjetaPlan(null, TODAY).kind).toBe('vacio')
    expect(estadoTarjetaPlan({ respuestas: { objetivoPrincipal: 'masa' } }, TODAY).kind).toBe('pronto')
    const p = plan({ distancia: '10K', larga: 6 })
    const doc = { respuestas: respuestas({ distancia: '10K', larga: 6 }), ...planGeneradoDoc(p) }
    expect(estadoTarjetaPlan(doc, TODAY)).toMatchObject({ kind: 'semana', index: 0, total: p.semanas.length, riesgo: false })
    expect(estadoTarjetaPlan(doc, addDays(TODAY, 7 * 40)).kind).toBe('terminado')
  })
  it('resumen de la semana', () => {
    const s = plan({ distancia: '10K', larga: 6, dias: 6 }).semanas[0]
    const k = (n) => String(n).replace('.', ',')
    expect(resumenSemana(s)).toBe(`Larga ${k(largaDe(s))} km · 2 cortas de ${k(s.corridas[0].km)} km · gimnasio 3`)
    expect(kmSemana(s.corridas)).toBe(s.kmObjetivo)
  })
})

describe('carreras intermedias', () => {
  const oc = (semana, distanciaKm, id = `c${semana}`, nombre = null) => ({ id, fecha: enSemanas(semana), distanciaKm, nombre })
  const semDe = (p, n) => p.semanas[n - 1]
  const carreraDe = (s) => s.corridas.find(c => c.tipo === 'carrera_intermedia')
  const normalesAntes = (p, n) => p.semanas.slice(0, n - 1).filter(s => s.tipo === 'normal')
  const MARATON = { distancia: '42K', larga: 10, fecha: enSemanas(30), dias: 4 }

  it('semana liviana con etiqueta propia; un 10K más corto que la larga reemplaza a una corta', () => {
    const p = plan({ ...MARATON, otras: [oc(8, 10, 'a', 'Carrera del parque')] })
    const s = semDe(p, 8)
    expect(s).toMatchObject({ tipo: 'liviana', etiqueta: 'carrera_intermedia' })
    expect(carreraDe(s)).toEqual({ tipo: 'carrera_intermedia', km: 10, ritmoMin: null, ritmoMax: null, fecha: enSemanas(8), carreraId: 'a', nombre: 'Carrera del parque' })
    expect(s.corridas.filter(c => c.tipo === 'corta')).toHaveLength(0) // 4 días: 1 corta, que pasa a ser la carrera
    const ultimaNormal = largaDe(normalesAntes(p, 8).at(-1))
    expect(largaDe(s)).toBe(r05(0.75 * ultimaNormal))
    expect(s.kmObjetivo).toBe(largaDe(s))
    const seis = semDe(plan({ ...MARATON, dias: 6, otras: [oc(8, 10)] }), 8)
    expect(seis.corridas.map(c => c.tipo)).toEqual(['corta', 'carrera_intermedia', 'larga'])
  })
  it('si es igual o más larga que la larga de la semana, reemplaza a la larga', () => {
    const s = semDe(plan({ ...MARATON, otras: [oc(18, 21.1)] }), 18)
    expect(s.corridas.map(c => c.tipo)).toEqual(['corta', 'carrera_intermedia'])
    expect(largaDe(s)).toBe(0)
    expect(s.etiqueta).toBe('carrera_intermedia')
  })
  it('su etiqueta reemplaza a cualquier otra (taper, liviana, previa)', () => {
    const p = plan({ distancia: '21K', larga: 0, fecha: enSemanas(40), otras: [oc(3, 3)] })
    expect(semDe(p, 3)).toMatchObject({ fase: 'previa', etiqueta: 'carrera_intermedia' })
    expect(semDe(p, 3).corridas.filter(c => c.tipo === 'caminar_trotar')).toHaveLength(1)
    const q = plan({ ...MARATON, otras: [oc(28, 10)] })
    expect(semDe(q, 28)).toMatchObject({ fase: 'taper', etiqueta: 'carrera_intermedia' })
  })
  it('preparación con tiempo: la larga llega a distancia / 1,10 antes de la carrera, sin nota', () => {
    const sin = plan({ distancia: '21K', larga: 6, fecha: enSemanas(30) })
    const con = plan({ distancia: '21K', larga: 6, fecha: enSemanas(30), otras: [oc(16, 18)] })
    const maxAntes = (p) => Math.max(...p.semanas.slice(0, 15).map(largaDe))
    expect(maxAntes(sin)).toBeLessThan(18 / 1.1)
    expect(maxAntes(con)).toBeGreaterThanOrEqual(18 / 1.1)
    expect(semDe(con, 16).nota).toBeUndefined()
    // Con el plazo justo, el tope del 10 % la deja a 0,04 km: lleva la nota.
    expect(semDe(plan({ distancia: '21K', larga: 6, fecha: enSemanas(20), otras: [oc(12, 15)] }), 12).nota).toBeDefined()
    verificarDiezPorCiento(con, [])
  })
  it('sin tiempo: la carrera se mantiene con la nota "tomala tranquila"', () => {
    const p = plan({ distancia: '21K', larga: 6, fecha: enSemanas(20), otras: [oc(3, 15)] })
    const s = semDe(p, 3)
    expect(carreraDe(s).km).toBe(15)
    expect(s.nota).toBe('Es más larga que lo que venís corriendo: tomala tranquila')
    verificarDiezPorCiento(p, [])
  })
  it('después de un 21K o más, la semana siguiente también es liviana; con menos, no', () => {
    const p = plan({ ...MARATON, otras: [oc(18, 21.1)] })
    expect(semDe(p, 19)).toMatchObject({ tipo: 'liviana', etiqueta: 'liviana' })
    expect(largaDe(semDe(p, 19))).toBe(r05(0.75 * largaDe(normalesAntes(p, 18).at(-1))))
    expect(semDe(plan({ ...MARATON, otras: [oc(18, 15)] }), 19).tipo).toBe('normal')
  })
  it('una carrera real de 21K o más reemplaza al hito "21K de práctica" (también si ya pasó)', () => {
    expect(plan(MARATON).semanas.some(s => s.etiqueta === 'practica_21k')).toBe(true)
    expect(plan({ ...MARATON, otras: [oc(18, 21.1)] }).semanas.some(s => s.etiqueta === 'practica_21k')).toBe(false)
    expect(plan({ ...MARATON, otras: [{ id: 'x', fecha: '2026-11-01', distanciaKm: 21.1 }] }).semanas.some(s => s.etiqueta === 'practica_21k')).toBe(false)
    expect(plan({ ...MARATON, otras: [oc(8, 15)] }).semanas.some(s => s.etiqueta === 'practica_21k')).toBe(true)
  })
  it('las livianas de cada 4 nunca quedan pegadas a la semana de una carrera', () => {
    let revisadas = 0
    for (const d of DISTANCIAS) {
      for (let n = 2; n <= 26; n++) {
        const km = { '5K': 3, '10K': 5, '21K': 15, '42K': 21.1 }[d]
        const p = plan({ distancia: d, larga: 8, fecha: enSemanas(30), otras: [oc(n, km)] })
        p.semanas.forEach((s, i) => {
          const prev = p.semanas[i - 1]
          if (!prev || prev.tipo !== 'liviana' || s.tipo !== 'liviana') return
          revisadas++
          // Solo pueden ir seguidas la de la carrera y la siguiente a una de 21K o más.
          expect(prev.etiqueta, `${d} carrera en ${n}, semana ${s.n}`).toBe('carrera_intermedia')
          expect(carreraDe(prev).km).toBeGreaterThanOrEqual(21)
        })
      }
    }
    expect(revisadas).toBeGreaterThan(0)
  })
  it('una por semana y nunca en la semana de la carrera principal; fuera del plan se ignoran', () => {
    const p = plan({ ...MARATON, otras: [oc(8, 10, 'a'), { id: 'b', fecha: addDays(enSemanas(8), -1), distanciaKm: 5 }, oc(30, 10, 'c'), { id: 'd', fecha: '2026-11-01', distanciaKm: 10 }] })
    expect(p.semanas.flatMap(s => s.corridas).filter(c => c.tipo === 'carrera_intermedia').map(c => c.carreraId)).toEqual(['a'])
  })
  it('regla del 10 % con carreras intermedias (144 planes más): la carrera es excepción y cuenta como referencia después', () => {
    let total = 0
    let conCarrera = 0
    for (const [nombre, h] of Object.entries(HISTORIALES)) {
      for (const distancia of DISTANCIAS) {
        [3, 8, 14, 20, 30, 45].forEach((semanas, k) => {
          const dias = 2 + ((k + DISTANCIAS.indexOf(distancia)) % 6)
          const kms = { '5K': [3, 4], '10K': [5, 8], '21K': [10, 15], '42K': [10, 21.1] }[distancia]
          const otras = [oc(Math.max(1, Math.round(semanas * 0.3)), kms[0], 'x'), oc(Math.max(2, Math.round(semanas * 0.6)), kms[1], 'y')]
          const p = plan({ distancia, fecha: enSemanas(semanas), larga: h.larga, kmSemana: 20, acepta: true, dias, otras }, h.workouts)
          expect(p.estado, nombre).toBe('generado')
          total += verificarDiezPorCiento(p, h.workouts)
          conCarrera += p.semanas.filter(s => s.etiqueta === 'carrera_intermedia').length
        })
      }
    }
    expect(total).toBeGreaterThan(1000)
    expect(conCarrera).toBeGreaterThan(200)
  })
  it('después de la carrera, la ventana del 10 % la incluye', () => {
    const p = plan({ distancia: '21K', larga: 6, fecha: enSemanas(20), otras: [oc(3, 15)] })
    expect(largaDe(semDe(p, 4))).toBeGreaterThan(1.1 * Math.max(largaDe(semDe(p, 2)), largaDe(semDe(p, 1))))
  })
  it('agregar una carrera y regenerar conserva las semanas pasadas tal cual', () => {
    const previo = plan({ ...MARATON, otras: [oc(2, 5, 'p')] })
    const hoy2 = addDays(TODAY, 21)
    const r = respuestas({ ...MARATON, otras: [oc(2, 5, 'p'), oc(10, 10, 'n')] })
    const nuevo = generarPlan({ respuestas: r, workouts: [], today: hoy2, previo })
    expect(nuevo.semanas.slice(0, 3)).toEqual(previo.semanas.slice(0, 3))
    expect(carreraDe(nuevo.semanas[1]).carreraId).toBe('p')
    expect(carreraDe(nuevo.semanas[9]).carreraId).toBe('n')
    expect(nuevo.semanas).toHaveLength(previo.semanas.length)
  })
})

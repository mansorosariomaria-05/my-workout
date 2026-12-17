import { describe, it, expect } from 'vitest'
import { addDays } from '../weeks'
import { calcularRitmoBase, rangoRitmo, formatRitmo, ritmoTexto } from './ritmos'
import { corridasReales, referencias, round1, floor1 } from './historial'
import { PROGRESION_MAX, VENTANA_DIAS, REF_SEMANAS } from './constantes'
import { TERMINOS_PROHIBIDOS, EJERCICIOS_POR_MINUTOS } from './textos'

const TODAY = '2026-12-15'
const run = (daysAgo, km, pace, extra = {}) => ({ type: 'cardio', activity: 'Running', date: addDays(TODAY, -daysAgo), distancia: km, paceSecondsPerKm: pace, ...extra })

describe('regla del 10 %: referencias del historial', () => {
  it('constantes', () => {
    expect(PROGRESION_MAX).toBe(1.1)
    expect(VENTANA_DIAS).toBe(30)
    expect(REF_SEMANAS).toBe(4)
  })
  it('corridas reales: solo Running con distancia > 0 y fecha ≤ hoy, de la más antigua a la más reciente', () => {
    const w = [run(1, 5), run(10, 8), run(-1, 9), run(2, 0), { type: 'cardio', activity: 'Bici', date: TODAY, distancia: 20 }, { type: 'fuerza', date: TODAY }]
    expect(corridasReales(w, TODAY)).toEqual([{ date: addDays(TODAY, -10), km: 8 }, { date: addDays(TODAY, -1), km: 5 }])
  })
  it('larga de los últimos 30 días y km por semana de las últimas 4', () => {
    expect(referencias([run(0, 5), run(10, 12), run(27, 7), run(29, 9), run(31, 30)], TODAY)).toEqual({ largaRef: 12, kmSemanaRef: 6 })
  })
  it('sin historial: 0', () => {
    expect(referencias([], TODAY)).toEqual({ largaRef: 0, kmSemanaRef: 0 })
  })
  it('redondeos', () => {
    expect(round1(4.46)).toBe(4.5)
    expect(floor1(4.49)).toBe(4.4)
    expect(floor1(13.2)).toBe(13.2)
    expect(floor1(12 * PROGRESION_MAX)).toBe(13.2)
  })
})

describe('ritmo base', () => {
  it('mediana de los últimos 60 días, sin competencias ni ritmos imposibles', () => {
    const w = [
      run(1, 5, 400), run(10, 8, 420), run(20, 6, 380), run(59, 10, 410),
      run(61, 5, 300), // fuera de la ventana
      run(3, 21, 330, { runType: 'competencia' }), // competencia: no cuenta
      run(4, 5, 100), // ritmo imposible
      { type: 'cardio', activity: 'Bici', date: TODAY, distancia: 20, paceSecondsPerKm: 150 },
    ]
    expect(calcularRitmoBase(w, TODAY)).toEqual({ segundos: 405, fuente: 'historial' })
  })
  it('workouts viejos sin paceSecondsPerKm: duración ÷ distancia', () => {
    expect(calcularRitmoBase([{ type: 'cardio', activity: 'running', date: TODAY, distancia: 5, durationSeconds: 1800 }], TODAY).segundos).toBe(360)
  })
  it('sin historial de ritmo: null', () => {
    expect(calcularRitmoBase([], TODAY)).toEqual({ segundos: null, fuente: null })
  })
})

describe('rangos', () => {
  it('corta base ± 10 s y larga base + 15 a + 45 s, redondeados a 5 s', () => {
    expect(rangoRitmo(403, 'corta')).toEqual({ ritmoMin: 395, ritmoMax: 415 })
    expect(rangoRitmo(403, 'larga')).toEqual({ ritmoMin: 420, ritmoMax: 450 })
    expect(rangoRitmo(401, 'corta')).toEqual({ ritmoMin: 390, ritmoMax: 410 })
  })
  it('sin ritmo base u otro tipo: sin rango', () => {
    expect(rangoRitmo(null, 'corta')).toEqual({ ritmoMin: null, ritmoMax: null })
    expect(rangoRitmo(400, 'competencia')).toEqual({ ritmoMin: null, ritmoMax: null })
  })
  it('texto', () => {
    expect(formatRitmo(390)).toBe('6:30')
    expect(formatRitmo(405)).toBe('6:45')
    expect(ritmoTexto({ ritmoMin: 390, ritmoMax: 410 })).toBe('6:30–6:50 /km')
    expect(ritmoTexto({ ritmoMin: null, ritmoMax: null })).toBe('a ritmo cómodo, que puedas hablar')
  })
})

describe('textos', () => {
  it('términos prohibidos y ejercicios por minutos', () => {
    expect(TERMINOS_PROHIBIDOS).toContain('taper')
    expect(EJERCICIOS_POR_MINUTOS[60]).toBe(6)
  })
})

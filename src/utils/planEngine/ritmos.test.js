import { describe, it, expect } from 'vitest'
import { addDays } from '../weeks'
import { calcularRitmoBase, rangoRitmo, formatRitmo, ritmoTexto } from './ritmos'

const TODAY = '2026-12-15'
const run = (daysAgo, km, pace, extra = {}) => ({ type: 'cardio', activity: 'Running', date: addDays(TODAY, -daysAgo), distancia: km, paceSecondsPerKm: pace, ...extra })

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
  it('sin historial de ritmo: tiempo reciente + 60 s/km', () => {
    expect(calcularRitmoBase([], TODAY, { tiempoReciente: { distancia: '10K', tiempo: '0:50:00' } })).toEqual({ segundos: 360, fuente: 'tiempo_reciente' })
    expect(calcularRitmoBase([], TODAY, { tiempoReciente: { distancia: '21K', tiempo: '2:06:35' } }).segundos).toBe(420)
  })
  it('sin datos: null', () => {
    expect(calcularRitmoBase([], TODAY, { tiempoReciente: null })).toEqual({ segundos: null, fuente: null })
    expect(calcularRitmoBase([], TODAY, { tiempoReciente: { distancia: '5K', tiempo: null } }).segundos).toBe(null)
  })
})

describe('rangos', () => {
  it('corta base ± 10 s y larga base + 15 a + 45 s, redondeados a 5 s', () => {
    expect(rangoRitmo(403, 'corta')).toEqual({ ritmoMin: 395, ritmoMax: 415 })
    expect(rangoRitmo(403, 'larga')).toEqual({ ritmoMin: 420, ritmoMax: 450 })
    expect(rangoRitmo(403, 'practica_21k')).toEqual({ ritmoMin: 420, ritmoMax: 450 })
    expect(rangoRitmo(401, 'corta')).toEqual({ ritmoMin: 390, ritmoMax: 410 })
  })
  it('sin ritmo base, competencia y caminar y trotar: sin rango', () => {
    expect(rangoRitmo(null, 'corta')).toEqual({ ritmoMin: null, ritmoMax: null })
    expect(rangoRitmo(400, 'competencia')).toEqual({ ritmoMin: null, ritmoMax: null })
    expect(rangoRitmo(400, 'caminar_trotar')).toEqual({ ritmoMin: null, ritmoMax: null })
  })
  it('texto', () => {
    expect(formatRitmo(390)).toBe('6:30')
    expect(formatRitmo(405)).toBe('6:45')
    expect(ritmoTexto({ ritmoMin: 390, ritmoMax: 410 })).toBe('6:30–6:50 /km')
    expect(ritmoTexto({ ritmoMin: null, ritmoMax: null })).toBe('a ritmo cómodo, que puedas hablar')
  })
})

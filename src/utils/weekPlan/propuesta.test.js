import { describe, it, expect } from 'vitest'
import { propuestaSemana, repartoSesiones, REPARTO, DIAS_SEMANA } from './propuesta.js'

const cuenta = (semana, t) => Object.values(semana).filter(x => x === t).length
const idx = (d) => DIAS_SEMANA.indexOf(d)
const dias = (semana, t) => DIAS_SEMANA.filter(d => semana[d] === t)
const seguidos = (a, b) => (idx(a) + 1) % 7 === idx(b) || (idx(b) + 1) % 7 === idx(a)

describe('propuestaSemana', () => {
  it('fuerza con 4: Lun Gimnasio · Mar Running · Jue Gimnasio · Sáb Running largo · Dom Extra', () => {
    expect(propuestaSemana('fuerza', 4)).toEqual({
      semana: { lun: 'gimnasio', mar: 'running', mie: 'descanso', jue: 'gimnasio', vie: 'descanso', sab: 'running_largo', dom: 'extra' },
      caminata: {},
    })
    expect(propuestaSemana('fuerza')).toEqual(propuestaSemana('fuerza', 4))
  })

  // Tabla del cuestionario: [G, C] por objetivo y cantidad de días (7 = la fila de 6 + un Extra).
  const TABLA = {
    musculo:     [[1, 0], [2, 0], [3, 0], [3, 1], [4, 1], [4, 2], [4, 2]],
    resistencia: [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [2, 4], [2, 4]],
    fuerza:      [[1, 0], [1, 1], [2, 1], [2, 2], [3, 2], [4, 2], [4, 2]],
    grasa:       [[1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [4, 2], [4, 2]],
    salud:       [[1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [3, 3], [3, 3]],
  }

  for (const objetivo of Object.keys(TABLA)) {
    for (let n = 1; n <= 7; n++) {
      it(`${objetivo} con ${n}: reparto de la tabla, Extra solo con 2+ libres o con 7, y al menos 1 Descanso con 1 a 6`, () => {
        const [G, C] = TABLA[objetivo][n - 1]
        expect(repartoSesiones(objetivo, n)).toEqual({ gimnasio: G, cardio: C })
        const { semana, caminata } = propuestaSemana(objetivo, n)
        expect(cuenta(semana, 'gimnasio')).toBe(G)
        expect(cuenta(semana, 'running_largo')).toBe(C >= 2 ? 1 : 0)
        expect(cuenta(semana, 'running')).toBe(C >= 2 ? C - 1 : C)
        const libres = 7 - G - C
        const extra = n === 7 || libres >= 2 ? 1 : 0
        expect(cuenta(semana, 'extra')).toBe(extra)
        expect(cuenta(semana, 'descanso')).toBe(libres - extra)
        if (n <= 6) expect(cuenta(semana, 'descanso')).toBeGreaterThanOrEqual(1)
        else expect(cuenta(semana, 'descanso')).toBe(0)
        if (C >= 2) {
          expect(semana.sab).toBe('running_largo')
          if (G <= 3) expect(semana.vie).not.toBe('gimnasio') // nunca el día antes del largo
          if (n < 6) expect(semana.vie).not.toBe('extra')
        }
        if (G === 2) { const [a, b] = dias(semana, 'gimnasio'); expect(seguidos(a, b)).toBe(false) }
        if (C === 0) expect(Object.keys(caminata).sort()).toEqual(dias(semana, 'gimnasio').sort())
        else expect(caminata).toEqual({})
      })
    }
  }

  it('REPARTO coincide con la tabla (1 a 6)', () => {
    for (const o of Object.keys(TABLA)) for (let n = 1; n <= 6; n++) expect(REPARTO[o][n]).toEqual(TABLA[o][n - 1])
  })

  it('casos borde del reparto', () => {
    expect(repartoSesiones('fuerza', 9)).toEqual({ gimnasio: 4, cardio: 2 }) // más de 7: la fila de 6
    expect(repartoSesiones('fuerza', 0)).toEqual({ gimnasio: 0, cardio: 0 })
    expect(repartoSesiones('otro', 4)).toEqual({ gimnasio: 2, cardio: 2 }) // objetivo desconocido: salud
  })
  it('con C = 1, el cardio es Running (no largo)', () => {
    const { semana } = propuestaSemana('grasa', 3)
    expect(cuenta(semana, 'running')).toBe(1)
    expect(cuenta(semana, 'running_largo')).toBe(0)
  })

  it('días posibles reducidos: solo usa esos días', () => {
    const posibles = ['mar', 'jue', 'sab']
    const { semana } = propuestaSemana('fuerza', 3, posibles)
    for (const d of DIAS_SEMANA) if (!posibles.includes(d)) expect(semana[d]).toBe('descanso')
    expect(cuenta(semana, 'gimnasio')).toBe(2)
    expect(cuenta(semana, 'running')).toBe(1)
    expect(cuenta(semana, 'extra')).toBe(0) // no queda día libre
  })

  it('sin sábado ni domingo, el largo va al último día posible', () => {
    const { semana } = propuestaSemana('resistencia', 4, ['lun', 'mar', 'mie', 'jue', 'vie'])
    expect(semana.vie).toBe('running_largo')
    expect(semana.sab).toBe('descanso')
    expect(semana.dom).toBe('descanso')
    expect(semana.jue).not.toBe('gimnasio')
  })

  it('sin sábado, el largo va el domingo', () => {
    const { semana } = propuestaSemana('fuerza', 4, ['lun', 'mar', 'mie', 'jue', 'vie', 'dom'])
    expect(semana.dom).toBe('running_largo')
    expect(semana.sab).toBe('descanso')
  })

  it('más sesiones que días posibles: usa todos esos días (con la fila de esa cantidad)', () => {
    const { semana } = propuestaSemana('fuerza', 6, ['lun', 'mie'])
    expect(semana.lun).toBe('gimnasio') // fuerza con 2: 1 Gimnasio + 1 Running
    expect(semana.mie).toBe('running')
    expect(cuenta(semana, 'descanso')).toBe(5)
  })

  it('caminata activada en una semana sin running', () => {
    const { semana, caminata } = propuestaSemana('musculo', 3)
    expect(cuenta(semana, 'running') + cuenta(semana, 'running_largo')).toBe(0)
    expect(caminata).toEqual(Object.fromEntries(dias(semana, 'gimnasio').map(d => [d, true])))
    expect(Object.keys(caminata)).toHaveLength(3)
  })

  it('sin días posibles: todo descanso', () => {
    const { semana, caminata } = propuestaSemana('fuerza', 4, [])
    expect(cuenta(semana, 'descanso')).toBe(7)
    expect(caminata).toEqual({})
  })

  it('evita 3 días seguidos de entrenamiento cuando hay opción', () => {
    for (const objetivo of Object.keys(REPARTO)) for (const n of [2, 3, 4]) {
      const { semana } = propuestaSemana(objetivo, n)
      const e = DIAS_SEMANA.map(d => ['gimnasio', 'running', 'running_largo'].includes(semana[d]))
      expect(e.some((x, i) => x && e[(i + 1) % 7] && e[(i + 2) % 7]), `${objetivo} ${n}`).toBe(false)
    }
  })
})

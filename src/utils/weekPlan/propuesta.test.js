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

  for (const objetivo of Object.keys(REPARTO)) {
    for (const n of [2, 3, 4, 5, 6]) {
      it(`${objetivo} con ${n}: reparto, largo el sábado, un Extra y gimnasios separados`, () => {
        const [G, C] = REPARTO[objetivo][n]
        const { semana, caminata } = propuestaSemana(objetivo, n)
        expect(cuenta(semana, 'gimnasio')).toBe(G)
        expect(cuenta(semana, 'running_largo')).toBe(C >= 2 ? 1 : 0)
        expect(cuenta(semana, 'running')).toBe(C >= 2 ? C - 1 : C)
        expect(cuenta(semana, 'extra')).toBe(1)
        expect(cuenta(semana, 'descanso')).toBe(7 - G - C - 1)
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

  it('reparto de la tabla y casos borde', () => {
    expect(repartoSesiones('musculo', 3)).toEqual({ gimnasio: 3, cardio: 0 })
    expect(repartoSesiones('resistencia', 6)).toEqual({ gimnasio: 2, cardio: 4 })
    expect(repartoSesiones('fuerza', 9)).toEqual({ gimnasio: 3, cardio: 3 })
    expect(repartoSesiones('fuerza', 1)).toEqual({ gimnasio: 1, cardio: 0 })
    expect(repartoSesiones('resistencia', 1)).toEqual({ gimnasio: 0, cardio: 1 })
    expect(repartoSesiones('fuerza', 0)).toEqual({ gimnasio: 0, cardio: 0 })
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

  it('más sesiones que días posibles: usa todos esos días', () => {
    const { semana } = propuestaSemana('fuerza', 6, ['lun', 'mie'])
    expect(semana.lun).toBe('gimnasio')
    expect(semana.mie).toBe('gimnasio')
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

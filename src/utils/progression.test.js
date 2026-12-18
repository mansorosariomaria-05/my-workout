// Progresión en fuerza: la sugerencia se aplica sobre una serie que ya existe (setIndex), nunca agrega una serie.
import { describe, it, expect } from 'vitest'
import { getProgressionAdvice, workingSetsStart, workingPattern, estimateRepsAtWeight, REP_RANGES } from './progression.js'
import { getNextWeight } from './weights.js'
import { selectPreloadSets, addCommonSet } from './progressSet.js'

const S = (...pairs) => ({ date: '2026-12-01', sets: pairs.map(([weight, reps, extra]) => ({ weight, reps, ...extra })) })
const LEARNED = [17, 20, 22.5, 23, 25]
// Hip Thrust: nivel A (rango 6–10), equipo "Barra/Mancuerna" (libre)
const hip = (history, returnState = null, learned = LEARNED) =>
  getProgressionAdvice('glut_01', 'Hip Thrust', 'A', history, learned, 'Barra/Mancuerna', returnState, 'reps')

describe('series de aproximación', () => {
  it('las del principio con peso ≤ 80 % del más alto no son de trabajo', () => {
    expect(workingSetsStart([{ weight: 17 }, { weight: 23 }, { weight: 23 }])).toBe(1)
    expect(workingSetsStart([{ weight: 10 }, { weight: 15 }, { weight: 20 }, { weight: 20 }])).toBe(2) // 10 y 15 ≤ 16
    expect(workingSetsStart([{ weight: 23 }, { weight: 17 }, { weight: 23 }])).toBe(0) // solo cuentan las del principio
    expect(workingSetsStart([{ weight: 0 }, { weight: 0 }])).toBe(0)                   // sin peso no hay aproximación
  })

  it('17·23·23: el 17 no cuenta ni recibe la sugerencia', () => {
    const a = hip([S([17, 5], [23, 10], [23, 10]), S([17, 12], [23, 10], [23, 10])])
    expect(a.workingStart).toBe(1)
    expect(a.suggest).toBe(true)
    expect(a.setIndex).toBe(2)
    expect(a.currentWeight).toBe(23)
  })

  it('forma de las series de trabajo', () => {
    const w = (...ws) => ws.map(weight => ({ weight }))
    expect(workingPattern(w(23, 23, 23))).toBe('fixed')
    expect(workingPattern(w(23, 23, 25))).toBe('ladder')
    expect(workingPattern(w(25, 23, 21))).toBe('mixed')
  })
})

describe('regla 2: series de trabajo con el mismo peso (doble progresión)', () => {
  it('23·23·23 dos sesiones con el promedio en el techo → sugerencia en la 3ª, + peso con reps de Epley', () => {
    const a = hip([S([23, 10], [23, 10], [23, 10]), S([23, 10], [23, 10], [23, 10])])
    const next = getNextWeight(23, LEARNED, 'libre') // 24: el siguiente peso disponible (estándar + aprendidos)
    expect(a.suggest).toBe(true)
    expect(a.pattern).toBe('fixed')
    expect(a.setIndex).toBe(2)
    expect(a.options.weight).toEqual({ weight: next, reps: Math.max(REP_RANGES.A.min, estimateRepsAtWeight(23, 10, next)) })
    expect(a.options.reps).toEqual({ weight: 23, reps: 12 })
    expect(a.options.defaultKey).toBe('weight')
  })

  it('una sola sesión en el techo no alcanza (fuera del modo regreso)', () => {
    const a = hip([S([23, 10], [23, 10], [23, 10]), S([23, 8], [23, 8], [23, 8])])
    expect(a.suggest).toBe(false)
    expect(a.setIndex ?? null).toBeNull()
  })

  it('series sin orden (25·23·21): regla 2 con el promedio y la sugerencia en la última', () => {
    const a = hip([S([25, 10], [23, 10], [21, 10]), S([25, 10], [23, 10], [21, 10])], null, [21, 23, 25])
    expect(a.pattern).toBe('mixed')
    expect(a.suggest).toBe(true)
    expect(a.setIndex).toBe(2)
    expect(a.options.weight.weight).toBeGreaterThan(21)
  })
})

describe('regla 3: escalera en curso', () => {
  it('23·23·25 con la de 25 en 6+ reps → sugerencia en la 2ª: 25 kg con esas reps', () => {
    const a = hip([S([23, 10], [23, 10], [25, 6])])
    expect(a.pattern).toBe('ladder')
    expect(a.suggest).toBe(true)
    expect(a.setIndex).toBe(1)
    expect(a.options.weight).toEqual({ weight: 25, reps: 6 })
    expect(a.options.reps).toEqual({ weight: 23, reps: 12 })
  })

  it('23·23·25 con la de 25 en 5 reps → sin sugerencia (objetivo: el mínimo del rango con 25)', () => {
    const a = hip([S([23, 10], [23, 10], [25, 5])])
    expect(a.suggest).toBe(false)
    expect(a.pattern).toBe('ladder')
    expect(a.ladderWeight).toBe(25)
    expect(a.repsMin).toBe(6)
  })

  it('23·25·25 con las de 25 en 6+ → sugerencia en la 1ª, con las reps más bajas de las de 25', () => {
    const a = hip([S([23, 10], [25, 7], [25, 6])])
    expect(a.setIndex).toBe(0)
    expect(a.options.weight).toEqual({ weight: 25, reps: 6 })
  })

  it('si una de las de 25 no llegó al mínimo, no hay sugerencia', () => {
    expect(hip([S([23, 10], [25, 7], [25, 5])]).suggest).toBe(false)
  })

  it('25·25·25 → vuelve la doble progresión (hacen falta 2 sesiones con el promedio en el techo)', () => {
    const tras = hip([S([25, 10], [25, 10], [25, 10]), S([23, 10], [25, 7], [25, 6])])
    expect(tras.pattern).toBe('fixed')
    expect(tras.suggest).toBe(false)
    const dos = hip([S([25, 10], [25, 10], [25, 10]), S([25, 10], [25, 10], [25, 10])])
    expect(dos.suggest).toBe(true)
    expect(dos.setIndex).toBe(2)
    expect(dos.options.weight.weight).toBeGreaterThan(25)
  })

  it('17·23·23·25 (sesión vieja con isExtra) → se precarga completa y se sugiere subir la 3ª (23 → 25)', () => {
    const last = S([17, 12], [23, 10], [23, 10], [25, 8, { isExtra: true }])
    expect(selectPreloadSets(last.sets)).toHaveLength(4)
    const a = hip([last])
    expect(a.workingStart).toBe(1)
    expect(a.setIndex).toBe(2)
    expect(a.options.weight).toEqual({ weight: 25, reps: 8 })
  })
})

describe('bono por salto, modo regreso y motivo médico', () => {
  // Elevación lateral (nivel C, rango 10–15) con mancuernas chicas: 5 → 6 kg es un salto del 20 % → +2 reps
  const lat = (history, returnState = null) =>
    getProgressionAdvice('hom_02', 'Elevaciones laterales', 'C', history, [4, 5, 6], 'Mancuernas', returnState, 'reps')

  it('mancuernas chicas: con 15 no alcanza; con 17 (techo + 2) sí', () => {
    const con15 = lat([S([5, 15], [5, 15], [5, 15]), S([5, 15], [5, 15], [5, 15])])
    expect(con15.jumpBonus).toBe(2)
    expect(con15.suggest).toBe(false)
    const con17 = lat([S([5, 17], [5, 17], [5, 17]), S([5, 17], [5, 17], [5, 17])])
    expect(con17.suggest).toBe(true)
    expect(con17.setIndex).toBe(2)
    expect(con17.options.weight.weight).toBe(6)
  })

  it('modo regreso: alcanza 1 sesión y el + peso tiene tope en el nivel previo al parate', () => {
    const a = hip([S([20, 10], [20, 10], [20, 10])], { active: true, motivo: 'descanso', preGapLevel: 21 }, [20, 22, 25])
    expect(a.suggest).toBe(true)
    expect(a.useReturnRule).toBe(true)
    expect(a.setIndex).toBe(2)
    expect(a.options.weight.weight).toBe(21)
  })

  it('motivo médico: regla normal de 2 sesiones', () => {
    const lesion = { active: true, motivo: 'lesion', preGapLevel: 30 }
    expect(hip([S([20, 10], [20, 10], [20, 10])], lesion).suggest).toBe(false)
    expect(hip([S([20, 10], [20, 10], [20, 10]), S([20, 10], [20, 10], [20, 10])], lesion).suggest).toBe(true)
  })
})

describe('peso corporal y segundos: sobre la última serie, sin filas nuevas', () => {
  it('peso corporal: + reps sobre la última serie', () => {
    const a = getProgressionAdvice('abs_02', 'Plancha con flexión', 'B', [S([0, 10], [0, 10], [0, 10]), S([0, 10], [0, 10], [0, 10])], [], 'Sin equipamiento', null, 'reps')
    expect(a.suggest).toBe(true)
    expect(a.suggestType).toBe('reps')
    expect(a.setIndex).toBe(2)
    expect(a.options).toEqual({ weight: null, reps: { weight: 0, reps: 12 }, defaultKey: 'reps' })
  })

  it('segundos sin peso: + seg sobre la última serie', () => {
    const a = getProgressionAdvice('cor_01', 'La Plancha', 'D', [S([0, 40], [0, 40], [0, 40])], [], 'Sin equipamiento', null, 'secs')
    expect(a.suggestType).toBe('secs')
    expect(a.setIndex).toBe(2)
    expect(a.options.reps).toEqual({ weight: 0, reps: 45 })
    expect(a.options.weight).toBeNull()
  })

  it('segundos con peso: + peso (vuelve a 30 seg) donde ya existía, sobre la última serie', () => {
    const h = [S([10, 60], [10, 60]), S([10, 60], [10, 60])]
    const a = getProgressionAdvice('cua_07', 'Sentadilla isométrica', 'C', h, [10, 12], 'Pared', null, 'secs')
    expect(a.suggestType).toBe('weight_secs')
    expect(a.setIndex).toBe(1)
    expect(a.options.weight).toEqual({ weight: 12, reps: 30 })
    expect(a.options.defaultKey).toBe('weight')
  })
})

describe('"+ Serie" y la regla de no bajar el peso', () => {
  it('"+ Serie" agrega una copia común de la última (sin verde ni isExtra)', () => {
    const sets = [{ reps: 10, weight: 23 }, { reps: 8, weight: 25, _progress: {}, _opt: 'weight' }]
    expect(addCommonSet(sets)).toEqual([...sets, { reps: 8, weight: 25 }])
    expect(addCommonSet([])).toEqual([{ reps: 10, weight: '' }])
  })

  it('NUNCA sugiere menos peso que la serie que se progresa ni que la anterior en escaleras y series fijas', () => {
    const ws = [0, 5, 10, 17, 20, 23, 25, 40]
    let checked = 0
    for (const a of ws) for (const b of ws) for (const c of ws) for (const reps of [4, 6, 10, 15, 17]) {
      const sess = S([a, reps], [b, reps], [c, reps])
      for (const history of [[sess], [sess, sess]]) for (const rs of [null, { active: true, motivo: 'descanso', preGapLevel: 30 }]) {
        const adv = hip(history, rs, [5, 10, 17, 20, 23, 25, 40])
        if (adv.setIndex == null || !adv.options?.weight) continue
        const sets = history[0].sets
        const target = Number(sets[adv.setIndex].weight) || 0
        expect(adv.options.weight.weight).toBeGreaterThan(target)
        if (adv.setIndex > adv.workingStart) { // también sin orden (25·23·21): nunca por debajo de la anterior
          expect(adv.options.weight.weight).toBeGreaterThanOrEqual(Number(sets[adv.setIndex - 1].weight) || 0)
        }
        expect(adv.options.weight.reps).toBeLessThanOrEqual(Math.max(Number(sets[adv.setIndex].reps), Number(sets[adv.setIndex + 1]?.reps) || 0))
        checked++
      }
    }
    expect(checked).toBeGreaterThan(50)
  })
})

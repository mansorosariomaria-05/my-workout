import { describe, it, expect } from 'vitest'
import { computeDelta, deltaText, DELTA_COLORS } from './delta.js'

const GREEN = '#4ade80'
const CORAL = '#E57373'
const MUTED = '#9090A8'

describe('computeDelta', () => {
  it('sube: verde con ↑; baja: coral con ↓', () => {
    expect(computeDelta(12, 9)).toEqual({ status: 'better', arrow: '↑', diff: 3, color: GREEN })
    expect(computeDelta(9, 12)).toEqual({ status: 'worse', arrow: '↓', diff: -3, color: CORAL })
  })

  it('sin cambio: muted', () => {
    expect(computeDelta(5, 5)).toMatchObject({ status: 'same', color: MUTED })
    expect(computeDelta(5.02, 5)).toMatchObject({ status: 'same' }) // no se vería con 1 decimal
    expect(computeDelta(0, 0)).toMatchObject({ status: 'same' })
  })

  it('lowerIsBetter (ritmo, esfuerzo): si baja es verde, y la flecha sigue indicando que bajó', () => {
    expect(computeDelta(360, 380, { lowerIsBetter: true })).toEqual({ status: 'better', arrow: '↓', diff: -20, color: GREEN })
    expect(computeDelta(7, 6, { lowerIsBetter: true })).toEqual({ status: 'worse', arrow: '↑', diff: 1, color: CORAL })
  })

  it('sin datos previos: gris, nunca infinito ni NaN', () => {
    for (const previous of [null, undefined, NaN, '']) {
      const d = computeDelta(4, previous)
      expect(d).toEqual({ status: 'no-data', arrow: '', diff: null, color: MUTED })
      expect(deltaText(d)).toBe('sin datos previos')
    }
  })

  it('antes 0 y ahora más que 0: "nuevo"', () => {
    const d = computeDelta(3, 0)
    expect(d).toMatchObject({ status: 'new', diff: null, color: DELTA_COLORS.new })
    expect(deltaText(d)).toBe('nuevo')
  })

  it('sin dato actual no hay comparación', () => {
    expect(computeDelta(null, 3)).toBeNull()
    expect(deltaText(null)).toBe('')
  })

  it('texto con el formato de cada métrica y sin signo repetido', () => {
    expect(deltaText(computeDelta(3, 5), (n) => `${n} km`)).toBe('↓ 2 km')
    expect(deltaText(computeDelta(5, 5))).toBe('= igual')
  })
})

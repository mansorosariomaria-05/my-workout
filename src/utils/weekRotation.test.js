import { describe, it, expect } from 'vitest'
import { weekNumber, pickForWeek } from './weekRotation.js'

describe('weekNumber', () => {
  it('es el mismo valor que la fórmula original (semanas desde epoch, mediodía local)', () => {
    const monday = '2026-12-14'
    expect(weekNumber(monday)).toBe(Math.floor(new Date(monday + 'T12:00:00').getTime() / (7 * 86400000)))
  })

  it('sube de a 1 entre lunes consecutivos', () => {
    expect(weekNumber('2026-12-21') - weekNumber('2026-12-14')).toBe(1)
    expect(weekNumber('2027-01-04') - weekNumber('2026-12-28')).toBe(1)
  })
})

describe('pickForWeek', () => {
  const pool = ['a', 'b', 'c']

  it('elige pool[weekNum % length]', () => {
    expect(pickForWeek(pool, 0)).toBe('a')
    expect(pickForWeek(pool, 4)).toBe('b')
    expect(pickForWeek(pool, 2918)).toBe(pool[2918 % 3])
  })

  it('rota de una semana a la siguiente y es estable dentro de la semana', () => {
    const w = weekNumber('2026-12-14')
    expect(pickForWeek(pool, w)).toBe(pickForWeek(pool, w))
    expect(pickForWeek(pool, w + 1)).not.toBe(pickForWeek(pool, w))
  })

  it('pool vacío o ausente → null', () => {
    expect(pickForWeek([], 5)).toBeNull()
    expect(pickForWeek(null, 5)).toBeNull()
  })
})

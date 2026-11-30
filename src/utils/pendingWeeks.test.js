import { describe, it, expect } from 'vitest'
import { getPendingWeeks } from './pendingWeeks.js'

// Hoy: miércoles 2026-03-11 → semana en curso 2026-03-09. Las 4 semanas completas anteriores:
const TODAY = '2026-03-11'
const [W1, W2, W3, W4] = ['2026-02-09', '2026-02-16', '2026-02-23', '2026-03-02']
const CURRENT = '2026-03-09'
const OLD = '2026-01-05' // primer entrenamiento, bien anterior a la ventana

const w = (date, type = 'fuerza') => ({ date, type })
const pending = (workouts, answered) => getPendingWeeks(workouts, answered, TODAY)

describe('getPendingWeeks', () => {
  it('devuelve las semanas vacías de la más vieja a la más nueva', () => {
    expect(pending([w(OLD)])).toEqual([W1, W2, W3, W4])
  })

  it('nunca incluye la semana en curso', () => {
    expect(pending([w(OLD)])).not.toContain(CURRENT)
    // El domingo la semana en curso sigue sin estar completa.
    expect(getPendingWeeks([w(OLD)], {}, '2026-03-15')).not.toContain(CURRENT)
    // El lunes siguiente ya está completa.
    expect(getPendingWeeks([w(OLD)], {}, '2026-03-16')).toContain(CURRENT)
  })

  it('mira como máximo 4 semanas hacia atrás', () => {
    const result = pending([w(OLD)])
    expect(result).toHaveLength(4)
    expect(result[0]).toBe(W1)
    expect(result).not.toContain('2026-02-02')
  })

  it('excluye la semana del primer entrenamiento y las anteriores', () => {
    expect(pending([w('2026-02-18')])).toEqual([W3, W4])
  })

  it('excluye las semanas ya respondidas, sea cual sea el motivo', () => {
    const answered = { [W1]: 'viaje', [W2]: 'otro', [W4]: 'lesion' }
    expect(pending([w(OLD)], answered)).toEqual([W3])
  })

  it('una semana con 1 día no está vacía', () => {
    expect(pending([w(OLD), w('2026-02-18'), w('2026-03-08', 'cardio')])).toEqual([W1, W3])
  })

  it('pausa y descanso no cuentan como entrenamiento; las fechas futuras se ignoran', () => {
    expect(pending([w(OLD), w(W2, 'pausa'), w(W3, 'descanso'), w('2026-03-20')])).toEqual([W1, W2, W3, W4])
  })

  it('sin entrenamientos reales no pregunta nada', () => {
    expect(pending([])).toEqual([])
    expect(pending(undefined, null)).toEqual([])
    expect(pending([w(OLD, 'pausa')])).toEqual([])
  })
})

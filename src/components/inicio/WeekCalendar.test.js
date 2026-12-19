// Días de la semana del Inicio: tilde verde en los días entrenados. Entorno Node: render a HTML.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import WeekCalendar from './WeekCalendar.jsx'

const dias = (workouts) => [...renderToStaticMarkup(h(WeekCalendar, { workouts })).matchAll(/data-dia="(\w+)" aria-label="([^"]+)"/g)].map(m => [m[2], m[1]])

describe('WeekCalendar', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 18, 12)) })
  afterEach(() => vi.useRealTimers())

  it('tilde en los días con fuerza, cardio, clase o tabata, y nada de tipos planificados', () => {
    const r = dias([
      { id: 1, type: 'fuerza', date: '2026-12-14', exercises: [] }, { id: 2, type: 'cardio', date: '2026-12-15' },
      { id: 3, type: 'clase', date: '2026-12-16' }, { id: 4, type: 'tabata', date: '2026-12-17' },
      { id: 5, type: 'descanso', date: '2026-12-18' }, { id: 6, type: 'fuerza', date: '2026-12-11', exercises: [] },
    ])
    expect(r).toHaveLength(7)
    expect(r.map(x => x[1])).toEqual(['entrenado', 'entrenado', 'entrenado', 'entrenado', 'vacio', 'vacio', 'vacio'])
    expect(r[0][0]).toBe('lunes 14 de diciembre: entrenaste')
    expect(r[6][0]).toBe('domingo 20 de diciembre')
  })
  it('verde #40916C y sin tilde cuando no hay entrenamientos', () => {
    expect(renderToStaticMarkup(h(WeekCalendar, { workouts: [{ id: 1, type: 'cardio', date: '2026-12-14' }] }))).toContain('#40916C')
    expect(renderToStaticMarkup(h(WeekCalendar, { workouts: [] }))).not.toContain('#40916C')
  })
})

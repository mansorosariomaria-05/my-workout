// Pruebas de la tarjeta de racha renderizada a HTML (sin navegador).
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import WeeklyStreakCard, { MonthSummaryBack } from './WeeklyStreakCard.jsx'
import { computeMonthSummary } from '../../utils/progressStats.js'
import { TYPE_COLORS } from '../../utils/workoutTypes.js'

const TODAY = '2026-03-14' // día 14: dos semanas transcurridas
const w = (date, type = 'fuerza') => ({ date, type })
const text = (html) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')
const back = (workouts) => renderToStaticMarkup(h(MonthSummaryBack, { month: computeMonthSummary(workouts, TODAY) }))

describe('dorso "Este mes"', () => {
  it('muestra los días por semana con un decimal y los porcentajes con sus colores', () => {
    const html = back([w('2026-03-02'), w('2026-03-03'), w('2026-03-04', 'cardio'), w('2026-03-09', 'clase')])
    expect(text(html)).toContain('|Este mes|')
    expect(text(html)).toContain('2,0 días por semana')
    expect(text(html)).toMatch(/50\s?%\|Fuerza\|25\s?%\|Cardio\|25\s?%\|Clase/)
    for (const type of ['fuerza', 'cardio', 'clase']) expect(html).toContain(TYPE_COLORS[type])
    expect(text(html)).not.toContain('Otros')
  })

  it('sin entrenamientos en el mes muestra el estado vacío', () => {
    const html = back([w('2026-02-20')])
    expect(text(html)).toContain('|Este mes|Todavía no entrenaste este mes|')
    expect(html).not.toContain('días por semana')
  })
})

describe('frente de la tarjeta', () => {
  const front = (current, record) => text(renderToStaticMarkup(h(WeeklyStreakCard, { current, record, back: null })))

  it('mismos textos en las dos pantallas según la racha y el récord', () => {
    expect(front(3, 5)).toContain('semanas seguidas con 3+ días|Récord: 5')
    expect(front(1, 1)).toContain('semana seguida con 3+ días|¡Es tu récord!')
    expect(front(0, 4)).toContain('Esta semana podés empezar una nueva')
  })
})

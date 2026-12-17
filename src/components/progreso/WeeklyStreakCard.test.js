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
  // Los llamadores ya no pasan `record`; se pasa igual para probar que no cambia nada.
  const front = (current, record) => text(renderToStaticMarkup(h(WeeklyStreakCard, { current, record, back: null })))

  it('solo "Racha semanal" y 🔥 con el número, sin texto debajo (racha 0, igual al récord y menor)', () => {
    for (const [current, record] of [[0, 4], [5, 5], [3, 5]]) {
      const t = front(current, record)
      expect(t).toContain(`|Racha semanal|🔥|${current}|`)
      expect(t).not.toContain('con 3+ días')
      expect(t).not.toContain('Récord')
      expect(t).not.toContain('Esta semana podés empezar una nueva')
    }
  })

  it('fuego apagado (gris y poca opacidad) mientras la semana en curso no llega al mínimo; encendido al llegar', () => {
    const html = (encendido) => renderToStaticMarkup(h(WeeklyStreakCard, { current: 2, back: null, encendido }))
    expect(html(false)).toMatch(/grayscale opacity-40" data-fuego="apagado">🔥/)
    expect(html(true)).toContain('data-fuego="encendido"')
    expect(html(true)).not.toContain('grayscale')
    expect(text(html(false))).toBe(text(html(true))) // sin texto nuevo: el número igual
  })
})

// El resumen del período y la tarjeta Fuerza muestran el mismo conteo (renderizado a HTML, sin navegador).
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PeriodResume from './PeriodResume.jsx'
import { computePeriodSummary } from '../../utils/progressView.js'
import { computeStrengthProgress, strengthHeadline } from '../../utils/strengthProgress.js'

const TODAY = '2026-11-12'
const F = (date, kg) => ({
  type: 'fuerza', date,
  exercises: ['a', 'b'].map(id => ({ exerciseId: id, name: id, sets: [{ reps: 10, weight: kg }] })),
})
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('resumen del período: fuerza', () => {
  it('dice "Mejoraste en N ejercicios" con el N de la tarjeta', () => {
    const ws = [F('2026-11-05', 25), F('2026-08-03', 20)]
    const summary = computePeriodSummary(ws, '13w', TODAY, 4)
    const shown = text(renderToStaticMarkup(h(PeriodResume, { period: '13w', report: null, summary })))
    expect(shown).toContain('Mejoraste en 2 ejercicios')
    expect(shown).not.toContain('Subiste peso')
    expect(strengthHeadline(computeStrengthProgress(ws, '13w', TODAY))).toBe('Mejoraste en 2 de 2 ejercicios')
  })
})

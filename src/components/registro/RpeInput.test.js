// Tipo de salida (solo Running) y esfuerzo de la sesión en el paso de detalle de cardio y clase.
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import RpeInput from './RpeInput.jsx'
import CardioFlow from './CardioFlow.jsx'
import ClaseFlow from './ClaseFlow.jsx'
import { normalizeInProgress } from '../../utils/exerciseAliases.js'

const render = (C, props) => renderToStaticMarkup(h(C, { onChange: () => {}, ...props }))

describe('RpeInput', () => {
  it('sin marcar', () => {
    const html = render(RpeInput, { value: null })
    expect(html).toContain('Esfuerzo de la sesión')
    expect(html).toContain('Sin marcar')
    expect(html).not.toContain('aria-pressed="true"')
  })
  it('con valor muestra N/10 y la guía', () => {
    const html = render(RpeInput, { value: 6 })
    expect(html).toContain('6/10')
    expect(html).toContain('Moderado a exigente: hablás con frases cortas')
    expect(html).not.toContain("Muy duro")
  })
  it('es un componente propio: no dice "Cansancio general"', () => {
    expect(render(RpeInput, { value: 3 })).not.toContain('Cansancio')
  })
})

describe('CardioFlow / ClaseFlow', () => {
  it('Running muestra el tipo de salida y el esfuerzo', () => {
    const html = render(CardioFlow, { data: { activity: 'Running', runType: 'larga', rpe: 8 } })
    expect(html).toContain('Tipo de salida')
    ;['Rodaje suave', 'Salida larga', 'Regenerativo', 'Tempo / umbral', 'Intervalos', 'Ritmo de carrera', 'Carrera / competencia']
      .forEach(l => expect(html).toContain(l))
    expect(html).toMatch(/aria-pressed="true"[^>]*>Salida larga</)
    expect(html).toContain('Muy duro: solo palabras sueltas')
  })
  it('otra actividad no muestra el tipo de salida', () => {
    const html = render(CardioFlow, { data: { activity: 'Bici' } })
    expect(html).not.toContain('Tipo de salida')
    expect(html).toContain('Esfuerzo de la sesión')
  })
  it('clase muestra el esfuerzo', () => {
    expect(render(ClaseFlow, { data: { clase: 'HIIT', rpe: 10 } })).toContain('Máximo')
  })
})

describe('borrador', () => {
  it('conserva runType y rpe del detalle al restaurar', () => {
    const draft = { step: 2, type: 'cardio', detail: { activity: 'Running', runType: 'tempo', rpe: 7 }, fatigue: 4 }
    const restored = normalizeInProgress(JSON.parse(JSON.stringify(draft)))
    expect(restored.detail.runType).toBe('tempo')
    expect(restored.detail.rpe).toBe(7)
    expect(restored.fatigue).toBe(4)
  })
})

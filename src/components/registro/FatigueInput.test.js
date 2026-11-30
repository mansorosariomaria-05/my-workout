// El control de cansancio y la tarjeta de sesión renderizados a HTML (sin navegador).
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import FatigueInput from './FatigueInput.jsx'
import { SessionCard } from '../historial/SessionList.jsx'

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const input = (value) => renderToStaticMarkup(h(FatigueInput, { value, onChange: () => {} }))

describe('FatigueInput', () => {
  it('sin marcar: lo dice, es opcional y no hay ningún número elegido', () => {
    const html = input(null)
    expect(text(html)).toContain('Opcional')
    expect(text(html)).toContain('Sin marcar')
    expect(html).not.toContain('aria-pressed="true"')
    expect(text(html)).not.toContain('/10')
    expect(text(html)).not.toContain('Quitar marca')
  })

  it('marcado: muestra el valor, el nivel y cómo volver a sin marcar', () => {
    const html = input(8)
    expect(text(html)).toContain('8/10')
    expect(text(html)).toContain('Nivel Alto')
    expect(text(html)).toContain('Quitar marca')
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1)
  })
})

describe('historial: sesión sin fatiga ni duración', () => {
  const card = (workout) => text(renderToStaticMarkup(h(SessionCard, { workout, hasPR: false })))

  it('no muestra etiqueta de esfuerzo ni ningún cero', () => {
    const t = card({ type: 'clase', date: '2026-11-03', clase: 'HIIT', fatigue: null, duracion: null })
    expect(t).toContain('HIIT')
    expect(t).not.toMatch(/liviana|moderada|alta|min|\b0\b/)
  })

  it('con datos los muestra como antes', () => {
    const t = card({ type: 'clase', date: '2026-11-03', clase: 'HIIT', fatigue: 5, duracion: 60 })
    expect(t).toContain('moderada')
    expect(t).toContain('60 min')
  })
})

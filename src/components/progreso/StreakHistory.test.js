// Pruebas del historial de rachas renderizado a HTML (sin navegador).
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import StreakHistory from './StreakHistory.jsx'

const row = (semanas, inicio, fin, enCurso = false) => ({ semanas, inicio, fin, enCurso })
const ROWS = [
  row(14, '2025-11-03', '2026-02-08'),
  row(9, '2026-03-02', '2026-06-07'),
  row(8, '2026-10-05', '2026-11-29', true),
  row(6, '2026-07-06', '2026-08-16'),
  row(1, '2026-09-07', '2026-09-13'),
]
const render = (rows, message = 'Mensaje') => renderToStaticMarkup(h(StreakHistory, { rows, message }))
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('StreakHistory', () => {
  it('muestra el mensaje, el podio con medallas y la etiqueta "En curso"', () => {
    const t = text(render(ROWS.slice(0, 3)))
    expect(t).toContain('Mensaje')
    expect(t).toMatch(/🥇 14 semanas nov 2025 – feb 2026 🥈 9 semanas mar – jun 2026 🥉 8 semanas oct – nov 2026 En curso/)
    expect(t).not.toContain('Ver todas las rachas')
  })

  it('el resto va en una lista plegada, en el mismo orden', () => {
    const html = render(ROWS)
    expect(html).toContain('<details')
    expect(html).not.toMatch(/<details[^>]*\sopen/)
    expect(text(html)).toMatch(/Ver todas las rachas 4º 6 semanas jul – ago 2026 5º 1 semana sep 2026/)
  })

  it('no muestra cortes ni motivos', () => {
    expect(text(render(ROWS))).not.toMatch(/cortó|motivo|responder|justificad|sin entrenar/i)
  })

  it('con una sola racha muestra un podio de un lugar', () => {
    const html = render(ROWS.slice(0, 1))
    expect(html).toContain('🥇')
    expect(html).not.toContain('🥈')
  })

  it('sin rachas muestra el estado vacío', () => {
    const t = text(render([], null))
    expect(t).toContain('Tu primera racha está por empezar')
    expect(t).not.toContain('🥇')
  })
})

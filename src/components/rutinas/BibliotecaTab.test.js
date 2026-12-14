// La Biblioteca muestra los grupos nuevos y el filtro por tipo (Todos / Fuerza / Pliometría / Movilidad / Corredores).
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('../../services/db', () => ({
  getCustomExercises: vi.fn(() => Promise.resolve([])),
  saveCustomExercise: vi.fn(() => Promise.resolve()),
  deleteCustomExercise: vi.fn(() => Promise.resolve()),
}))
vi.mock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' } }) }))

const { default: BibliotecaTab } = await import('./BibliotecaTab.jsx')

describe('BibliotecaTab', () => {
  const html = renderToStaticMarkup(h(BibliotecaTab, { workouts: [] }))
  it('muestra el filtro por tipo, con "Todos" activo', () => {
    ;['Todos', 'Fuerza', 'Pliometría', 'Movilidad', 'Corredores'].forEach(l => expect(html).toContain(`>${l}</button>`))
    expect(html).toMatch(/aria-pressed="true"[^>]*>Todos</)
  })
  it('lista el grupo Movilidad con sus 11 ejercicios', () => {
    expect(html).toMatch(/>Movilidad<\/span><span class="text-app-muted text-xs">11</)
    expect(html).toMatch(/>Gemelos<\/span><span class="text-app-muted text-xs">8</) // 4 + gem_05, gem_06 + 2 de pliometría
  })
})

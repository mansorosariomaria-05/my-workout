// Configuración sin "Mi perfil" y con el acceso al cuestionario del plan (antes estaba en PlanRender.test.js).
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

describe('ConfigPage', () => {
  it('sin "Mi perfil" y con "Editar respuestas del plan"; "Mis datos" sigue', async () => {
    vi.doMock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' }, profile: { name: 'Ana', objetivo: 'Ganar fuerza' }, settings: {}, updateProfile: vi.fn(), updateSettings: vi.fn() }) }))
    vi.doMock('../../hooks/useWorkouts', () => ({ useWorkouts: () => ({ workouts: [], forceReload: vi.fn() }) }))
    vi.doMock('../../context/WorkoutDraftContext', () => ({ useWorkoutDraft: () => ({ clearDraft: vi.fn() }) }))
    vi.doMock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
    vi.doMock('../../services/auth', () => ({ logout: vi.fn() }))
    vi.doMock('../../services/db', () => ({ saveWorkout: vi.fn() }))
    const { default: ConfigPage } = await import('./ConfigPage.jsx')
    const html = renderToStaticMarkup(h(ConfigPage))
    expect(html).toContain('Mis datos')
    expect(html).toContain('Editar respuestas del plan')
    expect(html).not.toContain('Mi perfil')
    expect(html).not.toContain('Editar perfil')
  })
})

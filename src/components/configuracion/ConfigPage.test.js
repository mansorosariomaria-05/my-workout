// Configuración: "Días por semana" y "Qué evitar" (antes se elegían en el cuestionario del plan).
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

describe('ConfigPage', () => {
  it('días por semana, qué evitar y "Mis datos"; sin plan ni "Mi perfil"', async () => {
    vi.doMock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' }, profile: { name: 'Ana', objetivo: 'Ganar fuerza', diasSemana: 4 }, settings: {}, updateProfile: vi.fn(), updateSettings: vi.fn() }) }))
    vi.doMock('../../hooks/useWorkouts', () => ({ useWorkouts: () => ({ workouts: [], forceReload: vi.fn() }) }))
    vi.doMock('../../context/WorkoutDraftContext', () => ({ useWorkoutDraft: () => ({ clearDraft: vi.fn() }) }))
    vi.doMock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
    vi.doMock('../../services/auth', () => ({ logout: vi.fn() }))
    vi.doMock('../../services/db', () => ({ saveWorkout: vi.fn(), toggleNever: vi.fn() }))
    vi.doMock('../../hooks/useExclusiones', () => ({ useExclusiones: () => ({ estado: 'lista', nunca: ['cua_01'], evitarEspalda: true }) }))
    const { default: ConfigPage } = await import('./ConfigPage.jsx')
    const html = renderToStaticMarkup(h(ConfigPage))
    expect(html).toContain('Mis datos')
    expect(html).toMatch(/aria-pressed="true"[^>]*>4</)
    expect(html).toContain('Evitar peso en la espalda baja')
    expect(html).toContain('Quitar Sentadilla')
    expect(html).not.toContain('Editar mi plan')
    expect(html).not.toContain('Mi perfil')
    expect(html).not.toContain('Editar perfil')
  })
})

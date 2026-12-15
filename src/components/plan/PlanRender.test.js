// Render de la tarjeta "Generar plan" del Inicio, del asistente y de Configuración sin "Mi perfil".
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlanCard from '../inicio/PlanCard.jsx'
import PlanWizard from './PlanWizard.jsx'
import { emptyRespuestas, emptyCarrera, planDoc } from '../../utils/planAnswers.js'

const TODAY = '2026-12-15'
const wizard = (props) => renderToStaticMarkup(h(PlanWizard, { initial: emptyRespuestas(), today: TODAY, onSave: () => {}, onExit: () => {}, ...props }))
const full = {
  ...emptyRespuestas(), objetivoPrincipal: 'carrera', objetivosSecundarios: ['fuerza'], fechaObjetivo: '2027-04-12',
  diasDisponibles: ['mar', 'jue', 'dom'], minutosPorSesion: 60, nivel: 'principiante', equipamiento: 'basico',
  lesiones: { tiene: false, detalle: '' },
  carrera: { ...emptyCarrera(), distancia: '21K', meta: 'terminar', kmSemanaActual: 20, largaActualKm: 12, yaCorrio21k: false, diaLarga: 'dom' },
}

describe('PlanCard (Inicio)', () => {
  it('sin respuestas: "Generar plan"', () => {
    const html = renderToStaticMarkup(h(PlanCard, { plan: null, onOpen: () => {} }))
    expect(html).toContain('Generar plan')
    expect(html).toContain('Contanos tu objetivo y armamos tu semana')
    expect(html).not.toContain('Editar respuestas')
    expect(html).toContain('mx-4')
  })
  it('con respuestas: en preparación + objetivo + "Editar respuestas"', () => {
    const html = renderToStaticMarkup(h(PlanCard, { plan: planDoc({ ...emptyRespuestas(), objetivoPrincipal: 'masa' }), onOpen: () => {} }))
    expect(html).toContain('Tu plan está en preparación')
    expect(html).toContain('Ganar masa muscular')
    expect(html).toContain('Editar respuestas')
    expect(html).not.toContain('Generar plan')
  })
})

describe('PlanWizard', () => {
  it('primer paso: los 9 objetivos y progreso 1 / 9', () => {
    const html = wizard()
    expect(html).toContain('¿Cuál es tu objetivo principal?')
    expect(html).toContain('Volver a entrenar después de una pausa')
    expect(html).toContain('1 / 9')
    expect(html).toContain('Salir')
  })
  it('con carrera las preguntas suben a 13 y la nota de combinación aparece en secundarios', () => {
    expect(wizard({ initial: full })).toContain('1 / 13')
    const html = wizard({ initial: full, startStep: 'objetivosSecundarios' })
    expect(html).toContain('Tu objetivo principal manda; el secundario se suma sin competir con él.')
  })
  it('el día de la larga solo ofrece los días disponibles', () => {
    const html = wizard({ initial: full, startStep: 'diaLarga' })
    expect(html).toContain('>Mar<'); expect(html).toContain('>Dom<')
    expect(html).not.toContain('>Lun<')
  })
  it('la carrera precarga los km del historial', () => {
    const html = wizard({ initial: { ...full, carrera: null }, baseline: { kmSemanaActual: 18.5, largaActualKm: 14 }, startStep: 'carreraVolumen' })
    expect(html).toContain('value="18.5"')
    expect(html).toContain('Calculado con tus carreras de los últimos 30 días.')
  })
  it('revisión: resumen de cada respuesta, "Editar" y guardar habilitado', () => {
    const html = wizard({ initial: full, startStep: 'revision' })
    expect(html).toContain('Revisá tus respuestas')
    expect(html).toContain('Correr una carrera')
    expect(html).toContain('12/04/2027')
    expect(html).toContain('Mar · Jue · Dom')
    expect((html.match(/>Editar</g) ?? []).length).toBe(13)
    expect(html).toMatch(/<button[^>]*>Guardar respuestas<\/button>/)
    expect(html).not.toMatch(/disabled=""[^>]*>Guardar respuestas/)
  })
  it('revisión con errores: guardar deshabilitado', () => {
    const html = wizard({ initial: { ...full, carrera: { ...full.carrera, diaLarga: 'lun' } }, startStep: 'revision' })
    expect(html).toContain('Elegí uno de tus días disponibles.')
    expect(html).toMatch(/disabled=""[^>]*>Guardar respuestas/)
  })
})

describe('ConfigPage', () => {
  it('sin "Mi perfil" y con "Editar respuestas del plan"; "Mis datos" sigue', async () => {
    vi.doMock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' }, profile: { name: 'Ana', objetivo: 'Ganar fuerza' }, settings: {}, updateProfile: vi.fn(), updateSettings: vi.fn() }) }))
    vi.doMock('../../hooks/useWorkouts', () => ({ useWorkouts: () => ({ workouts: [], forceReload: vi.fn() }) }))
    vi.doMock('../../context/WorkoutDraftContext', () => ({ useWorkoutDraft: () => ({ clearDraft: vi.fn() }) }))
    vi.doMock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
    vi.doMock('../../services/auth', () => ({ logout: vi.fn() }))
    vi.doMock('../../services/db', () => ({ saveWorkout: vi.fn() }))
    const { default: ConfigPage } = await import('../configuracion/ConfigPage.jsx')
    const html = renderToStaticMarkup(h(ConfigPage))
    expect(html).toContain('Mis datos')
    expect(html).toContain('Editar respuestas del plan')
    expect(html).not.toContain('Mi perfil')
    expect(html).not.toContain('Editar perfil')
  })
})

// Render de la tarjeta "Generar plan" del Inicio, del asistente y de Configuración sin "Mi perfil".
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlanCard from '../inicio/PlanCard.jsx'
import PlanWizard from './PlanWizard.jsx'
import PlanView from './PlanView.jsx'
import PlazoView from './PlazoView.jsx'
import { generarPlan, planGeneradoDoc } from '../../utils/planEngine/index.js'
import { emptyRespuestas, emptyCarrera, planDoc } from '../../utils/planAnswers.js'

const TODAY = '2026-12-15'
const wizard = (props) => renderToStaticMarkup(h(PlanWizard, { initial: emptyRespuestas(), today: TODAY, onSave: () => {}, onExit: () => {}, ...props }))
const full = {
  ...emptyRespuestas(), objetivoPrincipal: 'carrera', objetivosSecundarios: ['fuerza'], fechaObjetivo: '2027-04-12',
  diasDisponibles: ['mar', 'jue', 'dom'], minutosPorSesion: 60, tipoRutina: 'split', nivel: 'principiante', equipamiento: 'basico',
  lesiones: { tiene: false, detalle: '' },
  carrera: { ...emptyCarrera(), distancia: '21K', meta: 'terminar', kmSemanaActual: 20, largaActualKm: 12, yaCorrio21k: false, diaLarga: 'dom' },
}

const carreraDoc = (opts = {}) => {
  const respuestas = { ...full, carrera: { ...full.carrera, largaActualKm: opts.larga ?? 12 }, fechaObjetivo: opts.fecha ?? '2027-04-11', aceptaRiesgo: !!opts.acepta }
  return { ...planDoc(respuestas), ...planGeneradoDoc(generarPlan({ respuestas, workouts: [], today: TODAY })) }
}

describe('PlanCard (Inicio)', () => {
  const card = (plan, today = TODAY) => renderToStaticMarkup(h(PlanCard, { plan, today, onOpen: () => {} }))
  it('sin respuestas: "Generar plan"', () => {
    const html = card(null)
    expect(html).toContain('Generar plan')
    expect(html).toContain('Contanos tu objetivo y armamos tu semana')
    expect(html).not.toContain('Editar respuestas')
    expect(html).toContain('mx-4')
  })
  it('objetivo sin motor: "llega pronto" + objetivo + "Editar respuestas"', () => {
    const html = card(planDoc({ ...emptyRespuestas(), objetivoPrincipal: 'masa' }))
    expect(html).toContain('El plan para este objetivo llega pronto')
    expect(html).toContain('Ganar masa muscular')
    expect(html).toContain('Editar respuestas')
  })
  it('carrera sin generar todavía: "en preparación"', () => {
    expect(card(planDoc(full))).toContain('Tu plan está en preparación')
  })
  it('plan generado: semana X de Y · fase, resumen y "Ver plan"', () => {
    const doc = carreraDoc()
    const html = card(doc)
    expect(html).toContain(`Semana 1 de ${doc.semanas.length} · Base`)
    expect(html).toMatch(/Larga \d+(,\d)? km · corta \d+(,\d)? km · gimnasio 2/)
    expect(html).toContain('Ver plan')
    expect(html).not.toContain('Plan con riesgo')
  })
  it('con riesgo: indicador discreto', () => {
    expect(card(carreraDoc({ fecha: '2027-01-31', acepta: true }))).toContain('aria-label="Plan con riesgo"')
  })
  it('plazo insuficiente: "Revisá el plazo"', () => {
    const html = card(carreraDoc({ fecha: '2027-01-31' }))
    expect(html).toContain('Revisá el plazo de tu plan')
    expect(html).toContain('Ver opciones')
  })
})

describe('PlanView (/plan)', () => {
  it('factibilidad, semanas, semana actual resaltada y pasadas atenuadas', () => {
    const doc = carreraDoc()
    const html = renderToStaticMarkup(h(PlanView, { plan: doc, today: '2026-12-23', onBack: () => {}, onEditar: () => {} }))
    expect(html).toContain('Tu plan · 21K')
    expect(html).toContain(`${doc.factibilidad.semanasDisponibles}</span> semanas hasta la carrera`)
    expect(html).toContain('Semana 1')
    expect(html).toContain('Semana liviana')
    expect(html).toContain('Bajamos la carga para llegar descansada')
    expect(html).toContain('Semana de la carrera')
    expect(html).toContain('Carrera 21,1 km · el 11/04')
    expect(html).toMatch(/Corrida corta \d+(,\d)? km · a ritmo cómodo, que puedas hablar/)
    expect(html).toMatch(/Corrida larga \d+(,\d)? km/)
    expect(html).toContain('Gimnasio: 2 (pesada) · 1 con la corta después')
    expect(html).not.toMatch(/tempo|intervalos|regenerativo|zona/i)
    expect((html.match(/aria-current="true"/g) ?? []).length).toBe(1)
    expect(html).toMatch(/aria-current="true" class="[^"]*border-app-purple/)
    expect(html).toContain('opacity-50')
    expect(html).not.toContain('Plan con riesgo')
  })
  it('con riesgo muestra el aviso y el pico alcanzable', () => {
    const html = renderToStaticMarkup(h(PlanView, { plan: carreraDoc({ fecha: '2027-01-31', acepta: true }), today: TODAY }))
    expect(html).toContain('Plan con riesgo')
    expect(html).toMatch(/le faltan \d+(,\d)? km a los 18 km recomendados/)
  })
})

describe('PlazoView (/plan/plazo)', () => {
  it('semanas mínimas vs disponibles y las tres opciones', () => {
    const doc = carreraDoc({ fecha: '2027-01-31' })
    const respuestas = { ...doc.respuestas, aceptaRiesgo: true }
    const preview = generarPlan({ respuestas, workouts: [], today: TODAY })
    const html = renderToStaticMarkup(h(PlazoView, { factibilidad: doc.factibilidad, preview }))
    expect(html).toContain(`>${doc.factibilidad.semanasMinimas}</p>`)
    expect(html).toContain('semanas mínimas seguras')
    expect(html).toContain(`>${doc.factibilidad.semanasDisponibles}</p>`)
    expect(html).toContain(`Cambiar la fecha al ${doc.factibilidad.opciones.fechaSugerida.split('-').reverse().join('/')}`)
    expect(html).toContain(`Pasar a ${doc.factibilidad.opciones.distanciaIntermedia}`)
    expect(html).toContain('Seguir igual')
    expect(html).toContain(`va a llegar a ${String(preview.factibilidad.picoKm).replace('.', ',')} km`)
  })
})

describe('PlanWizard', () => {
  it('primer paso: los 9 objetivos y progreso 1 / 10', () => {
    const html = wizard()
    expect(html).toContain('¿Cuál es tu objetivo principal?')
    expect(html).toContain('Volver a entrenar después de una pausa')
    expect(html).toContain('1 / 10')
    expect(html).toContain('Salir')
  })
  it('con carrera las preguntas suben a 14 y la nota de combinación aparece en secundarios', () => {
    expect(wizard({ initial: full })).toContain('1 / 14')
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
    expect((html.match(/>Editar</g) ?? []).length).toBe(14)
    expect(html).toContain('Sesiones de fuerza')
    expect(html).toContain('Dividido')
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

describe('PlanWizard: organización de la fuerza', () => {
  it('pantalla con las tres opciones y su descripción', () => {
    const html = wizard({ initial: full, startStep: 'tipoRutina' })
    expect(html).toContain('¿Cómo te gusta organizar tus sesiones de fuerza?')
    for (const t of ['Cuerpo completo', 'Tren inferior y superior en cada sesión', 'Dividido', 'Algunos días tren inferior y otros superior', 'Me da igual', 'El plan elige según tus días']) expect(html).toContain(t)
    expect(html).toContain('6 / 14')
  })
  it('respuestas viejas sin el campo: la tarjeta del Inicio no cambia', () => {
    const vieja = { ...full }
    delete vieja.tipoRutina
    const doc = { version: 1, respuestas: vieja }
    expect(renderToStaticMarkup(h(PlanCard, { plan: doc, today: TODAY }))).toContain('Tu plan está en preparación')
  })
})

describe('PlanView: ritmos y semanas viejas', () => {
  it('con tiempo reciente muestra el rango de ritmo', () => {
    const respuestas = { ...full, carrera: { ...full.carrera, tiempoReciente: { distancia: '10K', tiempo: '0:50:00' } } }
    const doc = { ...planDoc(respuestas), ...planGeneradoDoc(generarPlan({ respuestas, workouts: [], today: TODAY })) }
    const html = renderToStaticMarkup(h(PlanView, { plan: doc, today: TODAY, onBack: () => {}, onEditar: () => {} }))
    expect(html).toContain('5:50–6:10 /km') // corta: base 6:00 ± 10 s
    expect(html).toContain('6:15–6:45 /km') // larga: base + 15 a + 45 s
  })
  it('semanas pasadas del motor viejo se muestran sin errores', () => {
    const doc = carreraDoc()
    doc.semanas = [{ n: 1, lunes: '2026-12-07', fase: 'base', tipo: 'descarga', kmObjetivo: 15, corridas: [{ tipo: 'tempo', km: 3, zona: 2 }, { tipo: 'larga', km: 8, zona: 1 }], fuerza: { sesiones: 2, enfoque: 'pesada' } }, ...doc.semanas]
    const html = renderToStaticMarkup(h(PlanView, { plan: doc, today: TODAY, onBack: () => {}, onEditar: () => {} }))
    expect(html).toContain('Gimnasio: 2 (pesada)')
    expect(html).toContain('tempo 3 km')
  })
})

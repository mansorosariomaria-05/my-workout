// Render de la tarjeta "Generar plan" del Inicio, del asistente y de Configuración sin "Mi perfil".
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlanCard from '../inicio/PlanCard.jsx'
import PlanWizard from './PlanWizard.jsx'
import PlanView from './PlanView.jsx'
import PlazoView from './PlazoView.jsx'
import { generarPlan, planGeneradoDoc } from '../../utils/planEngine/index.js'
import { TERMINOS_PROHIBIDOS, fechaCorta } from '../../utils/planEngine/textos.js'
import { formatKm } from '../../utils/format.js'
import { addDays } from '../../utils/weeks.js'
import { emptyRespuestas, emptyCarrera, planDoc } from '../../utils/planAnswers.js'

const TODAY = '2026-12-15'
const run = (date, km) => ({ type: 'cardio', activity: 'Running', date, distancia: km })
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
  const card = (plan, today = TODAY, workouts = []) => renderToStaticMarkup(h(PlanCard, { plan, today, workouts, onOpen: () => {} }))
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
  it('plan generado: "Tu plan · Esta semana", avance, próxima sesión y "Ver plan"', () => {
    const doc = carreraDoc()
    const html = card(doc)
    expect(html).toContain('Tu plan · Esta semana')
    expect(html).toContain('0 de 4 hechas')
    expect(html).toContain('Próxima: Gimnasio')
    expect(html).toContain('Ver plan')
    expect(html).not.toContain('Plan con poco tiempo')
  })
  it('la próxima sesión avanza con lo hecho; semana completa', () => {
    const doc = carreraDoc()
    const larga = doc.semanas[0].corridas.find(c => c.tipo === 'larga')
    const w = [{ type: 'fuerza', date: '2026-12-14' }, { type: 'fuerza', date: '2026-12-15' }]
    expect(card(doc, TODAY, w)).toContain('2 de 4 hechas')
    expect(card(doc, TODAY, w)).toContain('Próxima: Corrida corta · ' + formatKm(doc.semanas[0].corridas[0].km))
    const todo = [...w, run('2026-12-16', 5), run('2026-12-20', larga.km)]
    expect(card(doc, TODAY, todo)).toContain('4 de 4 hechas')
    expect(card(doc, TODAY, todo)).toContain('Semana completa')
  })
  it('etiqueta de la semana, chica', () => {
    const doc = carreraDoc()
    const i = doc.semanas.findIndex(s => s.etiqueta === 'liviana')
    expect(card(doc, doc.semanas[i].lunes)).toContain('Semana liviana')
  })
  it('con riesgo: indicador discreto', () => {
    expect(card(carreraDoc({ fecha: '2027-01-31', acepta: true }))).toContain('aria-label="Plan con poco tiempo"')
  })
  it('plazo insuficiente: "Revisá el plazo"', () => {
    const html = card(carreraDoc({ fecha: '2027-01-31' }))
    expect(html).toContain('Revisá el plazo de tu plan')
    expect(html).toContain('Necesitás más semanas para tu media maratón')
    expect(html).toContain('Ver opciones')
  })
})

describe('PlanView (/plan)', () => {
  const view = (plan, today = TODAY, workouts = []) => renderToStaticMarkup(h(PlanView, { plan, today, workouts, onBack: () => {}, onEditar: () => {} }))
  it('encabezado: distancia, semanas que faltan, barra de progreso con hoy y la carrera', () => {
    const html = view(carreraDoc())
    expect(html).toContain('Tu plan · Media maratón')
    expect(html).toContain('Faltan 17 semanas · carrera el 11/04/2027')
    expect(html).toContain('aria-label="Hoy, 15/12; carrera, 11/04"')
    expect(html).toContain('Carrera · 11/04')
    expect(html).not.toContain('21K de práctica')
    expect(html).not.toContain('Plan con poco tiempo')
  })
  it('maratón con 21K de práctica: marca en la barra', () => {
    const respuestas = { ...full, carrera: { ...full.carrera, distancia: '42K', largaActualKm: 12 }, fechaObjetivo: '2027-08-01' }
    const doc = { ...planDoc(respuestas), ...planGeneradoDoc(generarPlan({ respuestas, workouts: [], today: TODAY })) }
    const hito = doc.semanas.find(s => s.etiqueta === 'practica_21k')
    const html = view(doc)
    expect(html).toContain('Tu plan · Maratón')
    expect(html).toContain('21K de práctica · ' + fechaCorta(addDays(hito.lunes, 6)))
  })
  it('con riesgo: aviso en una línea', () => {
    const doc = carreraDoc({ fecha: '2027-01-31', acepta: true })
    expect(view(doc)).toContain('Plan con poco tiempo: tu corrida más larga va a llegar a ' + formatKm(doc.factibilidad.picoKm))
  })
  it('"Esta semana": sesiones con círculos, combinada, sin ritmo, avance y total', () => {
    const doc = carreraDoc()
    const s = doc.semanas[1]
    const [corta, larga] = s.corridas
    const html = view(doc, '2026-12-23', [{ type: 'fuerza', date: '2026-12-22' }, run('2026-12-23', 4)])
    const sec = html.slice(html.indexOf('aria-label="Esta semana"'), html.indexOf('Próximas semanas'))
    expect(sec).toContain('2 de 4 hechas')
    expect(sec).toContain('Rutina dividida · 6 ejercicios + corrida corta después')
    expect(sec).toContain('Corrida corta · ' + formatKm(corta.km))
    expect(sec).toContain('Corrida larga · ' + formatKm(larga.km))
    expect(sec).toContain('a ritmo cómodo, que puedas hablar')
    expect((sec.match(/aria-label="Hecha"/g) ?? []).length).toBe(2)
    expect((sec.match(/aria-label="Pendiente"/g) ?? []).length).toBe(2)
    expect(sec).toContain('Los demás días: descanso · ' + formatKm(corta.km + larga.km) + ' en total')
  })
  it('con ritmo: "entre 5:50 y 6:10 por km"', () => {
    const respuestas = { ...full, carrera: { ...full.carrera, tiempoReciente: { distancia: '10K', tiempo: '0:50:00' } } }
    const doc = { ...planDoc(respuestas), ...planGeneradoDoc(generarPlan({ respuestas, workouts: [], today: TODAY })) }
    const html = view(doc)
    expect(html).toContain('entre 5:50 y 6:10 por km')
    expect(html).toContain('entre 6:15 y 6:45 por km')
  })
  it('próximas semanas: fila con fecha, resumen y etiqueta, plegable con sus sesiones sin círculos', () => {
    const doc = carreraDoc()
    const html = view(doc)
    const s = doc.semanas[1]
    expect(html).toContain('Sem 2 · 21/12')
    expect(html).toContain('2 gimnasio · corta ' + formatKm(s.corridas[0].km) + ' · larga ' + formatKm(s.corridas[1].km))
    const prox = html.slice(html.indexOf('Próximas semanas'))
    expect(prox).toContain('<details')
    expect(prox).not.toContain('<details open')
    expect(prox).toContain('Semana liviana')
    expect(prox).toContain('Bajamos la carga para llegar descansada')
    expect(prox).toContain('Semana de la carrera')
    expect(prox).toContain('Carrera · ' + formatKm(21.1))
    expect(prox).not.toContain('aria-label="Pendiente"')
  })
  it('semanas anteriores: al final, plegadas, con "N de M hechas" (también las del motor viejo)', () => {
    const doc = carreraDoc()
    doc.semanas = [{ n: 0, lunes: '2026-12-07', fase: 'base', tipo: 'descarga', kmObjetivo: 15, corridas: [{ tipo: 'tempo', km: 3, zona: 2 }, { tipo: 'larga', km: 8, zona: 1 }], fuerza: { sesiones: 2, enfoque: 'pesada' } }, ...doc.semanas]
    const html = view(doc, TODAY, [{ type: 'fuerza', date: '2026-12-08' }, run('2026-12-13', 8)])
    const i = html.indexOf('Semanas anteriores')
    expect(i).toBeGreaterThan(html.indexOf('Próximas semanas'))
    expect(html.lastIndexOf('<details', i)).toBeGreaterThan(html.indexOf('Sem 2 ·'))
    const ant = html.slice(i)
    expect(ant).toContain('Sem 0 · 07/12')
    expect(ant).toContain('2 de 4 hechas')
    expect(ant).toContain('Corrida corta · ' + formatKm(3))
    expect(html).not.toContain('<details open')
  })
})

describe('PlazoView (/plan/plazo)', () => {
  it('textos simples y las tres opciones', () => {
    const doc = carreraDoc({ fecha: '2027-01-31' })
    const respuestas = { ...doc.respuestas, aceptaRiesgo: true }
    const preview = generarPlan({ respuestas, workouts: [], today: TODAY })
    const html = renderToStaticMarkup(h(PlazoView, { factibilidad: doc.factibilidad, preview }))
    const f = doc.factibilidad
    expect(html).toContain('Para llegar bien a la media maratón necesitás al menos ' + f.semanasMinimas + ' semanas y faltan ' + f.semanasDisponibles + '.')
    expect(html).toContain('Cambiar la fecha al ' + f.opciones.fechaSugerida.split('-').reverse().join('/'))
    expect(html).toContain('Hacer un 10K en esa fecha')
    expect(html).toContain('Seguir igual (tu corrida más larga va a llegar a ' + formatKm(preview.factibilidad.picoKm) + ')')
  })
  it('maratón: "a la maratón" y "Hacer una media maratón en esa fecha"', () => {
    const respuestas = { ...full, carrera: { ...full.carrera, distancia: '42K', largaActualKm: 10 }, fechaObjetivo: '2027-03-07' }
    const p = generarPlan({ respuestas, workouts: [], today: TODAY })
    const html = renderToStaticMarkup(h(PlazoView, { factibilidad: p.factibilidad, preview: null }))
    expect(html).toContain('Para llegar bien a la maratón necesitás al menos 20 semanas y faltan 12.')
    expect(html).toContain('Hacer una media maratón en esa fecha')
    expect(html).toContain('Cambiar la fecha al 02/05/2027')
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


describe('pantallas del plan: sin términos técnicos', () => {
  const visible = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')
  const L = 'a-záéíóúüñ'
  const prohibido = (texto) => TERMINOS_PROHIBIDOS.filter(t => new RegExp('(^|[^' + L + '])' + t + '([^' + L + ']|$)', 'i').test(texto))
  it('el detector encuentra los términos', () => {
    expect(prohibido('Fase de Base · Taper · zona 2')).toEqual(['base', 'taper', 'fase', 'zona'])
    expect(prohibido('Tiempo · basta · frase')).toEqual([])
  })
  it('/plan, /plan/plazo y la tarjeta del Inicio, en todos sus estados', () => {
    const vista = (plan, today = TODAY, workouts = []) => renderToStaticMarkup(h(PlanView, { plan, today, workouts, onBack: () => {}, onEditar: () => {} }))
    const tarjeta = (plan, today = TODAY) => renderToStaticMarkup(h(PlanCard, { plan, today, workouts: [], onOpen: () => {} }))
    const docs = [
      carreraDoc(), carreraDoc({ fecha: '2027-01-31', acepta: true }), carreraDoc({ larga: 0, fecha: '2027-12-05' }),
      (() => { const r = { ...full, carrera: { ...full.carrera, distancia: '42K', largaActualKm: 12 }, fechaObjetivo: '2027-08-01' }; return { ...planDoc(r), ...planGeneradoDoc(generarPlan({ respuestas: r, workouts: [], today: TODAY })) } })(),
    ]
    const vieja = carreraDoc()
    vieja.semanas = [{ n: 0, lunes: '2026-12-07', fase: 'base', tipo: 'descarga', kmObjetivo: 15, corridas: [{ tipo: 'tempo', km: 3, zona: 2 }, { tipo: 'intervalos', km: 3, zona: 3 }, { tipo: 'larga', km: 8, zona: 1 }], fuerza: { sesiones: 2, enfoque: 'pesada' } }, ...vieja.semanas]
    const pantallas = []
    for (const d of [...docs, vieja]) {
      for (const s of d.semanas) {
        pantallas.push(vista(d, s.lunes))
        pantallas.push(tarjeta(d, s.lunes))
      }
    }
    const plazo = carreraDoc({ fecha: '2027-01-31' })
    pantallas.push(tarjeta(plazo), tarjeta(null), tarjeta(planDoc(full)), tarjeta(carreraDoc(), '2027-06-01'))
    pantallas.push(tarjeta(planDoc({ ...emptyRespuestas(), objetivoPrincipal: 'masa' })))
    pantallas.push(renderToStaticMarkup(h(PlazoView, { factibilidad: plazo.factibilidad, preview: generarPlan({ respuestas: { ...plazo.respuestas, aceptaRiesgo: true }, workouts: [], today: TODAY }) })))
    for (const html of pantallas) expect(prohibido(visible(html))).toEqual([])
    expect(pantallas.length).toBeGreaterThan(100)
  })
})

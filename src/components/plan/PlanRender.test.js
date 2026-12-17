// Render de la tarjeta del plan en el Inicio (PlanCard) y del cuestionario (PlanWizard).
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlanCard from '../inicio/PlanCard.jsx'
import PlanWizard from './PlanWizard.jsx'
import { TERMINOS_PROHIBIDOS } from '../../utils/correr/textos.js'
import { emptyRespuestas, planDoc, initialRespuestas, OBJETIVOS } from '../../utils/planAnswers.js'

const TODAY = '2026-12-15'
const wizard = (props) => renderToStaticMarkup(h(PlanWizard, { initial: emptyRespuestas(), today: TODAY, onSave: () => {}, onExit: () => {}, ...props }))
const card = (plan) => renderToStaticMarkup(h(PlanCard, { plan, onOpen: () => {} }))
const full = {
  ...emptyRespuestas(), objetivoPrincipal: 'fuerza', objetivosSecundarios: ['masa'], fechaObjetivo: '2027-04-12',
  diasDisponibles: ['mar', 'jue', 'dom'], minutosPorSesion: 60, tipoRutina: 'split', nivel: 'principiante', equipamiento: 'basico',
  lesiones: { tiene: false, detalle: '' },
}
// Documento guardado con la rama de carrera eliminada (y los campos del motor viejo).
const viejoCarrera = {
  version: 1, estado: 'generado', motorVersion: 2, semanas: [{ n: 1, lunes: '2026-12-14', corridas: [] }], factibilidad: { riesgo: false },
  respuestas: { ...full, objetivoPrincipal: 'carrera', objetivosSecundarios: ['fuerza', 'carrera'], aceptaRiesgo: true, otrasCarreras: [],
    carrera: { distancia: '21K', meta: 'terminar', kmSemanaActual: 20, largaActualKm: 12, yaCorrio21k: false, diaLarga: 'dom' } },
}

describe('PlanCard (Inicio)', () => {
  it('sin respuestas: "Iniciar plan" · "Contanos tu objetivo y armamos tu semana" · "Empezar"', () => {
    for (const plan of [null, {}, { version: 1, respuestas: emptyRespuestas() }]) {
      const html = card(plan)
      expect(html).toContain('Iniciar plan')
      expect(html).toContain('Contanos tu objetivo y armamos tu semana')
      expect(html).toContain('Empezar')
      expect(html).not.toContain('Editar respuestas')
      expect(html).toContain('mx-4')
    }
  })
  it('con respuestas: "Tu plan" · "Tu semana nueva llega pronto" · "Editar respuestas"', () => {
    const html = card(planDoc(full))
    expect(html).toContain('Tu plan')
    expect(html).toContain('Tu semana nueva llega pronto')
    expect(html).toContain('Editar respuestas')
    expect(html).not.toContain('Empezar')
  })
  it('un plan de carrera viejo (con semanas) se muestra como "con respuestas", sin romper', () => {
    const html = card(viejoCarrera)
    expect(html).toContain('Tu semana nueva llega pronto')
    expect(html).not.toContain('Semana')
    expect(html).not.toContain('Carrera')
  })
  it('respuestas viejas sin tipoRutina: igual "con respuestas"', () => {
    const vieja = { ...full }
    delete vieja.tipoRutina
    expect(card({ version: 1, respuestas: vieja })).toContain('Tu semana nueva llega pronto')
  })
})

describe('PlanWizard', () => {
  it('primer paso: 8 objetivos sin "Correr una carrera" y progreso 1 / 10', () => {
    const html = wizard()
    expect(OBJETIVOS).toHaveLength(8)
    expect(html).toContain('¿Cuál es tu objetivo principal?')
    expect(html).toContain('Volver a entrenar después de una pausa')
    expect(html).not.toContain('Correr una carrera')
    expect(html).toContain('1 / 10')
    expect(html).toContain('Salir')
  })
  it('plazo: fecha objetivo opcional o un horizonte sin fecha', () => {
    const html = wizard({ initial: full, startStep: 'plazo' })
    expect(html).toContain('Fecha objetivo (opcional)')
    expect(html).toContain('O sin fecha, a cuántas semanas')
    expect(html).not.toContain('carrera')
  })
  it('organización de la fuerza: las tres opciones y su descripción', () => {
    const html = wizard({ initial: full, startStep: 'tipoRutina' })
    expect(html).toContain('¿Cómo te gusta organizar tus sesiones de fuerza?')
    for (const t of ['Cuerpo completo', 'Tren inferior y superior en cada sesión', 'Dividido', 'Algunos días tren inferior y otros superior', 'Me da igual', 'El plan elige según tus días']) expect(html).toContain(t)
    expect(html).toContain('6 / 10')
  })
  it('reducir grasa suma el paso de cardio preferido', () => {
    expect(wizard({ initial: { ...full, objetivosSecundarios: ['reducir_grasa'] } })).toContain('1 / 11')
  })
  it('revisión: resumen de cada respuesta, "Editar" y guardar habilitado', () => {
    const html = wizard({ initial: full, startStep: 'revision' })
    expect(html).toContain('Revisá tus respuestas')
    expect(html).toContain('Ganar fuerza')
    expect(html).toContain('12/04/2027')
    expect(html).toContain('Mar · Jue · Dom')
    expect((html.match(/>Editar</g) ?? []).length).toBe(10)
    expect(html).toContain('Sesiones de fuerza')
    expect(html).toContain('Dividido')
    expect(html).toMatch(/<button[^>]*>Guardar respuestas<\/button>/)
    expect(html).not.toMatch(/disabled=""[^>]*>Guardar respuestas/)
  })
  it('revisión con errores: guardar deshabilitado', () => {
    const html = wizard({ initial: { ...full, diasDisponibles: ['mar'] }, startStep: 'revision' })
    expect(html).toContain('Elegí al menos 2 días.')
    expect(html).toMatch(/disabled=""[^>]*>Guardar respuestas/)
  })
  it('objetivo "carrera" guardado: arranca como "Ganar fuerza", sin preguntas de carrera ni errores', () => {
    const html = wizard({ initial: initialRespuestas(viejoCarrera.respuestas), startStep: 'revision' })
    expect(html).toContain('Ganar fuerza')
    expect(html).not.toContain('Correr una carrera')
    expect(html).not.toContain('Carrera')
    expect((html.match(/>Editar</g) ?? []).length).toBe(10)
    expect(html).not.toMatch(/disabled=""[^>]*>Guardar respuestas/)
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
  it('la tarjeta del Inicio en sus dos estados y cada paso del cuestionario', () => {
    const pantallas = [card(null), card(planDoc(full)), card(viejoCarrera)]
    const conGrasa = { ...full, objetivosSecundarios: ['reducir_grasa'], cardioPreferido: ['correr'], lesiones: { tiene: true, detalle: 'rodilla' }, actividadesFijas: [{ dia: 'mar', tipo: 'clase', nombre: 'Yoga', minutos: 60 }] }
    for (const step of ['objetivoPrincipal', 'objetivosSecundarios', 'plazo', 'diasDisponibles', 'minutosPorSesion', 'tipoRutina', 'nivel', 'equipamiento', 'lesiones', 'actividadesFijas', 'cardioPreferido', 'revision']) {
      pantallas.push(wizard({ initial: conGrasa, startStep: step }))
    }
    for (const html of pantallas) expect(prohibido(visible(html))).toEqual([])
  })
})

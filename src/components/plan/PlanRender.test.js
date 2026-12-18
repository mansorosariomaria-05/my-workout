// Render del cuestionario del plan (PlanWizard). La tarjeta del Inicio está en components/inicio/InicioPlan.test.js.
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlanWizard from './PlanWizard.jsx'
import HoyCard from '../inicio/HoyCard.jsx'
import { estadoHoy } from '../../utils/weekPlan/inicioPlan.js'
import { TERMINOS_PROHIBIDOS } from '../../utils/correr/textos.js'
import { emptyRespuestas, planDoc, initialRespuestas, usarSemanaSugerida } from '../../utils/planAnswers.js'

const wizard = (props) => renderToStaticMarkup(h(PlanWizard, { initial: emptyRespuestas(), onSave: () => {}, onExit: () => {}, ...props }))
const full = { ...emptyRespuestas(), objetivo: 'fuerza', ...usarSemanaSugerida({ objetivo: 'fuerza' }), minutos: 60 }
// Respuestas v1 guardadas (con la rama de carrera eliminada y los campos del motor viejo).
const card = (plan) => renderToStaticMarkup(h(HoyCard, { estado: estadoHoy({ plan, lunes: '2026-12-14', hoy: '2026-12-16', workouts: [] }), onIr: () => {} }))
const v1 = {
  objetivoPrincipal: 'carrera', objetivosSecundarios: ['masa'], fechaObjetivo: '2027-04-12', diasDisponibles: ['mar', 'jue', 'dom'],
  minutosPorSesion: 60, tipoRutina: 'split', nivel: 'principiante', equipamiento: 'basico', lesiones: { tiene: true, detalle: 'lumbar' },
  actividadesFijas: [{ dia: 'jue', tipo: 'clase', nombre: 'Hyrox', minutos: 60 }], carrera: { distancia: '21K', diaLarga: 'dom' },
}
const viejoCarrera = { version: 1, estado: 'generado', motorVersion: 2, semanas: [{ n: 1, lunes: '2026-12-14', corridas: [] }], respuestas: v1 }

describe('PlanWizard', () => {
  it('objetivo: 5 opciones y progreso 1 / 6', () => {
    const html = wizard()
    expect(html).toContain('¿Qué querés lograr?')
    for (const t of ['Perder grasa', 'Ganar fuerza sin dejar el cardio', 'Ganar músculo', 'Correr más / tener más aire', 'Estar saludable']) expect(html).toContain(t)
    expect(html).toContain('1 / 6')
    expect(html).toContain('Salir')
  })
  it('semana: los 7 días con sus 6 opciones, precargada con la sugerida y sin "Usar la semana sugerida"', () => {
    const html = wizard({ initial: full, startStep: 'semana' })
    expect(html).toContain('¿Qué querés hacer cada día?')
    expect((html.match(/<select/g) ?? []).length).toBe(7)
    for (const t of ['Gimnasio', 'Running', 'Running largo', 'Clase', 'Extra', 'Descanso']) expect(html).toContain(`>${t}</option>`)
    expect(html).toMatch(/data-dia="lun".*?<option value="gimnasio" selected=""/)
    expect(html).toMatch(/data-dia="sab".*?<option value="running_largo" selected=""/)
    expect((html.match(/\+ Caminata/g) ?? []).length).toBe(2) // un toggle por día de gimnasio
    expect(html).not.toContain('Usar la semana sugerida')
    expect(html).not.toContain('Tus piernas descansan mejor')
  })
  it('semana tocada: "Usar la semana sugerida"; clase con su tipo y "Otra" con texto', () => {
    const r = { ...full, semana: { ...full.semana, mie: 'clase', vie: 'clase' }, clases: { mie: 'Strong', vie: 'Pilates' } }
    const html = wizard({ initial: r, startStep: 'semana' })
    expect(html).toContain('Usar la semana sugerida')
    for (const c of ['Strong', 'HIIT', 'Funcional', 'Hyrox', 'Crossfit', 'Otra']) expect(html).toContain(`>${c}</button>`)
    expect(html).toContain('value="Pilates"')
  })
  it('aviso (no bloquea) con 2 gimnasios seguidos, incluido Dom → Lun', () => {
    for (const s of [{ lun: 'gimnasio', mar: 'gimnasio' }, { dom: 'gimnasio', lun: 'gimnasio' }]) {
      const semana = { lun: 'descanso', mar: 'descanso', mie: 'descanso', jue: 'descanso', vie: 'descanso', sab: 'descanso', dom: 'descanso', ...s }
      const html = wizard({ initial: { ...full, semana, caminata: {} }, startStep: 'semana' })
      expect(html).toContain('Tus piernas descansan mejor con un día en el medio')
      expect(html).not.toMatch(/disabled=""[^>]*>Continuar/)
    }
  })
  it('minutos y evitar', () => {
    const m = wizard({ initial: full, startStep: 'minutos' })
    expect(m).toContain('¿Cuánto dura tu sesión de gimnasio?')
    for (const x of [30, 45, 60, 75, 90]) expect(m).toContain(`${x} min`)
    const e = wizard({ initial: full, startStep: 'evitar', nunca: ['glut_01'] })
    expect(e).toContain('¿Algo que quieras evitar?')
    expect(e).toContain('Peso en la espalda baja')
    expect(e).toContain('Sin kettlebell swing, peso muerto convencional, sentadilla libre, remo con barra, paseo del granjero ni paseo de maleta')
    expect(e).toContain('Ejercicios que no hacés')
    expect(e).toContain('Buscar un ejercicio')
    expect(e).toContain('Hip Thrust')
    expect(e).toContain('✕')
  })
  it('revisión: resumen, 6 "Editar" y guardar habilitado', () => {
    const html = wizard({ initial: { ...full, evitar: { espalda: true } }, startStep: 'revision', nunca: ['glut_01'] })
    expect(html).toContain('Revisá tus respuestas')
    expect(html).toContain('Ganar fuerza sin dejar el cardio')
    expect(html).toContain('Lun: Gimnasio · Mar: Running · Jue: Gimnasio · Sáb: Running largo · Dom: Extra')
    expect(html).toContain('60 min')
    expect(html).toContain('Peso en la espalda baja · Hip Thrust')
    expect((html.match(/>Editar</g) ?? []).length).toBe(6)
    expect(html).toContain('4 días por semana')
    expect(html).toContain('Todo el cuerpo por igual')
    expect(html).not.toMatch(/disabled=""[^>]*>Guardar respuestas/)
  })
  it('revisión con errores: guardar deshabilitado', () => {
    const html = wizard({ initial: { ...full, minutos: null }, startStep: 'revision' })
    expect(html).toContain('Elegí cuánto dura tu sesión.')
    expect(html).toMatch(/disabled=""[^>]*>Guardar respuestas/)
  })
  it('respuestas v1 convertidas: revisión válida', () => {
    const html = wizard({ initial: initialRespuestas(v1), startStep: 'revision' })
    expect(html).toContain('Ganar fuerza sin dejar el cardio')
    expect(html).toContain('Jue: Clase (Hyrox)')
    expect(html).toContain('Dom: Running largo')
    expect(html).toContain('Peso en la espalda baja')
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
  it('la tarjeta Hoy del Inicio y cada paso del cuestionario', () => {
    const pantallas = [card(null), card(planDoc(full)), card(viejoCarrera)]
    const r = { ...full, semana: { ...full.semana, mie: 'clase', mar: 'gimnasio' }, clases: { mie: 'Funcional' }, evitar: { espalda: true } }
    for (const step of ['objetivo', 'dias', 'semana', 'minutos', 'prioridades', 'evitar', 'revision']) pantallas.push(wizard({ initial: r, startStep: step, nunca: ['cua_01'] }))
    for (const html of pantallas) expect(prohibido(visible(html))).toEqual([])
  })
})

describe('PlanWizard: preguntas nuevas', () => {
  it('cantidad de días: 1 a 7 con la ayuda', () => {
    const html = wizard({ initial: full, startStep: 'dias' })
    expect(html).toContain('¿Cuántos días por semana podés entrenar?')
    expect(html).toContain('Cuentan gimnasio, running y clases')
    for (let n = 1; n <= 7; n++) expect(html).toContain(`>${n}</button>`)
    expect(html).toContain('2 / 6')
  })
  it('parte del cuerpo: 7 opciones y "Todo el cuerpo por igual" (excluyente)', () => {
    const html = wizard({ initial: full, startStep: 'prioridades' })
    expect(html).toContain('¿Querés enfocarte en alguna parte del cuerpo?')
    for (const z of ['Glúteos', 'Piernas', 'Espalda', 'Pecho', 'Hombros', 'Brazos', 'Abdomen']) expect(html).toContain(z)
    expect(html).toMatch(/aria-pressed="true"[^>]*>Todo el cuerpo por igual/)
    const dos = wizard({ initial: { ...full, prioridades: ['gluteos', 'piernas'] }, startStep: 'prioridades' })
    expect(dos).toMatch(/aria-pressed="false"[^>]*>Todo el cuerpo por igual/)
    expect((dos.match(/aria-pressed="true"/g) ?? []).length).toBe(2)
    const rev = wizard({ initial: { ...full, prioridades: ['gluteos', 'piernas'] }, startStep: 'revision' })
    expect(rev).toContain('Glúteos · Piernas')
  })
})

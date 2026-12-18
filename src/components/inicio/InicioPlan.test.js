// Render del Inicio alrededor del plan: tarjeta Hoy y anillo "Esta semana". El Plan semanal está en PlanSemanal.test.js.
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import HoyCard from './HoyCard.jsx'
import AnilloSemana from './AnilloSemana.jsx'
import { estadoHoy, anilloSemana } from '../../utils/weekPlan/inicioPlan.js'
import { armarSemanaPlan, idsDeSesion } from '../../utils/weekPlan/semanasPlan.js'
import { addDays } from '../../utils/weeks.js'

const LUNES = '2026-12-14'
const fecha = (i) => addDays(LUNES, i)
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'clase', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: { jue: 'Strong' }, caminata: { mie: true }, minutos: 75, evitar: { espalda: false },
}
const semana = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
const PLAN = { respuestas: RESPUESTAS, semanas: { [LUNES]: semana } }
const PLAN_DESC = { ...PLAN, semanas: { [LUNES]: { ...semana, ediciones: { jue: 'descanso' } } } }
const fuerza = (date) => ({ type: 'fuerza', date, exercises: [] })
const running = (date) => ({ type: 'cardio', activity: 'Running', date })
const clase = (date) => ({ type: 'clase', clase: 'Strong', date })

const hoy = (i, workouts = [], plan = PLAN, onIr = () => {}) =>
  renderToStaticMarkup(h(HoyCard, { estado: estadoHoy({ plan, lunes: LUNES, hoy: fecha(i), workouts }), onIr }))
const texto = (html) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'")

describe('tarjeta Hoy (render)', () => {
  it('sin plan: Iniciar plan · Contanos tu objetivo y armamos tu semana · Empezar', () => {
    const t = texto(hoy(0, [], null))
    expect(t).toContain('Iniciar plan')
    expect(t).toContain('Contanos tu objetivo y armamos tu semana')
    expect(t).toContain('Empezar')
    expect(t).not.toContain('Ver mi semana')
  })
  it('gimnasio: "HOY", "[rutina] · N ejercicios" y Empezar, sin "Versión corta" ni "Ver mi semana"', () => {
    const t = texto(hoy(0))
    expect(t).toContain(`${semana.rutinas.lun.nombre} · ${idsDeSesion(semana.rutinas.lun).length} ejercicios`)
    expect(t).toContain('Empezar')
    for (let i = 0; i < 7; i++) {
      for (const html of [hoy(i), hoy(i, [fuerza(fecha(0))]), hoy(3, [], PLAN_DESC)]) {
        expect(texto(html)).not.toContain('Versión corta')
        expect(texto(html)).not.toContain('Ver mi semana')
      }
    }
    expect(t).not.toContain('Caminata')
    expect(texto(hoy(2, [fuerza(fecha(0))]))).toContain('+ Caminata al final')
  })
  it('running, running largo y clase: Registrar', () => {
    expect(texto(hoy(1, [fuerza(fecha(0))]))).toMatch(/Running.*Registrar/)
    expect(texto(hoy(5, [fuerza(fecha(0)), fuerza(fecha(2)), fuerza(fecha(4))]))).toMatch(/Running largo.*Registrar/)
    expect(texto(hoy(3, [fuerza(fecha(0)), fuerza(fecha(2))]))).toMatch(/Clase · Strong.*Registrar/)
  })
  it('extra: Día extra (opcional) con Gimnasio corto y Running suave', () => {
    const t = texto(hoy(6, [fuerza(fecha(0)), fuerza(fecha(2)), fuerza(fecha(4))]))
    // El día después del running largo no se ofrecen piernas pesadas.
    for (const s of ['Día extra (opcional)', 'Running suave']) expect(t).toContain(s)
    expect(t).not.toContain('Gimnasio corto')
    const sinLargo = { ...PLAN, semanas: { [LUNES]: { ...semana, ediciones: { sab: 'descanso' } } } }
    expect(texto(hoy(6, [fuerza(fecha(0)), fuerza(fecha(2)), fuerza(fecha(4))], sinLargo))).toContain('Gimnasio corto')
  })
  it('descanso, listo y pendiente', () => {
    const desc = texto(hoy(3, [fuerza(fecha(0)), fuerza(fecha(2))], PLAN_DESC))
    expect(desc).toContain('Hoy descansás')
    expect(desc).not.toContain('Empezar')
    const listo = texto(hoy(0, [fuerza(fecha(0))]))
    expect(listo).toContain('¡Listo por hoy! ✓')
    expect(listo).toContain('Próxima: Martes · Running')
    const pend = texto(hoy(3, [fuerza(fecha(0))], PLAN_DESC))
    expect(pend).toContain(`Te quedó pendiente ${semana.rutinas.mie.nombre} del miércoles`)
    expect(pend).toContain('Hacerla hoy')
  })
})

describe('anillo Esta semana (render)', () => {
  const streakCard = { current: 2, ranking: [], total: 3 }
  const todo = [fuerza(fecha(0)), running(fecha(1)), fuerza(fecha(2)), clase(fecha(3)), fuerza(fecha(4)), running(fecha(5))]
  const anillo = (workouts, plan = PLAN, extra = {}) =>
    renderToStaticMarkup(h(AnilloSemana, { anillo: anilloSemana({ plan, lunes: LUNES, workouts, ...extra }), streakCard }))
  it('con plan: hechas / planificadas', () => {
    const t = texto(anillo(todo.slice(0, 2)))
    expect(t).toContain('2/6')
    expect(t).toContain('sesiones')
    expect(t).not.toContain('🏅')
  })
  it('completo: número dorado con 🏅; con la extra, ⭐', () => {
    const html = anillo(todo)
    expect(html).toContain('data-anillo="dorado"')
    expect(html).toContain('#F5C842')
    expect(html).toContain('🏅')
    expect(html).not.toContain('⭐')
    expect(anillo([...todo, running(fecha(6))])).toContain('🏅 ⭐')
  })
  it('sin plan: días entrenados, como antes; la racha sigue igual', () => {
    const html = anillo([], null, { diasEntrenados: 3, objetivo: 3 })
    expect(texto(html)).toContain('días')
    expect(html).toContain('¡Semana óptima! ✅')
    expect(html).toContain('Racha')
  })
})

vi.restoreAllMocks()

describe('tarjeta Hoy: listos para subir', () => {
  const ids = idsDeSesion(semana.rutinas.lun)
  // Dos sesiones con todas las series bien arriba del objetivo: los ejercicios con peso quedan listos para subir.
  const ses = (date, extra = {}) => ({ type: 'fuerza', date, exercises: ids.map(exerciseId => ({ exerciseId, sets: [1, 2, 3].map(() => ({ weight: 20, reps: 20 })) })), ...extra })
  it('"Hoy podés subir peso en N ejercicios" en la sesión de gimnasio de hoy', () => {
    const e = estadoHoy({ plan: PLAN, lunes: LUNES, hoy: fecha(0), workouts: [ses('2026-12-11'), ses('2026-12-08')] })
    expect(e.subirPeso).toBeGreaterThan(0)
    expect(texto(hoy(0, [ses('2026-12-11'), ses('2026-12-08')]))).toContain(`Hoy podés subir peso en ${e.subirPeso} ejercicio`)
  })
  it('sin historial o con la última sesión muy exigente (9-10), no aparece', () => {
    expect(texto(hoy(0))).not.toContain('podés subir peso')
    expect(texto(hoy(0, [ses('2026-12-11', { rpe: 10 }), ses('2026-12-08')]))).not.toContain('podés subir peso')
  })
})
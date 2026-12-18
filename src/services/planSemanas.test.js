// Armado automático y guardado de las semanas del plan (planSync + savePlanSemanas), con Firestore simulado.
import { describe, it, expect, vi, beforeEach } from 'vitest'

const { setDoc } = vi.hoisted(() => ({ setDoc: vi.fn(async () => {}) }))
vi.mock('../firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'), setDoc, getDoc: vi.fn(), updateDoc: vi.fn(), collection: vi.fn(), addDoc: vi.fn(),
  getDocs: vi.fn(), query: vi.fn(), orderBy: vi.fn(), limit: vi.fn(), deleteDoc: vi.fn(), serverTimestamp: () => 'TS',
  Timestamp: { fromDate: vi.fn() }, deleteField: () => 'BORRAR',
}))

import {
  semanaNueva, asegurarSemana, semanaRehecha, rehacerSemana, semanaConEdicion, guardarEdicionDia, semanaConReglas, asegurarReglas,
  guardarRespuestas, inicioAlGuardar, planConInicio, asegurarInicio,
} from './planSync'
import { addDays } from '../utils/weeks'

const LUNES = '2026-12-14'
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: {}, caminata: { vie: true }, minutos: 60, evitar: { espalda: false },
}
const PLAN = { version: 2, respuestas: RESPUESTAS }

beforeEach(() => setDoc.mockClear())

describe('armado automático', () => {
  it('sin respuestas no hace nada', () => {
    expect(semanaNueva({ plan: { version: 2 }, lunes: LUNES })).toBeNull()
    expect(semanaNueva({ plan: null, lunes: LUNES })).toBeNull()
  })

  it('arma la semana de este lunes y el bloque; las respuestas quedan', () => {
    const p = semanaNueva({ plan: PLAN, lunes: LUNES })
    expect(p.respuestas).toEqual(RESPUESTAS)
    expect(Object.keys(p.semanas)).toEqual([LUNES])
    expect(Object.keys(p.semanas[LUNES].rutinas)).toEqual(['lun', 'mie', 'vie'])
    expect(p.bloque.numero).toBe(1)
    expect(Object.keys(p.bloque.ejercicios).length).toBeGreaterThan(0)
  })

  it('si la semana ya existe no la rehace (recargar no cambia nada)', () => {
    const p = semanaNueva({ plan: PLAN, lunes: LUNES })
    expect(semanaNueva({ plan: p, lunes: LUNES })).toBeNull()
  })

  it('usa el bloque: la semana siguiente repite los ejercicios del mismo foco', () => {
    const p1 = semanaNueva({ plan: PLAN, lunes: LUNES })
    const lunes2 = addDays(LUNES, 7)
    const p2 = semanaNueva({ plan: p1, lunes: lunes2 })
    for (const d of ['lun', 'mie', 'vie']) {
      const a = p1.semanas[LUNES].rutinas[d]; const b = p2.semanas[lunes2].rutinas[d]
      if (a.foco === b.foco) expect(b.ids).toEqual(a.ids)
    }
  })

  it('se guardan solo las últimas 8 semanas', () => {
    let p = PLAN
    for (let i = 0; i < 10; i++) p = semanaNueva({ plan: p, lunes: addDays(LUNES, 7 * i) })
    expect(Object.keys(p.semanas)).toHaveLength(8)
    expect(Object.keys(p.semanas)[0]).toBe(addDays(LUNES, 14))
  })

  it('escribe solo semanas y bloque, reemplazándolos enteros (mergeFields)', async () => {
    const p = await asegurarSemana({ neverIds: [], uid: 'u1', plan: PLAN, lunes: LUNES })
    const [ref, data, opts] = setDoc.mock.calls.at(-1)
    expect(ref).toBe('users/u1/data/plan')
    expect(Object.keys(data).sort()).toEqual(['bloque', 'semanas'])
    expect(opts).toEqual({ mergeFields: ['semanas', 'bloque'] })
    expect(data.semanas).toEqual(p.semanas)
    setDoc.mockClear()
    expect(await asegurarSemana({ neverIds: [], uid: 'u1', plan: p, lunes: LUNES })).toBeNull()
    expect(setDoc).not.toHaveBeenCalled()
  })

  it('un campo semanas viejo (plan de carrera) se reemplaza', () => {
    const p = semanaNueva({ plan: { ...PLAN, semanas: [{ numero: 1 }] }, lunes: LUNES })
    expect(Object.keys(p.semanas)).toEqual([LUNES])
  })
})

describe('editar respuestas: la semana se rehace desde hoy', () => {
  it('días pasados y días entrenados quedan; los demás siguen las respuestas nuevas', async () => {
    const p1 = semanaNueva({ plan: PLAN, lunes: LUNES })
    const nuevas = { ...RESPUESTAS, semana: { ...RESPUESTAS.semana, lun: 'running', jue: 'gimnasio', vie: 'clase' }, clases: { vie: 'Yoga' } }
    const hoy = addDays(LUNES, 2)
    const workouts = [{ type: 'fuerza', date: addDays(LUNES, 4) }]
    const p2 = semanaRehecha({ plan: { ...p1, respuestas: nuevas }, lunes: LUNES, hoy, workouts })
    const s = p2.semanas[LUNES]
    expect(s.dias[0].tipo).toBe('gimnasio') // lunes: pasado
    expect(s.rutinas.lun).toEqual(p1.semanas[LUNES].rutinas.lun)
    expect(s.dias[3].tipo).toBe('gimnasio') // jueves: nuevo
    expect(s.rutinas.jue).toBeTruthy()
    expect(s.dias[4].tipo).toBe('gimnasio') // viernes: ya entrenado
    expect(s.origen).toBe('editada')
    await rehacerSemana({ neverIds: [], uid: 'u1', plan: { ...p1, respuestas: nuevas }, lunes: LUNES, hoy, workouts })
    expect(setDoc.mock.calls.at(-1)[2]).toEqual({ mergeFields: ['semanas', 'bloque'] })
  })

  it('sin semana guardada la arma entera', () => {
    expect(semanaRehecha({ plan: PLAN, lunes: LUNES, hoy: LUNES }).semanas[LUNES].dias).toHaveLength(7)
  })
})

describe('cambiar un día', () => {
  it('guarda la edición solo en esta semana; respuestas sin cambios', async () => {
    const p1 = semanaNueva({ plan: PLAN, lunes: LUNES })
    const p2 = semanaConEdicion({ plan: p1, lunes: LUNES, dia: 'jue', tipo: 'gimnasio' })
    expect(p2.semanas[LUNES].ediciones).toEqual({ jue: 'gimnasio' })
    expect(p2.semanas[LUNES].rutinas.jue.ids.length).toBeGreaterThan(0)
    expect(p2.respuestas).toEqual(RESPUESTAS)
    expect(semanaConEdicion({ plan: PLAN, lunes: LUNES, dia: 'jue', tipo: 'gimnasio' })).toBeNull()
    await guardarEdicionDia({ neverIds: [], uid: 'u1', plan: p1, lunes: LUNES, dia: 'lun', tipo: 'descanso' })
    expect(setDoc.mock.calls.at(-1)[1].semanas[LUNES].ediciones).toEqual({ lun: 'descanso' })
  })
})

describe('semana guardada con reglas viejas', () => {
  it('se rearma una vez desde hoy (sin tocar lo entrenado) y se guarda; después no hace nada', async () => {
    const p1 = semanaNueva({ plan: PLAN, lunes: LUNES })
    const vieja = { ...p1, semanas: { [LUNES]: { ...p1.semanas[LUNES], reglas: undefined } } }
    const workouts = [{ type: 'fuerza', date: LUNES }]
    const hoy = addDays(LUNES, 1)
    const p2 = semanaConReglas({ plan: vieja, lunes: LUNES, hoy, workouts })
    expect(p2.semanas[LUNES].reglas).toBe(4)
    expect(p2.semanas[LUNES].rutinas.lun).toEqual(p1.semanas[LUNES].rutinas.lun)
    expect(semanaConReglas({ plan: p2, lunes: LUNES, hoy, workouts })).toBeNull()
    await asegurarReglas({ neverIds: [], uid: 'u1', plan: vieja, lunes: LUNES, hoy, workouts })
    expect(setDoc).toHaveBeenCalledTimes(1)
    expect(await asegurarReglas({ neverIds: [], uid: 'u1', plan: p2, lunes: LUNES, hoy, workouts })).toBeNull()
  })

  it('el armado automático asigna los focos desde hoy (el lunes que pasó sin entrenar no cuenta)', () => {
    const p = semanaNueva({ plan: PLAN, lunes: LUNES, hoy: addDays(LUNES, 2) }) // miércoles: el lunes ya pasó
    const r = p.semanas[LUNES].rutinas
    expect(Object.keys(r)).toEqual(['mie', 'vie'])
    expect(new Set(['mie', 'vie'].map(d => r[d].foco)).size).toBe(2)
  })
})

describe('inicio del plan (data/plan.inicio)', () => {
  it('la primera vez que se guarda el cuestionario es hoy; editar el plan después no lo cambia', async () => {
    const p1 = await guardarRespuestas({ uid: 'u1', respuestas: RESPUESTAS, previo: null, hoy: '2026-12-17' })
    expect(p1.inicio).toBe('2026-12-17')
    expect(setDoc.mock.calls.at(-1)[1].inicio).toBe('2026-12-17')
    const p2 = await guardarRespuestas({ uid: 'u1', respuestas: { ...RESPUESTAS, minutos: 45 }, previo: p1, hoy: '2026-12-24' })
    expect(p2.inicio).toBe('2026-12-17')
    expect(setDoc.mock.calls.at(-1)[1]).not.toHaveProperty('inicio')
    expect(inicioAlGuardar(p1, '2026-12-30')).toBeNull()
  })

  it('plan viejo sin inicio: se guarda el derivado una vez (y al editar, el derivado y no hoy)', async () => {
    const viejo = { ...PLAN, actualizadoEl: { seconds: Date.UTC(2026, 11, 16, 15) / 1000 } }
    expect(inicioAlGuardar(viejo, '2026-12-30')).toBe('2026-12-16')
    expect(planConInicio(viejo).inicio).toBe('2026-12-16')
    expect(planConInicio({ ...viejo, inicio: '2026-12-10' })).toBeNull()
    setDoc.mockClear()
    const p = await asegurarInicio({ uid: 'u1', plan: viejo })
    expect(p.inicio).toBe('2026-12-16')
    expect(setDoc.mock.calls[0][1]).toEqual({ inicio: '2026-12-16' })
    expect(setDoc.mock.calls[0][2]).toEqual({ mergeFields: ['inicio'] })
  })

  it('la semana del inicio se arma sin los días anteriores (sin rutina ni sesión)', () => {
    const p = semanaNueva({ plan: { ...PLAN, inicio: '2026-12-17' }, lunes: LUNES, hoy: '2026-12-17' })
    const s = p.semanas[LUNES]
    expect(s.dias.slice(0, 3).every(d => d.antesDelPlan && !d.sesion)).toBe(true)
    expect(Object.keys(s.rutinas)).toEqual(['vie'])
  })

  it('"Solo esta semana" no cambia un día anterior al inicio', () => {
    const p1 = semanaNueva({ plan: { ...PLAN, inicio: '2026-12-17' }, lunes: LUNES, hoy: '2026-12-17' })
    const p2 = semanaConEdicion({ plan: p1, lunes: LUNES, dia: 'mar', tipo: 'gimnasio', hoy: '2026-12-17' })
    expect(p2.semanas[LUNES]).toEqual(p1.semanas[LUNES])
  })
})

it('no genera ni escribe si falta una lista confiable de exclusiones', async () => {
  for (const accion of [asegurarSemana, asegurarReglas, rehacerSemana, guardarEdicionDia]) {
    for (const neverIds of [null, undefined, [null]]) {
      await expect(accion({ uid: 'u1', lunes: LUNES, plan: PLAN, neverIds })).rejects.toThrow('ejercicios que evitás')
    }
  }
  expect(setDoc).not.toHaveBeenCalled()
})

it('actualización manual conserva ediciones, días hechos y semanas cerradas', () => {
  const plan = semanaNueva({ plan: PLAN, lunes: LUNES })
  const anterior = '2026-12-07'
  const semana = plan.semanas[LUNES]
  plan.semanas[anterior] = structuredClone(semana)
  semana.ediciones = { sab: 'descanso' }
  semana.rutinas.mie = { ids: [] }
  const copia = structuredClone(plan)
  const nuevo = semanaRehecha({ plan, lunes: LUNES, hoy: '2026-12-16', neverIds: [], conservarEdiciones: true,
    workouts: [{ date: LUNES, type: 'fuerza', exercises: [] }] })
  expect(nuevo.semanas[LUNES].ediciones.sab).toBe('descanso')
  expect(nuevo.semanas[LUNES].rutinas.lun).toEqual(semana.rutinas.lun)
  expect(nuevo.semanas[LUNES].rutinas.mie.ids.length).toBeGreaterThan(0)
  expect(nuevo.semanas[anterior]).toEqual(copia.semanas[anterior])
  expect(plan).toEqual(copia)
  expect(setDoc).not.toHaveBeenCalled()
})

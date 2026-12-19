// "Qué evitar" (Configuración) en la sugerencia del día, la alternativa de fuerza, la rutina de regreso y sus cachés.
import { describe, it, expect } from 'vitest'
import { computeDailySuggestion, computeStrengthAlternative, getCachedDailySuggestion, getCachedStrengthAlternative } from './dailySuggestion.js'
import { CARGA_LUMBAR_IDS } from './routineGenerator.js'
import { builtinRoutines } from '../data/routines.js'
import { exercises } from '../data/exercises.js'

const HOY = '2026-11-11'
const S = (date, ...muscleGroups) => ({ type: 'fuerza', date, muscleGroups, exercises: [] })
const idsDe = (s) => s.generatedIds ?? builtinRoutines.find(r => r.id === s.routineId)?.exercises.map(e => e.id) ?? []
const escenarios = [[], [S('2026-11-06', 'Espalda')], [S('2026-11-09', 'Glúteos', 'Espalda')], [S('2026-10-15', 'Espalda')], [S('2026-11-10', 'Pecho', 'Cuádriceps')]]
const memoria = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m } }

describe('lo excluido nunca se sugiere', () => {
  it('ni con "Ejercicios que no hacés" ni con "Peso en la espalda baja"', () => {
    for (const workouts of escenarios) for (let i = 0; i < 15; i++) {
      const base = computeDailySuggestion({ workouts, today: HOY })
      const neverIds = idsDe(base).slice(0, 3)
      for (const f of [computeDailySuggestion, computeStrengthAlternative]) {
        const ids = idsDe(f({ workouts, today: HOY, neverIds, evitarEspalda: true }))
        expect(ids.filter(id => neverIds.includes(id) || CARGA_LUMBAR_IDS.includes(id))).toEqual([])
        expect(ids.length).toBeGreaterThan(0)
      }
    }
  })
  it('una prearmada con un ejercicio excluido se cambia por una rutina generada', () => {
    const workouts = [S('2026-11-06', 'Espalda')]
    const pre = computeStrengthAlternative({ workouts, today: HOY })
    expect(pre.routineId).toBe('rutina-empuje-horizontal')
    expect(computeStrengthAlternative({ workouts, today: HOY, neverIds: [idsDe(pre)[0]] }).routineId).not.toBe(pre.routineId)
  })
  it('con todo excluido no propone una rutina vacía', () => {
    const r = computeDailySuggestion({ workouts: [], today: HOY, neverIds: exercises.map(e => e.id) })
    expect(r.type).toBe('descanso')
  })
})

describe('caché del día', () => {
  it('se mantiene en el día y se recalcula si cambian lo excluido, los días por semana, "Hoy no" o los entrenamientos', () => {
    const storage = memoria()
    const p = { uid: 'u', workouts: [S('2026-11-09', 'Glúteos', 'Espalda')], profile: null, today: HOY, storage }
    const a = getCachedDailySuggestion(p)
    const clave = () => JSON.parse(storage.getItem('daily_suggestion_u')).clave
    const k = clave()
    expect(getCachedDailySuggestion(p)).toEqual(a)
    for (const cambio of [{ neverIds: ['cua_01'] }, { evitarEspalda: true }, { profile: { diasSemana: 5 } }, { skipReturn: true }, { workouts: [] }, { today: '2026-11-12' }]) {
      getCachedDailySuggestion({ ...p, ...cambio })
      expect(clave()).not.toBe(k)
    }
  })
  it('sin la lista confirmada (guardar: false) no guarda nada; un caché roto o de la versión vieja se ignora', () => {
    const storage = memoria()
    const p = { uid: 'u', workouts: [], profile: null, today: HOY, storage }
    getCachedDailySuggestion({ ...p, guardar: false })
    getCachedStrengthAlternative({ ...p, guardar: false })
    expect(storage.m.size).toBe(0)
    for (const roto of ['{', '{"date":"2026-11-11","realCount":0,"suggestion":{"type":"cardio"}}']) {
      storage.setItem('daily_suggestion_u', roto)
      expect(getCachedDailySuggestion(p).type).toBe('fuerza')
    }
  })
})

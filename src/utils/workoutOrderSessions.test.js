// "Última sesión" con dos o más sesiones el mismo día: precarga, doble progresión, mejoras y lista compuesta.
import { describe, it, expect, beforeEach } from 'vitest'
import { exerciseSessions } from './workoutOrder.js'
import { getProgressionAdvice } from './progression.js'
import { detectImprovements } from './prUtils.js'
import { composeWorkoutList } from './workoutSave.js'
import { saveDraft } from './draftQueue.js'

const ts = (ms) => ({ seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6, toMillis: () => ms })
const F = (id, date, createdAt, weight, reps, extra = {}) => ({
  id, type: 'fuerza', date, fatigue: null, ...(createdAt != null ? { createdAt } : {}), ...extra,
  exercises: [{ exerciseId: 'glut_01', name: 'Hip Thrust', sets: [{ weight, reps }, { weight, reps }, { weight, reps }] }],
})

// Día 1: 20 kg x 12. Día 2 a la mañana: 20 kg x 12. Día 2 a la tarde (la más nueva): 22,5 kg x 6.
const day1 = F('d1', '2026-12-08', ts(Date.UTC(2026, 11, 8, 10)), 20, 12)
const morning = F('m', '2026-12-10', ts(Date.UTC(2026, 11, 10, 9)), 20, 12)
const afternoon = F('t', '2026-12-10', ts(Date.UTC(2026, 11, 10, 19)), 22.5, 6)

describe('precarga y progresión con dos sesiones el mismo día', () => {
  it('la precarga toma la más nueva aunque la lista venga en otro orden', () => {
    for (const list of [[morning, afternoon, day1], [afternoon, morning, day1], [day1, morning, afternoon]]) {
      const s = exerciseSessions(list, 'glut_01', 5)
      expect(s[0].sets[0].weight).toBe(22.5)
      expect(s[1].sets[0].weight).toBe(20)
      expect(s.map(x => x.date)).toEqual(['2026-12-10', '2026-12-10', '2026-12-08'])
    }
  })
  it('la doble progresión compara las 2 más nuevas (tarde y mañana), no mañana y día 1', () => {
    const history = exerciseSessions([morning, afternoon, day1], 'glut_01', 5)
    const advice = getProgressionAdvice('glut_01', 'Hip Thrust', 'A', history, [20, 22.5], 'Barra/Mancuerna')
    expect(advice.hasHistory).toBe(true)
    expect(advice.suggest).toBe(false) // la última fue 22,5 x 6: todavía no toca subir
    // Con el orden viejo (la mañana como "última") habría sugerido subir: 20 x 12 dos veces seguidas.
    const wrong = getProgressionAdvice('glut_01', 'Hip Thrust', 'A', [history[1], history[2]], [20, 22.5], 'Barra/Mancuerna')
    expect(wrong.suggest).toBe(true)
  })
  it('uno con createdAt y otro sin él: el que tiene el dato cuenta como el más nuevo', () => {
    const sin = F('sin', '2026-12-10', null, 15, 10)
    const con = F('con', '2026-12-10', ts(Date.UTC(2026, 11, 10, 8)), 25, 10)
    expect(exerciseSessions([sin, con], 'glut_01')[0].sets[0].weight).toBe(25)
    expect(exerciseSessions([con, sin], 'glut_01')[0].sets[0].weight).toBe(25)
  })
  it('createdAt leído del caché serializado', () => {
    const cached = JSON.parse(JSON.stringify([morning, afternoon, day1]))
    expect(exerciseSessions(cached, 'glut_01')[0].sets[0].weight).toBe(22.5)
  })
  it('detectImprovements compara contra la más nueva del día', () => {
    const now = F('now', '2026-12-11', null, 22.5, 8)
    const imp = detectImprovements(now, [morning, afternoon, day1])
    // Contra la tarde (22,5 x 6) hay mejora de reps con el mismo peso; contra la mañana (20 x 12) no.
    expect(imp.length).toBe(1)
  })
})

describe('composeWorkoutList: borrador pendiente contra uno sincronizado del mismo día', () => {
  beforeEach(() => {
    const store = new Map()
    globalThis.localStorage = {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    }
  })
  it('el borrador creado después va primero; uno creado antes va después', () => {
    const synced = { ...afternoon, id: 's' } // 19:00
    saveDraft('u1', F(null, '2026-12-10', null, 30, 8), { id: 'later', createdAtMs: Date.UTC(2026, 11, 10, 21) })
    saveDraft('u1', F(null, '2026-12-10', null, 10, 8), { id: 'earlier', createdAtMs: Date.UTC(2026, 11, 10, 7) })
    const list = composeWorkoutList('u1', [synced, day1])
    expect(list.map(w => w.id)).toEqual(['later', 's', 'earlier', 'd1'])
  })
  it('un workout recién guardado (createdAt en ms) se ordena contra el Timestamp del servidor', () => {
    const recent = new Map([['r', { ...F('r', '2026-12-10', Date.UTC(2026, 11, 10, 20), 40, 5) }]])
    const list = composeWorkoutList('u1', [afternoon, morning], recent)
    expect(list.map(w => w.id)).toEqual(['r', 't', 'm'])
  })
})

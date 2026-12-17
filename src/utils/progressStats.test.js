import { describe, it, expect } from 'vitest'
import {
  computeRecords, computeMayorProgreso, computeMasTrabajado, computeTotals, getFatigueStatus, pctChange, getWeeklyGoal,
  groupExercises, computeSemanasCumplidas, computeMonthSummary, formatDaysPerWeek, workoutVolume, durationMinutes,
} from './progressStats.js'
import { addDays, mondayOf } from './weeks.js'

// ── Historiales inventados ───────────────────────────────────────────────────
// Hoy = jueves 2026-11-12. Lunes de la semana en curso = 2026-11-09.
// Semanas: M0 = 11-09 (en curso), M-1 = 11-02, M-2 = 10-26, M-3 = 10-19, M-4 = 10-12, M-5 = 10-05, M-6 = 09-28, M-7 = 09-21, M-8 = 09-14.
const TODAY = '2026-11-12'
const M = (n) => addDays('2026-11-09', -7 * n) // lunes de la semana M-n

const wk = (type, date, extra = {}) => ({ type, date, fatigue: 5, ...extra })
const ex = (exerciseId, name, sets, extra = {}) => ({ exerciseId, name, sets: sets.map(([reps, weight]) => ({ reps, weight })), ...extra })
const F = (date, exercises, extra = {}) => wk('fuerza', date, { exercises, ...extra })
// El proveedor entrega los workouts en orden de fecha descendente.
const desc = (ws) => [...ws].sort((a, b) => b.date.localeCompare(a.date))
// n días distintos de entrenamiento (clases) en la semana que empieza en `monday`
const weekDays = (monday, n) => Array.from({ length: n }, (_, i) => wk('clase', addDays(monday, i), { clase: 'HIIT', duracion: 60 }))

describe('cansancio', () => {

  it('getFatigueStatus: pocos registros → sin-datos aunque sean altos', () => {
    const st = getFatigueStatus(desc([wk('clase', '2026-11-03', { fatigue: 9 }), wk('clase', '2026-11-04', { fatigue: 9 })]), TODAY)
    expect(st.status).toBe('sin-datos')
    expect(st.high).toBe(false)
    expect(st.count).toBe(2)
  })

  it('getFatigueStatus: alto con promedio ≥ 7 y al menos 3 registros en las últimas 2 semanas completas', () => {
    const alto = getFatigueStatus([wk('clase', '2026-10-28', { fatigue: 7 }), wk('clase', '2026-11-03', { fatigue: 7 }), wk('clase', '2026-11-04', { fatigue: 7 })], TODAY)
    expect(alto).toMatchObject({ status: 'alto', high: true, avg: 7, count: 3, start: M(2), end: addDays(M(0), -1) })
    const normal = getFatigueStatus([wk('clase', '2026-10-28', { fatigue: 6 }), wk('clase', '2026-11-03', { fatigue: 7 }), wk('clase', '2026-11-04', { fatigue: 7 })], TODAY)
    expect(normal.status).toBe('normal')
    expect(normal.avg).toBe(6.7)
  })

  it('getFatigueStatus: usa el promedio redondeado a 1 decimal, igual que se muestra', () => {
    const st = getFatigueStatus([1, 2, 3].map(i => wk('clase', addDays('2026-11-02', i), { fatigue: 6.96 })), TODAY)
    expect(st.avg).toBe(7)
    expect(st.status).toBe('alto')
  })

  it('getFatigueStatus: la semana en curso, lo anterior a 2 semanas y los tipos no reales no cuentan', () => {
    const ws = [
      wk('clase', '2026-11-10', { fatigue: 10 }), wk('clase', '2026-11-11', { fatigue: 10 }), wk('clase', '2026-11-12', { fatigue: 10 }), // semana en curso
      wk('clase', '2026-10-20', { fatigue: 10 }), wk('clase', '2026-10-21', { fatigue: 10 }), wk('clase', '2026-10-22', { fatigue: 10 }), // 3 semanas atrás
      { type: 'pausa', date: '2026-11-03', fatigue: 10 }, { type: 'descanso', date: '2026-11-04', fatigue: 10 },
      wk('clase', '2026-11-03', { fatigue: 5 }),
    ]
    const st = getFatigueStatus(ws, TODAY)
    expect(st.count).toBe(1)
    expect(st.status).toBe('sin-datos')
  })
})

describe('semanas cumplidas (total de semanas que llegaron a su mínimo)', () => {
  const total = (ws, today = TODAY) => computeSemanasCumplidas(desc(ws), today)

  it('cuenta el TOTAL de semanas con 3+ días aunque no sean consecutivas (huecos y parates largos)', () => {
    const ws = [
      ...weekDays(M(30), 3), ...weekDays(M(29), 4),     // 2 semanas hace casi 7 meses
      ...weekDays(M(20), 2),                            // 2 días: no cuenta
      ...weekDays(M(10), 3),                            // tras un parate de ~19 semanas
      ...weekDays(M(5), 5), ...weekDays(M(4), 1),       // 5 días cuenta; 1 día no
      ...weekDays(M(1), 3),
    ]
    expect(total(ws).total).toBe(5)
  })

  it('nunca baja: un parate largo no la reinicia y las semanas no se pierden con el paso del tiempo', () => {
    const ws = [...weekDays(M(30), 3), ...weekDays(M(29), 3), ...weekDays(M(10), 3)]
    expect(total(ws).total).toBe(3)
    expect(total(ws, addDays(TODAY, 365)).total).toBe(3)            // un año después, sin entrenar
    expect(total([...ws, ...weekDays(M(1), 3)]).total).toBe(4)       // solo puede subir
  })

  it('la semana en curso suma apenas alcanza 3 días (con menos, no suma)', () => {
    const base = [...weekDays(M(3), 3), ...weekDays(M(2), 4)]
    const con2 = total([...base, ...weekDays(M(0), 2)])
    expect(con2.total).toBe(2)
    expect(con2.currentWeekDays).toBe(2)
    expect(con2.currentWeekCounts).toBe(false)
    const con3 = total([...base, ...weekDays(M(0), 3)])
    expect(con3.total).toBe(3)
    expect(con3.currentWeekDays).toBe(3)
    expect(con3.currentWeekCounts).toBe(true)
    expect(con3.currentWeekStart).toBe(M(0))
    expect(con3.minDays).toBe(3)
  })

  it('cuenta días DISTINTOS (varios entrenamientos el mismo día cuentan una vez) y todos los tipos reales', () => {
    const mismoDia = [wk('fuerza', M(1)), wk('cardio', M(1)), wk('clase', M(1)), wk('fuerza', addDays(M(1), 1))]
    expect(total(mismoDia).total).toBe(0)                           // solo 2 días distintos
    const mezcla = [wk('fuerza', M(1)), wk('cardio', addDays(M(1), 2)), wk('tabata', addDays(M(1), 4))]
    expect(total(mezcla).total).toBe(1)
  })

  it('ignora pausas, descansos y fechas futuras; sin historial es 0', () => {
    const ws = [
      { type: 'pausa', date: addDays(M(2), 0) }, { type: 'descanso', date: addDays(M(2), 1) }, { type: 'pausa', date: addDays(M(2), 2) },
      ...weekDays(addDays(M(0), 7), 3),                              // semana que viene
    ]
    expect(total(ws).total).toBe(0)
    expect(total([]).total).toBe(0)
    expect(computeSemanasCumplidas(undefined, TODAY).total).toBe(0)
  })

  it('usa el mismo mínimo por semana que la racha: 2 planificadas → 2 días cuentan; 0 planificadas no cuenta', () => {
    const ws = [...weekDays(M(3), 2), ...weekDays(M(2), 2), ...weekDays(M(1), 3)]
    expect(computeSemanasCumplidas(desc(ws), TODAY).total).toBe(1)
    expect(computeSemanasCumplidas(desc(ws), TODAY, { [M(3)]: 2, [M(2)]: 5 }).total).toBe(2)
    expect(computeSemanasCumplidas(desc(ws), TODAY, { [M(1)]: 0 }).total).toBe(0)
    const enCurso = computeSemanasCumplidas(desc(weekDays(M(0), 2)), TODAY, { [M(0)]: 2 })
    expect([enCurso.minDays, enCurso.currentWeekCounts, enCurso.total]).toEqual([2, true, 1])
  })
})

describe('resumen del mes (dorso de la tarjeta)', () => {
  const day = (n, type = 'clase') => wk(type, '2026-11-' + String(n).padStart(2, '0'))

  it('día 1 del mes: días por semana = días distintos / (1 / 7)', () => {
    const m = computeMonthSummary([day(1, 'fuerza')], '2026-11-01')
    expect(m).toMatchObject({ empty: false, month: '2026-11', daysElapsed: 1, trainedDays: 1, workouts: 1, avgDaysPerWeek: 7 })
    expect(m.percentages).toEqual({ fuerza: 100, cardio: 0, clase: 0 })
    expect(formatDaysPerWeek(m.avgDaysPerWeek)).toBe('7,0')
  })

  it('a mitad de mes: 5 días distintos en 15 días → 2,3 días por semana (los entrenamientos extra del mismo día no suman días)', () => {
    const ws = [day(1), day(3), day(5), day(8), day(8, 'cardio'), day(12)]
    const m = computeMonthSummary(desc(ws), '2026-11-15')
    expect(m.trainedDays).toBe(5)
    expect(m.workouts).toBe(6)
    expect(m.avgDaysPerWeek).toBe(2.3)                              // 5 / (15 / 7) = 2,33
    expect(formatDaysPerWeek(m.avgDaysPerWeek)).toBe('2,3')
  })

  it('a fin de mes: 12 días distintos en 30 días → 2,8; y en un mes de 31 días', () => {
    const doce = [1, 3, 4, 7, 9, 11, 14, 17, 20, 23, 26, 29].map(n => day(n))
    expect(computeMonthSummary(desc(doce), '2026-11-30').avgDaysPerWeek).toBe(2.8)           // 12 / (30 / 7)
    const nueve = [1, 4, 9, 12, 16, 20, 24, 27, 31].map(n => wk('clase', '2026-12-' + String(n).padStart(2, '0')))
    const m = computeMonthSummary(desc(nueve), '2026-12-31')
    expect(m.avgDaysPerWeek).toBe(2)                                                          // 9 / (31 / 7) = 2,03
    expect(formatDaysPerWeek(m.avgDaysPerWeek)).toBe('2,0')
  })

  it('solo cuenta el mes en curso hasta hoy: ignora el mes anterior, el futuro y los tipos no reales', () => {
    const ws = [wk('clase', '2026-10-31'), wk('clase', '2026-10-30'), day(2), day(13), { type: 'pausa', date: '2026-11-05' }]
    const m = computeMonthSummary(desc(ws), TODAY)                    // hoy = 12
    expect(m.workouts).toBe(1)
    expect(m.trainedDays).toBe(1)
    expect(m.daysElapsed).toBe(12)
    expect(m.avgDaysPerWeek).toBe(0.6)                                // 1 / (12 / 7)
  })

  it('los porcentajes enteros de fuerza, cardio y clase suman siempre 100', () => {
    const tres = computeMonthSummary(desc([day(1, 'fuerza'), day(2, 'cardio'), day(3, 'clase')]), '2026-11-10')
    expect(tres.percentages).toEqual({ fuerza: 34, cardio: 33, clase: 33 })
    const sesgado = computeMonthSummary(desc([day(1, 'fuerza'), day(2, 'fuerza'), day(3, 'cardio'), ...[4, 5, 6, 7].map(n => day(n, 'clase'))]), '2026-11-10')
    expect(sesgado.percentages).toEqual({ fuerza: 29, cardio: 14, clase: 57 })
    // barrido: todas las combinaciones de 0 a 6 entrenamientos por tipo (y con tabata)
    for (let f = 0; f <= 6; f++) for (let c = 0; c <= 6; c++) for (let k = 0; k <= 6; k++) for (let t = 0; t <= 2; t++) {
      if (f + c + k + t === 0) continue
      const ws = []
      let n = 1
      const add = (type, q) => { for (let i = 0; i < q; i++) ws.push(day(n++ % 28 + 1, type)) }
      add('fuerza', f); add('cardio', c); add('clase', k); add('tabata', t)
      const m = computeMonthSummary(desc(ws), '2026-11-28')
      const sum = Object.values(m.percentages).reduce((a, b) => a + b, 0)
      expect(sum).toBe(100)
      const total = f + c + k + t
      expect(Math.abs(m.percentages.fuerza - (f * 100) / total)).toBeLessThan(1)
      expect(Math.abs(m.percentages.cardio - (c * 100) / total)).toBeLessThan(1)
      expect(Math.abs(m.percentages.clase - (k * 100) / total)).toBeLessThan(1)
      expect('otros' in m.percentages).toBe(t > 0)
    }
  })

  it('"otros" (tabata) aparece solo si existe y entra en el reparto', () => {
    const sin = computeMonthSummary(desc([day(1, 'fuerza'), day(2, 'clase')]), '2026-11-10')
    expect('otros' in sin.percentages).toBe(false)
    expect('otros' in sin.counts).toBe(false)
    const con = computeMonthSummary(desc([day(1, 'fuerza'), day(2, 'fuerza'), day(3, 'cardio'), day(4, 'clase'), day(5, 'tabata')]), '2026-11-10')
    expect(con.percentages).toEqual({ fuerza: 40, cardio: 20, clase: 20, otros: 20 })
    expect(con.counts).toEqual({ fuerza: 2, cardio: 1, clase: 1, otros: 1 })
  })

  it('mes sin entrenamientos: estado vacío', () => {
    const vacio = computeMonthSummary([], TODAY)
    expect(vacio).toMatchObject({ empty: true, month: '2026-11', trainedDays: 0, workouts: 0, avgDaysPerWeek: null, counts: null, percentages: null })
    const soloMesPasado = computeMonthSummary(desc([wk('clase', '2026-10-20'), wk('fuerza', '2026-10-21')]), TODAY)
    expect(soloMesPasado.empty).toBe(true)
    expect(formatDaysPerWeek(null)).toBe('—')
  })

  it('formatDaysPerWeek: un decimal con coma', () => {
    expect(formatDaysPerWeek(3.5)).toBe('3,5')
    expect(formatDaysPerWeek(4)).toBe('4,0')
    expect(formatDaysPerWeek(0.6)).toBe('0,6')
  })
})

describe('récords (fuente única)', () => {
  it('en kg: supera estrictamente la mejor marca previa; la primera sesión no cuenta', () => {
    const ws = [['2026-10-01', 20], ['2026-10-08', 25], ['2026-10-15', 25], ['2026-10-22', 30]].map(([d, kg]) => F(d, [ex('glut_01', 'Hip Thrust', [[10, kg]])]))
    const r = computeRecords(desc(ws))
    expect(r.events).toEqual([
      { exerciseKey: 'glut_01', exerciseId: 'glut_01', name: 'Hip Thrust', date: '2026-10-08', previous: 20, value: 25, unit: 'kg' },
      { exerciseKey: 'glut_01', exerciseId: 'glut_01', name: 'Hip Thrust', date: '2026-10-22', previous: 25, value: 30, unit: 'kg' },
    ])
    expect(r.total).toBe(2)
    expect(r.last.value).toBe(30)
    expect(r.mostRecords).toMatchObject({ exerciseKey: 'glut_01', count: 2 })
    expect(r.distinctExercises).toBe(1)
  })

  it('en segundos: ejercicio en secs sin peso', () => {
    const ws = [['2026-10-01', 30], ['2026-10-08', 40], ['2026-10-15', 40], ['2026-10-22', 50]].map(([d, s]) => F(d, [ex('cor_01', 'La Plancha', [[s, ''], [s, '']])]))
    const r = computeRecords(desc(ws))
    expect(r.events.map(e => [e.previous, e.value, e.unit])).toEqual([[30, 40, 'seg'], [40, 50, 'seg']])
  })

  it('en reps: ejercicio en repeticiones sin peso', () => {
    const ws = [['2026-10-01', 10], ['2026-10-08', 12], ['2026-10-15', 12], ['2026-10-22', 15]].map(([d, r]) => F(d, [ex('abs_02', 'Plancha con flexión', [[r, 0], [r, 0]])]))
    const r = computeRecords(desc(ws))
    expect(r.events.map(e => [e.previous, e.value, e.unit])).toEqual([[10, 12, 'reps'], [12, 15, 'reps']])
  })

  it('un ejercicio en segundos que alguna vez tuvo peso usa kg como métrica principal', () => {
    const ws = [['2026-10-01', 0, 40], ['2026-10-08', 8, 40], ['2026-10-15', 12, 60], ['2026-10-22', 12, 90]].map(([d, kg, s]) => F(d, [ex('cua_07', 'Sentadilla isométrica', [[s, kg]])]))
    const r = computeRecords(desc(ws))
    // la sesión sin peso no es base: la primera sesión con peso (8) es la base; 12 es récord; 90 s no suma nada
    expect(r.events.map(e => [e.previous, e.value, e.unit])).toEqual([[8, 12, 'kg']])
  })

  it('con una sola sesión (o una sesión por ejercicio) no hay récords', () => {
    expect(computeRecords([F('2026-10-01', [ex('glut_01', 'Hip Thrust', [[10, 40]])])]).total).toBe(0)
    expect(computeRecords([]).total).toBe(0)
    expect(computeRecords([]).last).toBeNull()
    expect(computeRecords([]).mostRecords).toBeNull()
  })

  it('una marca igual o menor no es récord; el peso como texto se interpreta', () => {
    const ws = [['2026-10-01', '20'], ['2026-10-08', 20], ['2026-10-15', 15], ['2026-10-22', '22.5']].map(([d, kg]) => F(d, [ex('glut_01', 'Hip Thrust', [[10, kg]])]))
    expect(computeRecords(desc(ws)).events.map(e => e.value)).toEqual([22.5])
  })

  it('el ejercicio con más récords y el último récord', () => {
    const a = [10, 12, 14, 16].map((kg, i) => F(addDays('2026-10-01', i * 7), [ex('glut_01', 'Hip Thrust', [[10, kg]])]))
    const b = [20, 30].map((kg, i) => F(addDays('2026-10-02', i * 30), [ex('glut_03', 'Kettlebell swing', [[10, kg]])]))
    const r = computeRecords(desc([...a, ...b]))
    expect(r.total).toBe(4)
    expect(r.mostRecords).toMatchObject({ exerciseKey: 'glut_01', count: 3 })
    expect(r.distinctExercises).toBe(2)
    expect(r.last.exerciseKey).toBe('glut_03')
  })
})

describe('mayor progreso', () => {
  it('primera marca contra la MEJOR marca (no la última); ranking por %', () => {
    const a = [['2026-10-01', 10], ['2026-10-08', 20], ['2026-10-15', 15]].map(([d, kg]) => F(d, [ex('glut_01', 'Hip Thrust', [[10, kg]])]))
    const b = [['2026-10-02', 10], ['2026-10-09', 12], ['2026-10-16', 15]].map(([d, kg]) => F(d, [ex('glut_03', 'Kettlebell swing', [[10, kg]])]))
    const r = computeMayorProgreso(desc([...a, ...b]))
    expect(r.ranking.map(x => [x.name, x.pct])).toEqual([['Hip Thrust', 100], ['Kettlebell swing', 50]])
    expect(r.top).toEqual({
      exerciseKey: 'glut_01', exerciseId: 'glut_01', name: 'Hip Thrust', unit: 'kg',
      firstValue: 10, firstDate: '2026-10-01', bestValue: 20, bestDate: '2026-10-08', pct: 100, sessions: 3,
    })
  })

  it('con menos de 3 sesiones no entra al ranking', () => {
    const ws = [['2026-10-01', 10], ['2026-10-08', 30]].map(([d, kg]) => F(d, [ex('glut_01', 'Hip Thrust', [[10, kg]])]))
    const r = computeMayorProgreso(desc(ws))
    expect(r.ranking).toEqual([])
    expect(r.top).toBeNull()
  })

  it('usa la misma métrica principal: segundos para un ejercicio en secs sin peso', () => {
    const ws = [['2026-10-01', 30], ['2026-10-08', 45], ['2026-10-15', 60]].map(([d, s]) => F(d, [ex('cor_01', 'La Plancha', [[s, '']])]))
    const r = computeMayorProgreso(desc(ws))
    expect(r.top).toMatchObject({ unit: 'seg', firstValue: 30, bestValue: 60, pct: 100, sessions: 3 })
  })

  it('un ejercicio que nunca superó su primera marca no es "top"', () => {
    const ws = [['2026-10-01', 20], ['2026-10-08', 15], ['2026-10-15', 15]].map(([d, kg]) => F(d, [ex('glut_01', 'Hip Thrust', [[10, kg]])]))
    const r = computeMayorProgreso(desc(ws))
    expect(r.ranking[0].pct).toBe(0)
    expect(r.top).toBeNull()
  })
})

describe('alternativas alt-… y agrupación por nombre', () => {
  it('una alternativa con el nombre de un ejercicio del catálogo se une a su historial', () => {
    const ws = [
      F('2026-10-01', [ex('cor_01', 'La Plancha', [[30, '']])]), F('2026-10-08', [ex('alt-0-1700001', 'La Plancha', [[40, '']])]),
      F('2026-10-15', [ex('alt-2-1700002', 'la plancha', [[50, '']])]), F('2026-10-22', [ex('cor_01', 'La Plancha', [[60, '']])]),
    ]
    const g = groupExercises(desc(ws))
    expect([...g.keys()]).toEqual(['cor_01'])
    expect(g.get('cor_01').sessions).toHaveLength(4)
    expect(computeMasTrabajado(desc(ws)).top).toMatchObject({ exerciseKey: 'cor_01', sessions: 4 })
    expect(computeRecords(desc(ws)).total).toBe(3)
  })

  it('alternativas fuera del catálogo se agrupan por nombre normalizado (sin tildes ni mayúsculas)', () => {
    const ws = [
      F('2026-10-01', [ex('alt-1-5', 'Elevación de piernas', [[10, 0]])]),
      F('2026-10-08', [ex('alt-0-9', 'elevacion  de PIERNAS ', [[12, 0]])]),
      F('2026-10-15', [ex('alt-3-2', 'Elevación de piernas', [[14, 0]])]),
    ]
    const g = groupExercises(desc(ws))
    expect(g.size).toBe(1)
    expect([...g.values()][0].sessions).toHaveLength(3)
    expect(computeMayorProgreso(desc(ws)).top).toMatchObject({ firstValue: 10, bestValue: 14, sessions: 3 })
  })

  it('un ejercicio propio (id fuera del catálogo) se agrupa por nombre', () => {
    const ws = [F('2026-10-01', [ex('custom_1', 'Mi ejercicio', [[10, 20]])]), F('2026-10-08', [ex('custom_2', 'mi ejercicio', [[10, 25]])])]
    expect(groupExercises(desc(ws)).size).toBe(1)
  })

  it('el mismo ejercicio dos veces en un workout cuenta como una sola sesión', () => {
    const ws = [F('2026-10-01', [ex('glut_01', 'Hip Thrust', [[10, 20]]), ex('alt-0-1', 'Hip Thrust', [[10, 30]])])]
    const g = groupExercises(ws).get('glut_01')
    expect(g.sessions).toHaveLength(1)
    expect(g.sessions[0].maxWeight).toBe(30)
  })
})

describe('más trabajado', () => {
  it('cuenta sesiones de todos los ejercicios, incluidos los sin peso, con primera/última fecha y total de series', () => {
    const planchas = ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22'].map(d => F(d, [ex('cor_01', 'La Plancha', [[60, ''], [60, '']])]))
    const hip = ['2026-10-02', '2026-10-09'].map(d => F(d, [ex('glut_01', 'Hip Thrust', [[10, 40], [10, 40], [10, 40]])]))
    const r = computeMasTrabajado(desc([...planchas, ...hip]))
    expect(r.top).toEqual({ exerciseKey: 'cor_01', exerciseId: 'cor_01', name: 'La Plancha', unit: 'seg', sessions: 4, firstDate: '2026-10-01', lastDate: '2026-10-22', totalSets: 8 })
    expect(r.ranking[1]).toMatchObject({ name: 'Hip Thrust', sessions: 2, totalSets: 6, unit: 'reps' })
  })

  it('empata por total de series y después por nombre', () => {
    const a = F('2026-10-01', [ex('glut_01', 'Hip Thrust', [[10, 40]]), ex('glut_03', 'Kettlebell swing', [[10, 20], [10, 20]])])
    const r = computeMasTrabajado([a])
    expect(r.top.name).toBe('Kettlebell swing')
  })

  it('sin historial: top null', () => {
    expect(computeMasTrabajado([]).top).toBeNull()
  })
})

describe('entrenamientos totales (todo el historial)', () => {
  it('total, días únicos, desglose por tipo, primer entrenamiento y mes con más días', () => {
    const ws = [
      wk('fuerza', '2026-08-03'), wk('cardio', '2026-08-03'), wk('clase', '2026-08-10'),
      wk('clase', '2026-10-01'), wk('clase', '2026-10-02'), wk('fuerza', '2026-10-05'),
      { type: 'pausa', date: '2026-10-06' }, wk('clase', '2026-12-25'),
    ]
    const t = computeTotals(desc(ws), TODAY)
    expect(t.total).toBe(6)
    expect(t.uniqueDays).toBe(5)
    expect(t.byType).toEqual({ fuerza: 2, cardio: 1, clase: 3, tabata: 0 })
    expect(t.firstDate).toBe('2026-08-03')
    expect(t.monthMostDays).toEqual({ month: '2026-10', days: 3 })
  })

  it('sin historial', () => {
    expect(computeTotals([], TODAY)).toMatchObject({ total: 0, uniqueDays: 0, firstDate: null, monthMostDays: null })
  })
})


describe('volumen, duración y utilidades', () => {
  it('volumen: peso × reps solo de series con unit reps y peso > 0; acepta peso como texto', () => {
    const session = F('2026-11-10', [
      ex('glut_01', 'Hip Thrust', [[10, 40], [8, '50'], [12, 0], ['', 30]]),
      ex('x', 'Plancha', [[60, 10]], { unit: 'secs' }),
    ])
    expect(workoutVolume(session)).toBe(800)
    expect(workoutVolume(wk('clase', '2026-11-10'))).toBe(0)
  })

  it('duración: fuerza y cardio por durationSeconds, clase por duracion', () => {
    expect(durationMinutes(wk('fuerza', '2026-11-10', { durationSeconds: 3000 }))).toBe(50)
    expect(durationMinutes(wk('cardio', '2026-11-10', { durationSeconds: 1800 }))).toBe(30)
    expect(durationMinutes(wk('clase', '2026-11-10', { duracion: 45 }))).toBe(45)
  })

  it('el cardio viejo deriva la duración de "tiempo"', () => {
    expect(durationMinutes(wk('cardio', '2026-11-10', { tiempo: 25 }))).toBe(25)
  })

  it('sin dato de duración devuelve null, nunca 0', () => {
    for (const w of [wk('fuerza', '2026-11-10'), wk('fuerza', '2026-11-10', { durationSeconds: 0 }), wk('cardio', '2026-11-10'), wk('clase', '2026-11-10')]) {
      expect(durationMinutes(w)).toBeNull()
    }
  })

  it('variación % y objetivo semanal', () => {
    expect([pctChange(12, 10), pctChange(5, 0), pctChange(null, 10)]).toEqual([20, null, null])
    expect([getWeeklyGoal({ diasSemana: 5 }), getWeeklyGoal({}), getWeeklyGoal(null)]).toEqual([5, 3, 3])
  })
})

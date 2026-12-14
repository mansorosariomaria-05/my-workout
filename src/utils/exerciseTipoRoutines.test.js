import { describe, it, expect } from 'vitest'
import { exercises, MUSCLE_GROUPS, STRENGTH_MUSCLE_GROUPS } from '../data/exercises.js'
import { generateRoutineDetailed, suggestNextExercise, MUSCLE_BLOCKS, PATTERN_REGION, PATTERN_ZONE } from './routineGenerator.js'
import { buildReturnSuggestion } from './returnRoutine.js'
import { computeDailySuggestion, musclesOfWorkout } from './dailySuggestion.js'
import { getProgressionAdvice } from './progression.js'
import { getExerciseTipo, workoutMuscleGroups, matchesTipoFilter } from './exerciseTipo.js'

const byId = new Map(exercises.map(e => [e.id, e]))
const NON_STRENGTH = new Set(exercises.filter(e => getExerciseTipo(e) !== 'fuerza').map(e => e.id))
const expectOnlyStrength = (ids) => ids.forEach(id => expect(NON_STRENGTH.has(id), id).toBe(false))

const F = (date, list) => ({
  type: 'fuerza', date, fatigue: 5,
  exercises: list.map(([exerciseId, muscle]) => ({ exerciseId, name: byId.get(exerciseId)?.name ?? exerciseId, muscle, sets: [{ reps: 10, weight: 20 }] })),
})

describe('catálogo: pliometría, movilidad y corredores', () => {
  it('110 ejercicios, 14 grupos, Movilidad al final', () => {
    expect(exercises).toHaveLength(110)
    expect(MUSCLE_GROUPS).toHaveLength(14)
    expect(MUSCLE_GROUPS[MUSCLE_GROUPS.length - 1]).toBe('Movilidad')
    expect(STRENGTH_MUSCLE_GROUPS).not.toContain('Movilidad')
  })
  it('7 de pliometría (nivel B, músculo propio, runner) y 11 de movilidad (nivel C, secs, Sin equipamiento)', () => {
    const pli = exercises.filter(e => e.tipo === 'pliometria')
    const mov = exercises.filter(e => e.tipo === 'movilidad')
    expect(pli.map(e => e.id)).toEqual(['pli_01', 'pli_02', 'pli_03', 'pli_04', 'pli_05', 'pli_06', 'pli_07'])
    pli.forEach(e => { expect(e.level).toBe('B'); expect(e.runner).toBe(true); expect(e.muscle).not.toBe('Movilidad') })
    expect(mov).toHaveLength(11)
    mov.forEach(e => {
      expect(e.muscle).toBe('Movilidad'); expect(e.level).toBe('C'); expect(e.unit).toBe('secs'); expect(e.equip).toBe('Sin equipamiento')
      if (e.unilateral) expect(e.name).toMatch(/\(por lado\)$/)
    })
  })
  it('los patrones nuevos tienen región y zona', () => {
    ;['salto', 'movilidad'].forEach(p => { expect(PATTERN_REGION[p]).toBeTruthy(); expect(PATTERN_ZONE[p]).toBeTruthy() })
  })
  it('las alternativas de los nuevos existen en el catálogo y son del mismo tipo', () => {
    const byName = new Map(exercises.map(e => [e.name, e]))
    exercises.filter(e => e.tipo !== 'fuerza').forEach(e => {
      const alt = byName.get(e.alt)
      expect(alt, e.id).toBeTruthy()
      expect(alt.tipo, e.id).toBe(e.tipo)
    })
  })
  it('runner y filtro de la Biblioteca', () => {
    const runners = exercises.filter(e => matchesTipoFilter(e, 'corredores')).map(e => e.id)
    ;['isq_08', 'adu_01', 'glut_04', 'glut_05', 'glut_02', 'isq_02', 'gem_02', 'gem_03', 'cor_06', 'gem_05', 'gem_06', 'pli_01', 'pli_07']
      .forEach(id => expect(runners).toContain(id))
    expect(runners).toHaveLength(18)
    expect(exercises.filter(e => matchesTipoFilter(e, 'fuerza'))).toHaveLength(92)
    expect(exercises.filter(e => matchesTipoFilter(e, 'todos'))).toHaveLength(110)
    expect(matchesTipoFilter({ id: 'custom_1', name: 'Mío' }, 'fuerza')).toBe(true)
  })
})

describe('las rutinas automáticas nunca usan pliometría ni movilidad', () => {
  it('generador por músculos (todas las combinaciones de un músculo, y todos juntos)', () => {
    for (let run = 0; run < 15; run++) {
      MUSCLE_GROUPS.forEach(m => {
        const r = generateRoutineDetailed({ muscles: [m], count: 6, equip: 'Gym completo', workouts: [], regenerate: true })
        expectOnlyStrength(r.exercises.map(e => e.id))
      })
      const all = generateRoutineDetailed({ muscles: ['Gemelos', 'Cuádriceps', 'Glúteos'], count: 6, equip: 'Sin equipamiento', workouts: [], regenerate: true })
      expectOnlyStrength(all.exercises.map(e => e.id))
    }
  })
  it('"Movilidad" no genera nada', () => {
    const r = generateRoutineDetailed({ muscles: ['Movilidad'], count: 4, equip: 'Gym completo', workouts: [] })
    expect(r.exercises).toEqual([])
  })
  it('bloques del generador', () => {
    for (let run = 0; run < 15; run++) {
      MUSCLE_BLOCKS.forEach(b => {
        const r = generateRoutineDetailed({ muscles: [], blocks: [b.id], count: 8, equip: 'Gym completo', workouts: [], regenerate: true })
        expectOnlyStrength(r.exercises.map(e => e.id))
      })
    }
  })
  it('✨ Sugerencia (muchas rondas sobre músculos con pliometría o movilidad)', () => {
    const muscles = ['Gemelos', 'Cuádriceps', 'Glúteos', 'Movilidad']
    let current = []
    const shown = []
    for (let i = 0; i < 30; i++) {
      const s = suggestNextExercise({ muscles, currentExercises: current, workouts: [], excludeIds: shown })
      if (!s) break
      shown.push(s.exercise.id)
      current = [...current, { exerciseId: s.exercise.id, muscle: s.exercise.muscle }]
    }
    expect(shown.length).toBeGreaterThan(5)
    expectOnlyStrength(shown)
    expect(suggestNextExercise({ muscles: ['Movilidad'], currentExercises: [], workouts: [] })).toBeNull()
  })
  it('✨ Sugerencia con solo movilidad cargada no propone nada', () => {
    const s = suggestNextExercise({ muscles: [], currentExercises: [{ exerciseId: 'mov_05', muscle: 'Movilidad' }], workouts: [] })
    expect(s).toBeNull()
  })
  it('rutina de regreso', () => {
    // Última fuerza hace 20 días, con pliometría de su músculo en el historial.
    const workouts = [F('2026-11-20', [['pli_02', 'Cuádriceps'], ['pli_06', 'Glúteos'], ['glut_01', 'Glúteos']])]
    for (let run = 0; run < 10; run++) {
      const s = buildReturnSuggestion({ workouts, profile: null, today: '2026-12-10' })
      expect(s).toBeTruthy()
      expectOnlyStrength(s.generatedIds)
    }
  })
  it('sugerencia diaria', () => {
    const workouts = [F('2026-12-07', [['pli_01', 'Gemelos'], ['mov_01', 'Movilidad']])]
    for (let run = 0; run < 10; run++) {
      const s = computeDailySuggestion({ workouts, profile: null, today: '2026-12-10', skipReturn: true })
      expectOnlyStrength(s.generatedIds ?? [])
      expect(s.muscles ?? []).not.toContain('Movilidad')
    }
  })
})

describe('Movilidad no cuenta como músculo entrenado', () => {
  const soloMovilidad = F('2026-12-09', [['mov_01', 'Movilidad'], ['mov_05', 'Movilidad']])
  it('un workout solo con movilidad no marca ningún músculo', () => {
    expect(workoutMuscleGroups(soloMovilidad.exercises)).toEqual([])
    expect(musclesOfWorkout({ ...soloMovilidad, muscleGroups: ['Movilidad'] })).toEqual([])
  })
  it('la pliometría cuenta con su músculo', () => {
    const w = F('2026-12-09', [['pli_02', 'Cuádriceps'], ['mov_07', 'Movilidad'], ['pli_01', 'Gemelos']])
    expect(workoutMuscleGroups(w.exercises)).toEqual(['Cuádriceps', 'Gemelos'])
    expect(musclesOfWorkout(w)).toEqual(['Cuádriceps', 'Gemelos'])
  })
})

describe('sin progresión en pliometría y movilidad', () => {
  const history = [{ date: '2026-12-01', sets: [{ reps: 40, weight: 0 }, { reps: 40, weight: 0 }, { reps: 40, weight: 0 }] }]
  it('suggest: false aunque el historial cumpla la progresión', () => {
    ;[['mov_06', 'Paloma (por lado)'], ['pli_01', 'Pogos (saltos de tobillo)'], ['pli_02', 'Saltos en sentadilla']].forEach(([id, name]) => {
      const a = getProgressionAdvice(id, name, 'B', history, [], 'Sin equipamiento', null, byId.get(id).unit)
      expect(a.suggest, id).toBe(false)
      expect(a.noProgression, id).toBe(true)
      expect(a.hasHistory, id).toBe(true)
    })
  })
  it('un ejercicio de fuerza con el mismo historial sí sugiere', () => {
    const a = getProgressionAdvice('cor_01', 'La Plancha', 'D', history, [], 'Sin equipamiento', null, 'secs')
    expect(a.noProgression).toBeUndefined()
    expect(a.suggest).toBe(true)
  })
})

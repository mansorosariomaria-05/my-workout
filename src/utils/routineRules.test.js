// Reglas compartidas del generador: filtro de espalda (evitar.espalda), regla dura de cargaEspaldaBaja y desempate
// por equipamiento.
import { describe, it, expect } from 'vitest'
import { exercises } from '../data/exercises.js'
import {
  generateRoutine, suggestNextExercise, hardRulesOk, orderRoutine, sameEquip, excludedIds, CARGA_LUMBAR_IDS,
} from './routineGenerator.js'

const byId = Object.fromEntries(exercises.map(e => [e.id, e]))
const ESPALDA_BAJA = ['glut_03', 'isq_01', 'isq_02', 'hiperextensiones', 'landmine-rdl', 'esp_02']

describe('cargaEspaldaBaja en la biblioteca', () => {
  it('todas las bisagras y el remo con barra; no los remos con apoyo ni los jalones', () => {
    expect(exercises.filter(e => e.cargaEspaldaBaja).map(e => e.id).sort()).toEqual([...ESPALDA_BAJA].sort())
    for (const e of exercises.filter(x => x.pattern === 'bisagra')) expect(e.cargaEspaldaBaja, e.id).toBe(true)
    for (const id of ['esp_04', 'esp_05', 'esp_06']) expect(byId[id].cargaEspaldaBaja).toBeFalsy()
    for (const e of exercises.filter(x => x.pattern === 'traccion_vertical')) expect(e.cargaEspaldaBaja, e.id).toBeFalsy()
  })
})

describe('filtro de espalda (evitar.espalda)', () => {
  it('excluye lo que carga mucho peso externo en la columna, sumado a la lista "never"', () => {
    // swing, peso muerto, sentadilla libre, remo con barra y los dos paseos
    const alta = ['cor_05', 'cor_06', 'cua_01', 'esp_02', 'glut_03', 'isq_01']
    expect([...CARGA_LUMBAR_IDS].sort()).toEqual(alta)
    expect([...excludedIds(['glut_01'], true)].sort()).toEqual([...alta, 'glut_01'].sort())
    // Las bisagras de carga media o baja siguen disponibles.
    for (const id of ['isq_02', 'landmine-rdl', 'hiperextensiones']) expect(CARGA_LUMBAR_IDS).not.toContain(id)
    expect([...excludedIds(['glut_01'], false)]).toEqual(['glut_01'])
    expect(excludedIds(null, false)).toBeNull()
  })
  it('el generador nunca los elige con evitarEspalda; sin él, sí pueden salir', () => {
    let salieronSin = false
    for (let i = 0; i < 40; i++) {
      const con = generateRoutine({ muscles: ['Cuádriceps', 'Isquios'], blocks: ['piernas'], count: 8, equip: 'Gym completo', workouts: [], regenerate: true, evitarEspalda: true })
      expect(con.some(e => CARGA_LUMBAR_IDS.includes(e.id))).toBe(false)
      const sin = generateRoutine({ muscles: ['Cuádriceps', 'Isquios'], blocks: ['piernas'], count: 8, equip: 'Gym completo', workouts: [], regenerate: true })
      if (sin.some(e => CARGA_LUMBAR_IDS.includes(e.id))) salieronSin = true
    }
    expect(salieronSin).toBe(true)
  })
  it('la lista "never" se sigue respetando junto con el filtro', () => {
    for (let i = 0; i < 20; i++) {
      const r = generateRoutine({ muscles: [], blocks: ['piernas'], count: 6, equip: 'Gym completo', workouts: [], regenerate: true, neverIds: ['glut_01'], evitarEspalda: true })
      expect(r.some(e => ['glut_01', 'cua_01', 'isq_01'].includes(e.id))).toBe(false)
    }
  })
  it('el botón "Sugerencia" también los saca', () => {
    for (let i = 0; i < 30; i++) {
      const s = suggestNextExercise({ muscles: ['Cuádriceps'], currentExercises: [], workouts: [], evitarEspalda: true })
      expect(s.exercise.id).not.toBe('cua_01')
    }
  })
})

describe('regla dura: nunca dos ejercicios seguidos con cargaEspaldaBaja', () => {
  it('hardRulesOk', () => {
    expect(hardRulesOk(byId.esp_02, byId.isq_01)).toBe(false) // remo con barra después de peso muerto
    expect(hardRulesOk(byId.isq_01, byId.esp_02)).toBe(false)
    expect(hardRulesOk(byId.esp_06, byId.isq_01)).toBe(true) // remo en prono (pecho apoyado)
    expect(hardRulesOk(byId.esp_02, byId.cua_01)).toBe(true)
  })
  it('el orden del generador nunca los deja juntos', () => {
    for (let i = 0; i < 40; i++) {
      const r = generateRoutine({ muscles: ['Isquios', 'Espalda', 'Glúteos'], blocks: ['piernas', 'traccion'], count: 8, equip: 'Gym completo', workouts: [], regenerate: true })
      for (let k = 1; k < r.length; k++) expect(!!(r[k].cargaEspaldaBaja && r[k - 1].cargaEspaldaBaja), r.map(e => e.id).join(',')).toBe(false)
    }
  })
  it('orderRoutine separa dos con cargaEspaldaBaja aunque el orden natural los junte', () => {
    const r = orderRoutine([byId.isq_01, byId.esp_02, byId.pec_03].filter(Boolean))
    for (let k = 1; k < r.length; k++) expect(!!(r[k].cargaEspaldaBaja && r[k - 1].cargaEspaldaBaja)).toBe(false)
  })
  it('el botón "Sugerencia" prefiere un ejercicio sin carga de espalda baja después de uno que la tiene', () => {
    for (let i = 0; i < 30; i++) {
      const s = suggestNextExercise({ muscles: ['Espalda'], currentExercises: [{ exerciseId: 'isq_01', muscle: 'Isquios' }], workouts: [] })
      expect(s.exercise.cargaEspaldaBaja).toBeFalsy()
    }
  })
})

describe('desempate por equipamiento (regla blanda)', () => {
  const ex = (id, level, pattern, equip) => ({ id, name: id, muscle: 'X', level, pattern, equip, unilateral: false })
  it('sameEquip compara sin mayúsculas, acentos ni espacios de más', () => {
    expect(sameEquip({ equip: 'Banco + Mancuernas' }, { equip: 'banco  +  mancuernas' })).toBe(true)
    expect(sameEquip({ equip: 'Polea' }, { equip: 'Barra' })).toBe(false)
    expect(sameEquip({ equip: '' }, { equip: '' })).toBe(false)
  })
  it('a igual prioridad, el candidato con el mismo equipamiento que el anterior va primero', () => {
    const primero = ex('p', 'A', 'empuje_horizontal', 'Banco + Mancuernas')
    const polea = ex('polea', 'B', 'traccion_horizontal', 'Polea')
    const banco = ex('banco', 'B', 'biceps', 'Banco + mancuernas')
    expect(orderRoutine([primero, polea, banco]).map(e => e.id)).toEqual(['p', 'banco', 'polea'])
  })
  it('no pasa por encima de la prioridad: el nivel (tier) manda', () => {
    const primero = ex('p', 'A', 'empuje_horizontal', 'Banco + Mancuernas')
    const otroA = ex('a2', 'A', 'sentadilla', 'Barra')
    const banco = ex('banco', 'B', 'biceps', 'Banco + Mancuernas')
    expect(orderRoutine([primero, otroA, banco]).map(e => e.id)).toEqual(['p', 'a2', 'banco'])
  })
})

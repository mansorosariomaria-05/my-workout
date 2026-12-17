import { describe, it, expect } from 'vitest'
import { armarSemanaPlan } from './semanasPlan.js'
import { armarRutinaPlan, PLANTILLAS_PLAN } from './rutinas.js'
import { PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS } from './semana.js'
import { armarGrupos } from '../superseries.js'
import { exercises } from '../../data/exercises.js'
import { DIAS_SEMANA } from './propuesta.js'

const LUNES = '2026-12-14'
const ex = (id) => exercises.find(e => e.id === id)
const resp = (semana, minutos = 60) => ({
  objetivo: 'fuerza', clases: {}, caminata: {}, minutos, evitar: { espalda: false },
  semana: { lun: 'descanso', mar: 'descanso', mie: 'descanso', jue: 'descanso', vie: 'descanso', sab: 'descanso', dom: 'descanso', ...semana },
})
const TRACCION = ['traccion_vertical', 'traccion_horizontal']
const PECHO = ['empuje_horizontal', 'aperturas']

describe('plantillas suaves', () => {
  for (const minutos of [60, 90]) {
    it(`suave_pecho_brazos sin espalda y suave_espalda_hombros sin pecho (${minutos} min)`, () => {
      const pecho = armarRutinaPlan({ plantilla: PLANTILLA_SUAVE_PECHO_BRAZOS, lunes: LUNES, minutos })
      const espalda = armarRutinaPlan({ plantilla: PLANTILLA_SUAVE_ESPALDA_HOMBROS, lunes: LUNES, minutos })
      expect(pecho.ids.map(id => ex(id).pattern).filter(p => TRACCION.includes(p))).toEqual([])
      expect(pecho.ids.map(id => ex(id).muscle)).not.toContain('Espalda')
      expect(espalda.ids.map(id => ex(id).pattern).filter(p => PECHO.includes(p))).toEqual([])
      expect(espalda.ids.map(id => ex(id).muscle)).not.toContain('Pecho')
    })
  }

  it('orden de las plantillas: espalda y hombros con abducción, pecho y brazos con aducción', () => {
    const p = (pl) => PLANTILLAS_PLAN[pl].map(h => h.patterns.join('|'))
    expect(p(PLANTILLA_SUAVE_ESPALDA_HOMBROS)).toEqual([
      'traccion_vertical|traccion_horizontal', 'abduccion', 'empuje_vertical', 'gemelos', 'deltoides_posterior|biceps',
      'core_flexion|core_antiextension|core_rotacion|carga', 'elevacion_lateral', 'biceps',
    ])
    expect(p(PLANTILLA_SUAVE_PECHO_BRAZOS)).toEqual([
      'empuje_horizontal', 'aduccion', 'aperturas|triceps', 'curl_femoral', 'biceps',
      'core_flexion|core_antiextension|core_rotacion|carga', 'triceps', 'elevacion_lateral',
    ])
    const espalda = armarRutinaPlan({ plantilla: PLANTILLA_SUAVE_ESPALDA_HOMBROS, lunes: LUNES })
    const pecho = armarRutinaPlan({ plantilla: PLANTILLA_SUAVE_PECHO_BRAZOS, lunes: LUNES })
    expect(ex(espalda.ids[1]).pattern).toBe('abduccion')
    expect(ex(pecho.ids[1]).pattern).toBe('aduccion')
  })

  it('sin aducción disponible, pecho y brazos usa abducción', () => {
    const sinAduccion = exercises.filter(e => e.pattern === 'aduccion').map(e => e.id)
    const pecho = armarRutinaPlan({ plantilla: PLANTILLA_SUAVE_PECHO_BRAZOS, lunes: LUNES, neverIds: sinAduccion })
    expect(ex(pecho.huecos[2]).pattern).toBe('abduccion')
  })

  it('los dos primeros pares siguen siendo abajo + arriba', () => {
    for (const plantilla of [PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS]) {
      const r = armarRutinaPlan({ plantilla, lunes: LUNES })
      const grupos = armarGrupos(r.ids.map(id => ({ exerciseId: id })))
      expect(grupos.slice(0, 2).map(g => g.tipo)).toEqual(['par', 'par'])
    }
  })
})

describe('sin ejercicios repetidos en la semana', () => {
  const rutinasEnOrden = (semana) => DIAS_SEMANA.map(d => semana.rutinas[d]?.ids ?? null)

  for (const [nombre, dias, minutos] of [
    ['3 gimnasios', { lun: 'gimnasio', mie: 'gimnasio', vie: 'gimnasio', sab: 'running_largo' }, 60],
    ['4 gimnasios', { lun: 'gimnasio', mar: 'gimnasio', jue: 'gimnasio', vie: 'gimnasio', sab: 'running' }, 60],
    ['5 gimnasios a 90 min', { lun: 'gimnasio', mar: 'gimnasio', mie: 'gimnasio', jue: 'gimnasio', vie: 'gimnasio' }, 90],
  ]) {
    it(`${nombre}: ningún ejercicio en dos sesiones (y nunca en días seguidos)`, () => {
      const { semana } = armarSemanaPlan({ respuestas: resp(dias, minutos), lunes: LUNES })
      const listas = rutinasEnOrden(semana)
      for (let i = 0; i < 6; i++) {
        if (listas[i] && listas[i + 1]) expect(listas[i].filter(id => listas[i + 1].includes(id))).toEqual([])
      }
      const todos = listas.filter(Boolean).flat()
      if (minutos === 60) expect(new Set(todos).size).toBe(todos.length)
    })
  }

  it('los principales de cada plantilla no se repiten entre plantillas y ganan sobre los accesorios', () => {
    const { semana } = armarSemanaPlan({ respuestas: resp({ lun: 'gimnasio', mar: 'gimnasio', jue: 'gimnasio', vie: 'gimnasio' }), lunes: LUNES })
    const rutinas = Object.values(semana.rutinas)
    const principales = rutinas.flatMap(r => r.principales)
    expect(new Set(principales).size).toBe(principales.length)
    for (const r of rutinas) {
      const accesorios = r.ids.filter(id => !r.principales.includes(id))
      expect(accesorios.filter(id => principales.includes(id))).toEqual([])
    }
  })
})

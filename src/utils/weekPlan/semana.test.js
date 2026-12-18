import { describe, it, expect } from 'vitest'
import { armarSemana } from './semana.js'
import { propuestaSemana } from './propuesta.js'

const LUNES = '2026-12-14'
const DESCANSO = { lun: 'descanso', mar: 'descanso', mie: 'descanso', jue: 'descanso', vie: 'descanso', sab: 'descanso', dom: 'descanso' }
const resp = (semana, over = {}) => ({ objetivo: 'fuerza', semana: { ...DESCANSO, ...semana }, clases: {}, caminata: {}, minutos: 60, evitar: { espalda: false }, ...over })
const dia = (s, key) => s.dias.find(d => d.dia === key)

describe('armarSemana', () => {
  it('propuesta para fuerza con 4: tipos, fechas, caminata, planificadas y extra', () => {
    const { semana, caminata } = propuestaSemana('fuerza', 4)
    const s = armarSemana(resp(semana, { caminata }), LUNES)
    expect(s.lunes).toBe(LUNES)
    expect(s.dias.map(d => [d.dia, d.fecha, d.tipo])).toEqual([
      ['lun', '2026-12-14', 'gimnasio'], ['mar', '2026-12-15', 'running'], ['mie', '2026-12-16', 'descanso'],
      ['jue', '2026-12-17', 'gimnasio'], ['vie', '2026-12-18', 'descanso'], ['sab', '2026-12-19', 'running_largo'],
      ['dom', '2026-12-20', 'extra'],
    ])
    expect(dia(s, 'lun')).toEqual({ dia: 'lun', fecha: '2026-12-14', tipo: 'gimnasio', caminata: false })
    expect(dia(s, 'mar')).toEqual({ dia: 'mar', fecha: '2026-12-15', tipo: 'running' })
    expect(s.planificadas).toBe(4)
    expect(s.extra).toBe('dom')
  })

  it('las fechas cruzan de mes y de año', () => {
    const s = armarSemana(resp({ lun: 'gimnasio' }), '2026-12-28')
    expect(s.dias.map(d => d.fecha)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })

  it('clase con su tipo', () => {
    const s = armarSemana(resp({ mie: 'clase', vie: 'clase', dom: 'extra' }, { clases: { mie: 'Strong', vie: 'Pilates' } }), LUNES)
    expect(dia(s, 'mie')).toEqual({ dia: 'mie', fecha: '2026-12-16', tipo: 'clase', claseTipo: 'Strong' })
    expect(dia(s, 'vie').claseTipo).toBe('Pilates')
    expect(s.planificadas).toBe(2)
    expect(s.extra).toBe('dom')
  })

  it('días anteriores al inicio del plan: fuera del plan', () => {
    const s = armarSemana(resp({ lun: 'gimnasio', jue: 'gimnasio', dom: 'extra' }), LUNES, { inicio: '2026-12-17' })
    expect(dia(s, 'lun')).toEqual({ dia: 'lun', fecha: '2026-12-14', tipo: 'gimnasio', antesDelPlan: true })
    expect(dia(s, 'jue').antesDelPlan).toBeUndefined()
    expect(s.planificadas).toBe(1)
  })

  it('respuestas v1: se convierten antes', () => {
    const v1 = { objetivoPrincipal: 'masa', diasDisponibles: ['lun', 'mie', 'vie'], minutosPorSesion: 45,
      actividadesFijas: [{ dia: 'mie', tipo: 'clase', nombre: 'Hyrox' }] }
    const s = armarSemana(v1, LUNES)
    expect(dia(s, 'mie')).toMatchObject({ tipo: 'clase', claseTipo: 'Hyrox' })
    expect(dia(s, 'lun').tipo).toBe('gimnasio')
    expect(dia(s, 'lun').caminata).toBe(true) // músculo con 3, sin running
    expect(s.planificadas).toBe(3)
  })

  it('respuestas vacías o sin semana → null', () => {
    expect(armarSemana(null, LUNES)).toBeNull()
    expect(armarSemana(undefined, LUNES)).toBeNull()
    expect(armarSemana({}, LUNES)).toBeNull()
    expect(armarSemana({ objetivo: 'fuerza', semana: null }, LUNES)).toBeNull()
  })
})

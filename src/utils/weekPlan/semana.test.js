import { describe, it, expect } from 'vitest'
import {
  armarSemana, diasFuertes, PLANTILLA_CADERA_TRACCION, PLANTILLA_RODILLA_EMPUJE, PLANTILLA_SUAVE_ESPALDA_HOMBROS,
  PLANTILLA_SUAVE_PECHO_BRAZOS,
} from './semana.js'
import { propuestaSemana } from './propuesta.js'
import { weekNumber } from '../weekRotation.js'

const LUNES = '2026-12-14'
const DESCANSO = { lun: 'descanso', mar: 'descanso', mie: 'descanso', jue: 'descanso', vie: 'descanso', sab: 'descanso', dom: 'descanso' }
const resp = (semana, over = {}) => ({ objetivo: 'fuerza', semana: { ...DESCANSO, ...semana }, clases: {}, caminata: {}, minutos: 60, evitar: { espalda: false }, ...over })
const dia = (s, key) => s.dias.find(d => d.dia === key)
const plantilla = (s, key) => dia(s, key).sesion?.plantilla

describe('armarSemana', () => {
  it('propuesta para fuerza con 4: Lun fuertes cadera_traccion, Jue fuertes rodilla_empuje con saltos', () => {
    const { semana, caminata } = propuestaSemana('fuerza', 4)
    const s = armarSemana(resp(semana, { caminata }), LUNES)
    expect(s.lunes).toBe(LUNES)
    expect(s.dias.map(d => [d.dia, d.fecha, d.tipo])).toEqual([
      ['lun', '2026-12-14', 'gimnasio'], ['mar', '2026-12-15', 'running'], ['mie', '2026-12-16', 'descanso'],
      ['jue', '2026-12-17', 'gimnasio'], ['vie', '2026-12-18', 'descanso'], ['sab', '2026-12-19', 'running_largo'],
      ['dom', '2026-12-20', 'extra'],
    ])
    expect(dia(s, 'lun')).toEqual({ dia: 'lun', fecha: '2026-12-14', tipo: 'gimnasio', caminata: false,
      sesion: { orden: 1, piernas: 'fuertes', plantilla: 'cadera_traccion', saltos: false } })
    expect(dia(s, 'jue').sesion).toEqual({ orden: 2, piernas: 'fuertes', plantilla: 'rodilla_empuje', saltos: true })
    expect(dia(s, 'mar')).toEqual({ dia: 'mar', fecha: '2026-12-15', tipo: 'running' })
    expect(s.planificadas).toBe(4)
    expect(s.extra).toBe('dom')
  })

  it('las fechas cruzan de mes y de año', () => {
    const s = armarSemana(resp({ lun: 'gimnasio' }), '2026-12-28')
    expect(s.dias.map(d => d.fecha)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })

  it('4 gimnasios sin running: fuertes Lun y Jue (sin saltos), Mar y Vie suaves; caminata según respuestas', () => {
    const s = armarSemana(resp({ lun: 'gimnasio', mar: 'gimnasio', jue: 'gimnasio', vie: 'gimnasio' }, { caminata: { lun: true, vie: true } }), LUNES)
    expect(dia(s, 'lun').sesion).toEqual({ orden: 1, piernas: 'fuertes', plantilla: PLANTILLA_CADERA_TRACCION, saltos: false })
    expect(dia(s, 'mar').sesion).toEqual({ orden: 2, piernas: 'suaves', plantilla: PLANTILLA_SUAVE_ESPALDA_HOMBROS, saltos: false })
    expect(dia(s, 'jue').sesion).toEqual({ orden: 3, piernas: 'fuertes', plantilla: PLANTILLA_RODILLA_EMPUJE, saltos: false })
    expect(dia(s, 'vie').sesion).toEqual({ orden: 4, piernas: 'suaves', plantilla: PLANTILLA_SUAVE_PECHO_BRAZOS, saltos: false })
    expect(['lun', 'mar', 'jue', 'vie'].map(d => dia(s, d).caminata)).toEqual([true, false, false, true])
    expect(s.planificadas).toBe(4)
    expect(s.extra).toBeNull()
  })

  it('3 gimnasios seguidos (Lun, Mar, Mié): fuertes Lun y Mié; Mar suave', () => {
    const s = armarSemana(resp({ lun: 'gimnasio', mar: 'gimnasio', mie: 'gimnasio' }), LUNES)
    expect(['lun', 'mar', 'mie'].map(d => plantilla(s, d))).toEqual([PLANTILLA_CADERA_TRACCION, PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_RODILLA_EMPUJE])
    expect(dia(s, 'mar').sesion.piernas).toBe('suaves')
  })

  it('5 gimnasios: las suaves se alternan', () => {
    const s = armarSemana(resp({ lun: 'gimnasio', mar: 'gimnasio', mie: 'gimnasio', jue: 'gimnasio', vie: 'gimnasio' }), LUNES)
    // Pares con separación 3: lun-jue, lun-vie (Vie→Lun), mar-vie; gana el más temprano: lun-jue.
    expect(['lun', 'mar', 'mie', 'jue', 'vie'].map(d => plantilla(s, d))).toEqual([
      PLANTILLA_CADERA_TRACCION, PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS, PLANTILLA_RODILLA_EMPUJE, PLANTILLA_SUAVE_ESPALDA_HOMBROS,
    ])
    expect(s.dias.filter(d => d.sesion).map(d => d.sesion.orden)).toEqual([1, 2, 3, 4, 5])
  })

  it('6 gimnasios: las suaves se repiten', () => {
    const s = armarSemana(resp({ lun: 'gimnasio', mar: 'gimnasio', mie: 'gimnasio', jue: 'gimnasio', vie: 'gimnasio', sab: 'gimnasio' }), LUNES)
    expect(['lun', 'mar', 'mie', 'jue', 'vie', 'sab'].map(d => plantilla(s, d))).toEqual([
      PLANTILLA_CADERA_TRACCION, PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS, PLANTILLA_RODILLA_EMPUJE,
      PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS,
    ])
  })

  it('desempate: evita el día antes del running largo aunque haya un par más temprano', () => {
    // Lun-Jue y Jue-Dom están separados 3 días; Lun es el día antes del largo (Mar), así que ganan Jue y Dom.
    const s = armarSemana(resp({ lun: 'gimnasio', mar: 'running_largo', jue: 'gimnasio', dom: 'gimnasio' }), LUNES)
    expect(plantilla(s, 'jue')).toBe(PLANTILLA_CADERA_TRACCION)
    expect(plantilla(s, 'dom')).toBe(PLANTILLA_RODILLA_EMPUJE)
    expect(dia(s, 'dom').sesion.saltos).toBe(true)
    expect(plantilla(s, 'lun')).toBe(PLANTILLA_SUAVE_ESPALDA_HOMBROS)
    // Sin el largo, gana el par más temprano.
    expect(diasFuertes([0, 3, 6])).toEqual([0, 3])
  })

  it('2 gimnasios seguidos (Lun, Mar): los dos fuertes', () => {
    const s = armarSemana(resp({ lun: 'gimnasio', mar: 'gimnasio', jue: 'running' }), LUNES)
    expect(dia(s, 'lun').sesion).toEqual({ orden: 1, piernas: 'fuertes', plantilla: PLANTILLA_CADERA_TRACCION, saltos: false })
    expect(dia(s, 'mar').sesion).toEqual({ orden: 2, piernas: 'fuertes', plantilla: PLANTILLA_RODILLA_EMPUJE, saltos: true })
  })

  it('1 gimnasio: fuerte y alterna entre dos lunes seguidos', () => {
    const r = resp({ mie: 'gimnasio', sab: 'running' })
    const a = armarSemana(r, LUNES)
    const b = armarSemana(r, '2026-12-21')
    expect(weekNumber('2026-12-21') - weekNumber(LUNES)).toBe(1)
    const esperado = (lunes) => (weekNumber(lunes) % 2 === 0 ? PLANTILLA_CADERA_TRACCION : PLANTILLA_RODILLA_EMPUJE)
    expect(plantilla(a, 'mie')).toBe(esperado(LUNES))
    expect(plantilla(b, 'mie')).toBe(esperado('2026-12-21'))
    expect(plantilla(a, 'mie')).not.toBe(plantilla(b, 'mie'))
    for (const s of [a, b]) {
      expect(dia(s, 'mie').sesion.piernas).toBe('fuertes')
      expect(dia(s, 'mie').sesion.saltos).toBe(plantilla(s, 'mie') === PLANTILLA_RODILLA_EMPUJE)
    }
  })

  it('clase con su tipo; sin gimnasio no hay sesiones', () => {
    const s = armarSemana(resp({ mie: 'clase', vie: 'clase', dom: 'extra' }, { clases: { mie: 'Strong', vie: 'Pilates' } }), LUNES)
    expect(dia(s, 'mie')).toEqual({ dia: 'mie', fecha: '2026-12-16', tipo: 'clase', claseTipo: 'Strong' })
    expect(dia(s, 'vie').claseTipo).toBe('Pilates')
    expect(s.dias.some(d => d.sesion)).toBe(false)
    expect(s.planificadas).toBe(2)
    expect(s.extra).toBe('dom')
  })

  it('respuestas v1: se convierten antes', () => {
    const v1 = { objetivoPrincipal: 'masa', diasDisponibles: ['lun', 'mie', 'vie'], minutosPorSesion: 45,
      actividadesFijas: [{ dia: 'mie', tipo: 'clase', nombre: 'Hyrox' }] }
    const s = armarSemana(v1, LUNES)
    expect(dia(s, 'mie')).toMatchObject({ tipo: 'clase', claseTipo: 'Hyrox' })
    expect(dia(s, 'lun').sesion.plantilla).toBe(PLANTILLA_CADERA_TRACCION)
    expect(dia(s, 'vie').sesion.plantilla).toBe(PLANTILLA_RODILLA_EMPUJE)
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

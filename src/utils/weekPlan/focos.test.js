// Focos de la semana (focos.js) y el auditor entre semanas (diaAnterior / diaSiguiente).
import { describe, it, expect } from 'vitest'
import {
  FOCOS, ORDEN_FOCOS, EXTRAS_ZONA, focosDeLaSemana, nombreFoco, composicionFoco, focosQueCubre, asignarFocos, SIN_ESPALDA, semanaParaAuditar,
} from './focos.js'
import { auditarSemana } from './auditor.js'
import { resumirSesion, ejercicio, zonaEn } from './musculos.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const fecha = (d) => addDays(LUNES, DIAS.indexOf(d))
const DOMINGO_ANTERIOR = addDays(LUNES, -1)
const hecho = (pares) => ({ type: 'fuerza', exercises: pares.map(([exerciseId, n]) => ({ exerciseId, sets: Array.from({ length: n }, () => ({ reps: 10, weight: 20 })) })) })
// Semana: gimnasio en `gym`, running largo en `largo`; los días antes de `desde`, descanso (fuera del plan).
const semana = (gym, largo = null) => DIAS.map(d => ({ fecha: fecha(d), tipo: gym.includes(d) ? 'gimnasio' : d === largo ? 'running_largo' : 'descanso' }))
const combinaciones = (lista, k) => {
  if (k === 0) return [[]]
  const out = []
  for (let i = 0; i <= lista.length - k; i++) for (const r of combinaciones(lista.slice(i + 1), k - 1)) out.push([lista[i], ...r])
  return out
}
const auditar = ({ dias, hechos = [], diaAnterior = null, prioridades = [] }, res) =>
  auditarSemana({ dias: semanaParaAuditar({ dias, hechos, asignacion: res.asignacion }), prioridades, diaAnterior })

// Foco original de una versión sin espalda (BN → B).
const base = (k) => Object.keys(SIN_ESPALDA).find(x => SIN_ESPALDA[x].includes(k)) ?? k

describe('focos', () => {
  it('cantidad de días → focos', () => {
    expect(focosDeLaSemana(1, 0)).toEqual(['FA'])
    expect(focosDeLaSemana(1, 1)).toEqual(['FB'])
    expect(focosDeLaSemana(2)).toEqual(['FA', 'FB'])
    expect(focosDeLaSemana(3)).toEqual(['A', 'B', 'C'])
    expect(focosDeLaSemana(4)).toEqual(['A', 'B', 'C', 'D'])
    expect(focosDeLaSemana(5)).toEqual(['A', 'B', 'C', 'D', 'S1'])
    expect(focosDeLaSemana(6)).toEqual(['A', 'B', 'C', 'D', 'S1', 'S2'])
  })
  it('nombres de las sesiones (solo músculos); FA y FB con nombreSesion', () => {
    expect(['A', 'B', 'C', 'D', 'S1', 'S2'].map(k => nombreFoco(k))).toEqual([
      'Glúteos y Pecho', 'Cuádriceps y Hombros', 'Isquios y Espalda', 'Abductores y Brazos', 'Espalda y Pecho', 'Hombros y Brazos',
    ])
    for (const k of ['FA', 'FB']) expect(nombreFoco(k)).toMatch(/\S/)
    expect(FOCOS.S1.soloArriba && FOCOS.S2.soloArriba).toBe(true)
    expect(ORDEN_FOCOS).toEqual(['A', 'B', 'C', 'D', 'S1', 'S2', 'FA', 'FAP', 'FB', 'AN', 'BN', 'BP', 'BL', 'CN'])
    expect(['AN', 'BN', 'BP', 'BL', 'CN'].map(k => nombreFoco(k))).toEqual(['Glúteos y Pecho', 'Cuádriceps y Hombros', 'Cuádriceps y Pecho', 'Cuádriceps y Hombros', 'Isquios y Brazos'])
  })
  it('cada composición respeta su foco', () => {
    const r = (k, v = 0) => resumirSesion({ ids: composicionFoco(k, v) })
    expect(r('A').piernasPesado).toEqual(['cadera'])
    expect(ejercicio(composicionFoco('A')[0]).pattern).toBe('empuje_cadera')
    expect(r('A').musculos).toMatchObject({ Pecho: 3, Espalda: 3 })
    expect(r('B').piernasPesado).toEqual(['rodilla'])
    expect(r('B').tiposEspalda).toEqual(['traccion_vertical'])
    expect(r('C').piernasPesado).toEqual(['cadera'])
    expect(['bisagra', 'curl_femoral']).toContain(ejercicio(composicionFoco('C')[0]).pattern)
    for (const v of [0, 1]) expect(r('D', v).piernasPesado).toEqual([])
    for (const k of ['S1', 'S2']) { expect(r(k).abajo).toBe(false); expect(r(k).arriba).toBe(true) }
    expect(r('FA').piernasPesado).toEqual(['cadera'])
    expect(r('FA').traccion).toBeGreaterThan(0)
    expect(r('FB').piernasPesado).toEqual(['rodilla'])
    expect([r('FB').empuje > 0, r('FB').traccion > 0]).toEqual([true, true])
  })
  it('ningún ejercicio se repite entre focos que pueden ir en la misma semana (primeras variantes; la segunda D y los extras los cuida H8)', () => {
    const semanaGrande = ['A', 'B', 'C', 'D', 'S1', 'S2'].flatMap(k => FOCOS[k].composiciones[0])
    const chicos = ['FA', 'FB', 'D', 'S1'].flatMap(k => FOCOS[k].composiciones[0])
    const todos = Object.values(FOCOS).flatMap(f => f.composiciones.flat())
    for (const ids of [semanaGrande, chicos]) expect(new Set(ids).size).toBe(ids.length)
    for (const id of todos) expect(ejercicio(id), id).not.toBeNull()
    // Cada extra existe y es de su zona.
    for (const [z, ids] of Object.entries(EXTRAS_ZONA)) {
      for (const id of ids) expect(zonaEn(z, resumirSesion({ ids: [id] })), `${z} ${id}`).toBe(true)
    }
    expect(FOCOS.D.composiciones[1].filter(id => FOCOS.D.composiciones[0].includes(id))).toEqual([])
  })
  it('lo hecho cubre focos: cadera pesada → A, C o FA', () => {
    expect(focosQueCubre(resumirSesion(hecho([['glut_01', 3], ['esp_04', 3]])))).toEqual(['A', 'C', 'FA'])
    expect(focosQueCubre(resumirSesion(hecho([['pec_01', 3]])))).toEqual(['S1', 'S2'])
  })
})

describe('auditor entre semanas (diaAnterior)', () => {
  const lunesCadera = [{ fecha: LUNES, tipo: 'gimnasio', sesiones: [{ ids: ['glut_01', 'pec_01', 'esp_04'] }] }]
  it('H1: cadera pesada el domingo anterior y el lunes', () => {
    const diaAnterior = { fecha: DOMINGO_ANTERIOR, sesiones: [hecho([['isq_01', 3]])] }
    expect(auditarSemana({ dias: lunesCadera }).duras.filter(x => x.codigo === 'H1')).toEqual([])
    expect(auditarSemana({ dias: lunesCadera, diaAnterior }).duras.filter(x => x.codigo === 'H1')).toHaveLength(1)
  })
  it('H2 y H7 también miran el domingo anterior; las reglas de la semana no lo cuentan', () => {
    const diaAnterior = { fecha: DOMINGO_ANTERIOR, sesiones: [{ ids: ['pec_02', 'isq_02', 'esp_03'] }] }
    const r = auditarSemana({ dias: [{ fecha: LUNES, tipo: 'gimnasio', sesiones: [{ ids: ['pec_01', 'isq_01', 'esp_01'] }] }], diaAnterior })
    expect(r.duras.map(x => x.codigo).sort()).toEqual(['H1', 'H2', 'H2', 'H7']) // pecho, espalda vertical/vertical, carga lumbar
    expect(r.duras.every(x => x.dia === LUNES)).toBe(true)
    // H8: el domingo anterior no cuenta como repetido.
    const rep = auditarSemana({ dias: lunesCadera, diaAnterior: { fecha: DOMINGO_ANTERIOR, sesiones: [{ ids: ['pec_01'] }] } })
    expect(rep.duras.filter(x => x.codigo === 'H8')).toEqual([])
  })
  it('un domingo anterior que no es el día de antes no se compara', () => {
    const diaAnterior = { fecha: addDays(LUNES, -2), sesiones: [hecho([['isq_01', 3]])] }
    expect(auditarSemana({ dias: lunesCadera, diaAnterior }).duras).toEqual([])
  })
})

describe('asignarFocos: ejemplos', () => {
  it('3 días con running largo el sábado: A, B y C sin choques', () => {
    const { asignacion, avisos } = asignarFocos({ dias: semana(['lun', 'mie', 'vie'], 'sab') })
    expect(asignacion.map(a => base(a.foco)).sort()).toEqual(['A', 'B', 'C'])
    expect(avisos).toEqual([])
  })
  it('4 días con running largo el sábado: el viernes (antes del largo) va liviano', () => {
    const { asignacion } = asignarFocos({ dias: semana(['lun', 'mar', 'jue', 'vie'], 'sab') })
    expect(asignacion.find(a => a.fecha === fecha('vie')).foco).toBe('D')
    expect(asignacion.map(a => base(a.foco)).sort()).toEqual(['A', 'B', 'C', 'D'])
  })
  it('principal A y B: los dos días de cadera (A y C) usan principales distintos', () => {
    const { asignacion } = asignarFocos({ dias: semana(['lun', 'mie', 'vie']) })
    const cadera = asignacion.filter(a => ['A', 'C'].includes(base(a.foco))).map(a => a.principal)
    expect(cadera.sort()).toEqual(['A', 'B'])
    expect(asignacion.find(a => base(a.foco) === 'B').principal).toBe('A')
    expect(asignacion.find(a => base(a.foco) === 'B').nombre).toBe('Cuádriceps y Hombros')
  })
  it('versiones sin espalda: mantienen abajo y arriba, sin espalda como principal', () => {
    for (const k of Object.values(SIN_ESPALDA).flat()) {
      const r = resumirSesion({ ids: composicionFoco(k) })
      expect([r.abajo, r.arriba, r.musculos.Espalda], k).toEqual([true, true, undefined])
      expect(r.piernasPesado, k).toEqual([FOCOS[k].patron])
    }
  })
  it('3 días seguidos: el del medio va sin espalda; sin días pegados, los focos originales', () => {
    expect(asignarFocos({ dias: semana(['mie', 'jue', 'vie']) }).asignacion.map(a => a.foco)).toEqual(['A', 'BN', 'C'])
    const separados = asignarFocos({ dias: semana(['lun', 'mie', 'vie']) }).asignacion.map(a => a.foco)
    expect([...separados].sort()).toEqual(['A', 'B', 'C'])
  })
  it('prioridades: suma la zona en otro día para que quede en 2 días no seguidos', () => {
    const { asignacion } = asignarFocos({ dias: semana(['mar', 'jue']), prioridades: ['brazos'] })
    expect(asignacion.map(a => a.foco)).toEqual(['FA', 'FB'])
    expect(asignacion.map(a => a.extras)).toEqual([['brazos'], ['brazos']])
  })
  it('lo hecho descuenta: una sesión libre con Hip Thrust y Remo cubre el foco de cadera', () => {
    const hechos = [{ fecha: fecha('lun'), sesiones: [hecho([['glut_01', 3], ['esp_04', 3]])] }]
    const { asignacion } = asignarFocos({ dias: semana(['mie', 'vie']), hechos })
    expect(asignacion.map(a => a.foco)).not.toContain('A')
    expect(asignacion).toHaveLength(2)
  })
  it('1 día: FA o FB según la semana; si no entra, el otro', () => {
    expect(asignarFocos({ dias: semana(['mie']), semanaNumero: 0 }).asignacion[0].foco).toBe('FA')
    expect(asignarFocos({ dias: semana(['mie']), semanaNumero: 1 }).asignacion[0].foco).toBe('FB')
    const diaAnterior = { fecha: DOMINGO_ANTERIOR, sesiones: [hecho([['isq_01', 3]])] }
    const res = asignarFocos({ dias: semana(['lun']), diaAnterior, semanaNumero: 0 })
    expect(res.asignacion[0].foco).toBe('FB')
    expect(res.avisos).toEqual([])
  })
  it('sin asignación válida: cambia un foco por D o S1 con aviso', () => {
    // Domingo anterior con cadera pesada y lunes, martes y miércoles: A y C (cadera) no entran sin chocar.
    const diaAnterior = { fecha: DOMINGO_ANTERIOR, sesiones: [hecho([['isq_01', 3], ['glut_02', 3]])] }
    const dias = semana(['lun', 'mar', 'mie'])
    const res = asignarFocos({ dias, diaAnterior })
    expect(res.asignacion.map(a => a.foco).some(f => f === 'D' || f === 'S1')).toBe(true)
    expect(res.asignacion[0].foco).not.toMatch(/^(A|C)$/)
    expect(res.avisos[0]).toContain('más liviano')
    expect(auditar({ dias, diaAnterior }, res).duras).toEqual([])
  })
  it('sin asignación válida: descanso sugerido con aviso (nunca violaciones duras)', () => {
    // El domingo anterior tuvo de todo: cualquier sesión el lunes choca con algo.
    const diaAnterior = { fecha: DOMINGO_ANTERIOR, sesiones: [hecho([['glut_01', 3], ['cua_09', 3], ['pec_01', 3], ['hom_01', 3], ['bic_01', 3], ['tri_01', 3], ['esp_01', 3], ['esp_04', 3], ['isq_01', 3]])] }
    const dias = semana(['lun'])
    const res = asignarFocos({ dias, diaAnterior })
    expect(res.asignacion).toEqual([expect.objectContaining({ fecha: LUNES, foco: null, descansoSugerido: true })])
    expect(res.avisos[0]).toContain('conviene descansar')
    expect(auditar({ dias, diaAnterior }, res).duras).toEqual([])
  })
})

// ─── Criterio de aceptación: 0 violaciones duras en todas las combinaciones ───────────────────────────────────
const PRIORIDADES = [[], ['gluteos'], ['gluteos', 'piernas'], ['espalda', 'brazos'], ['hombros', 'pecho']]
const LIBRE = hecho([['glut_01', 3], ['esp_04', 3]]) // sesión libre con Hip Thrust y Remo
const DOMINGO_CADERA = { fecha: DOMINGO_ANTERIOR, sesiones: [hecho([['isq_01', 3], ['glut_02', 3]])] }

function escenarios() {
  const out = []
  // Empezando el lunes: cualquier combinación de 1 a 6 días, con y sin domingo anterior de cadera pesada.
  for (let k = 1; k <= 6; k++) for (const gym of combinaciones(DIAS, k)) {
    for (const largo of [null, ...DIAS.filter(d => !gym.includes(d))]) {
      for (const diaAnterior of [null, DOMINGO_CADERA]) out.push({ dias: semana(gym, largo), diaAnterior, hechos: [] })
    }
  }
  // Empezando el lunes con una sesión libre hecha el lunes: gimnasio entre martes y domingo.
  for (let k = 1; k <= 5; k++) for (const gym of combinaciones(DIAS.slice(1), k)) {
    for (const largo of [null, ...DIAS.slice(1).filter(d => !gym.includes(d))]) {
      out.push({ dias: semana(gym, largo), diaAnterior: null, hechos: [{ fecha: fecha('lun'), sesiones: [LIBRE] }] })
    }
  }
  // Empezando el jueves (lunes a miércoles fuera del plan), con y sin la sesión libre del miércoles.
  for (let k = 1; k <= 4; k++) for (const gym of combinaciones(DIAS.slice(3), k)) {
    for (const largo of [null, ...DIAS.slice(3).filter(d => !gym.includes(d))]) {
      for (const hechos of [[], [{ fecha: fecha('mie'), sesiones: [LIBRE] }]]) out.push({ dias: semana(gym, largo), diaAnterior: null, hechos })
    }
  }
  return out
}

describe('asignarFocos: criterio de aceptación', () => {
  const todos = escenarios()
  for (const prioridades of PRIORIDADES) {
    it(`0 violaciones duras en ${todos.length} semanas, prioridades [${prioridades.join(', ')}]`, () => {
      let descansos = 0
      for (const e of todos) {
        const res = asignarFocos({ ...e, prioridades, semanaNumero: 1 })
        const duras = auditar({ ...e, prioridades }, res).duras
        expect(duras, JSON.stringify({ dias: e.dias.map(d => d.tipo), hechos: e.hechos.length, anterior: !!e.diaAnterior, res: res.asignacion.map(a => a.foco) })).toEqual([])
        // Cada día de gimnasio que faltaba tiene foco o descanso sugerido.
        const pendientes = e.dias.filter(d => d.tipo === 'gimnasio' && !e.hechos.some(h => h.fecha === d.fecha)).map(d => d.fecha)
        expect(res.asignacion.map(a => a.fecha)).toEqual(pendientes)
        descansos += res.asignacion.filter(a => a.descansoSugerido).length
      }
      expect(descansos).toBeLessThan(todos.length) // casi nunca hace falta descansar
    }, 300000)
  }
})

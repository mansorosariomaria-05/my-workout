// Casos de la sección 15 de docs/ESPECIFICACION_MOTOR.md que no tenían un test propio.
import { describe, it, expect } from 'vitest'
import { armarSemanaPlan, rehacerDesdeHoy, revisarSemanaActual, idsDeSesion } from './semanasPlan.js'
import { propuestaSemana, REPARTO } from './propuesta.js'
import { estadoHoy } from './inicioPlan.js'
import { auditarSemana, conResumen, conflictosPar } from './auditor.js'
import { semanaParaAuditarReal } from './ejerciciosFoco.js'
import { ejercicio } from './musculos.js'
import { addDays } from '../weeks.js'
import { CARGA_LUMBAR_IDS } from '../routineGenerator.js'
import { respuestas, medir, simular, resumenBarrido, armarEscenario, ESCENARIOS, LUNES } from '../../../scripts/simular-semanas.mjs'

const OBJETIVOS_REPARTO = Object.keys(REPARTO)
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const fecha = (dia) => addDays(LUNES, DIAS.indexOf(dia))
const hecho = (dia, ids) => ({
  id: dia, type: 'fuerza', date: fecha(dia),
  exercises: ids.map(id => ({ exerciseId: id, muscle: ejercicio(id).muscle, sets: Array.from({ length: 3 }, () => ({ reps: 10, weight: 10 })) })),
})

describe('prioridad que no puede aparecer dos veces sin romper la recuperación', () => {
  it('3 días seguidos con glúteos y hombros: semana completa, 0 duras, y lo informa', () => {
    const gym = ['lun', 'mar', 'mie']
    const prioridades = ['gluteos', 'hombros']
    const { semana } = armarSemanaPlan({ respuestas: respuestas(gym, { prioridades }), lunes: LUNES })
    const m = medir({ semana }, { gym, prioridades })
    expect([m.perdidos, m.sinPlan, m.acortada]).toEqual([0, 0, false])
    expect(semana.prioridadesLimitadas).toHaveLength(1)
    expect(m.duras.filter(x => !x.startsWith('H5'))).toEqual([])
    expect(semana.aviso).toMatch(/una sola vez o en días pegados/)
  })
  it('un día ya entrenado sin la zona: el que queda no se pierde, la incluye y la semana guardada sigue valiendo', () => {
    const resp = respuestas(['jue', 'sab'], { prioridades: ['pecho'] })
    const inicio = fecha('jue')
    const primera = armarSemanaPlan({ respuestas: resp, lunes: LUNES, hoy: inicio, inicio })
    const workouts = [hecho('jue', ['glut_02', 'esp_06', 'cua_07', 'hom_06', 'gem_03', 'isq_04'])]
    const { semana, bloque } = rehacerDesdeHoy({ respuestas: resp, lunes: LUNES, hoy: fecha('vie'), inicio, guardada: primera.semana, bloque: primera.bloque, workouts })
    expect(semana.dias.filter(d => d.descansoSugerido || d.noDisponible)).toEqual([])
    expect(semana.prioridadesLimitadas).toEqual(['pecho'])
    expect(semana.rutinas.sab.ids.some(id => ejercicio(id).muscle === 'Pecho')).toBe(true)
    expect(semana.aviso).toContain('Pecho')
    const plan = { respuestas: resp, inicio, bloque, semanas: { [LUNES]: semana } }
    expect(revisarSemanaActual({ plan, lunes: LUNES, hoy: fecha('vie'), workouts, neverIds: [] })).toBe(plan)
  })
  it('2 días pegados: no se exige, pero se avisa; si la prioridad entra dos veces, no hay aviso', () => {
    const armar = (gym) => armarSemanaPlan({ respuestas: respuestas(gym, { prioridades: ['pecho'] }), lunes: LUNES }).semana
    expect(armar(['lun', 'mar']).aviso).toContain('Pecho')
    expect(armar(['lun', 'mar']).prioridadesLimitadas).toBeUndefined()
    expect(armar(['lun', 'jue']).aviso).toBeNull()
  })
})

describe('7 días: el extra es liviano', () => {
  it('con cada objetivo, lo que ofrece el día extra no choca con los vecinos ni pasa de la versión corta', () => {
    for (const objetivo of OBJETIVOS_REPARTO) {
      const { semana: tipos, caminata } = propuestaSemana(objetivo, 7)
      const extra = DIAS.find(d => tipos[d] === 'extra')
      expect(extra, objetivo).toBeTruthy()
      const resp = { version: 2, objetivo, dias: 7, semana: tipos, clases: {}, caminata, minutos: 60, evitar: { espalda: false }, prioridades: [] }
      const { semana } = armarSemanaPlan({ respuestas: resp, lunes: LUNES })
      const antes = DIAS.slice(0, DIAS.indexOf(extra)).filter(d => semana.rutinas[d])
      const workouts = antes.map(d => hecho(d, semana.rutinas[d].ids))
      const plan = { respuestas: resp, semanas: { [LUNES]: semana } }
      const e = estadoHoy({ plan, lunes: LUNES, hoy: fecha(extra), workouts })
      expect(e.estado, objetivo).toBe('extra')
      expect(e.runningSuave.state.detail.runType).toBe('suave')
      if (!e.gimnasioCorto) continue
      const r = semana.rutinas[e.gimnasioCorto.state.plan.dia]
      const ids = idsDeSesion(r, { corta: true })
      expect(ids.reduce((a, id) => a + r.series[id], 0), objetivo).toBeLessThanOrEqual(15)
      const hoy = conResumen({ fecha: fecha(extra), sesiones: [{ ids, series: r.series }] })
      const i = DIAS.indexOf(extra)
      const vecinos = [DIAS[i - 1], DIAS[i + 1]].filter(Boolean)
      for (const d of vecinos) {
        if (tipos[d] === 'running_largo') expect(hoy.resumen.piernasPesado, objetivo).toEqual([])
        if (!semana.rutinas[d]) continue
        const v = conResumen({ fecha: fecha(d), sesiones: [{ ids: semana.rutinas[d].ids, series: semana.rutinas[d].series }] })
        expect(v.fecha < hoy.fecha ? conflictosPar(v, hoy) : conflictosPar(hoy, v), objetivo).toEqual([])
      }
    }
  })
  it('el jueves se entrenó y el sábado es el largo: solo ofrece una sesión sin choques ni piernas pesadas', () => {
    const { semana: tipos, caminata } = propuestaSemana('fuerza', 7)
    const resp = { version: 2, objetivo: 'fuerza', dias: 7, semana: tipos, clases: {}, caminata, minutos: 60, evitar: { espalda: false }, prioridades: [] }
    const { semana } = armarSemanaPlan({ respuestas: resp, lunes: LUNES })
    const workouts = ['lun', 'mar', 'mie', 'jue'].map(d => hecho(d, semana.rutinas[d].ids))
    const e = estadoHoy({ plan: { respuestas: resp, semanas: { [LUNES]: semana } }, lunes: LUNES, hoy: fecha('vie'), workouts })
    expect(e.estado).toBe('extra')
    if (!e.gimnasioCorto) return
    const r = semana.rutinas[e.gimnasioCorto.state.plan.dia]
    const dia = (f, rutina, ids) => conResumen({ fecha: f, sesiones: [{ ids, series: rutina.series }] })
    const hoy = dia(fecha('vie'), r, idsDeSesion(r, { corta: true }))
    expect(hoy.resumen.piernasPesado).toEqual([])
    expect(conflictosPar(dia(fecha('jue'), semana.rutinas.jue, semana.rutinas.jue.ids), hoy)).toEqual([])
  })
  it('sin vecinos que choquen, ofrece la versión corta', () => {
    const resp = respuestas(['lun', 'mie'])
    resp.semana.vie = 'extra'
    const { semana } = armarSemanaPlan({ respuestas: resp, lunes: LUNES })
    const workouts = ['lun', 'mie'].map(d => hecho(d, semana.rutinas[d].ids))
    const e = estadoHoy({ plan: { respuestas: resp, semanas: { [LUNES]: semana } }, lunes: LUNES, hoy: fecha('vie'), workouts })
    expect(e.gimnasioCorto.state.plan).toEqual({ lunes: LUNES, dia: 'mie', corta: true, extra: true })
  })
})

describe('running largo del sábado con 3 días de gimnasio', () => {
  const auditar = (gym) => {
    const { semana } = armarSemanaPlan({ respuestas: respuestas(gym, { largo: 'sab' }), lunes: LUNES })
    const sesiones = new Map(semana.dias.filter(d => semana.rutinas[d.dia]).map(d => [d.fecha, semana.rutinas[d.dia]]))
    return { semana, r: auditarSemana({ dias: semanaParaAuditarReal({ dias: semana.dias, sesiones }) }) }
  }
  it('si los días elegidos no lo tocan, las piernas pesadas quedan lejos del largo', () => {
    for (const gym of [['lun', 'mar', 'jue'], ['lun', 'mie', 'jue'], ['mar', 'mie', 'jue']]) {
      const { semana, r } = auditar(gym)
      expect(Object.keys(semana.rutinas)).toHaveLength(3)
      expect(r.duras).toEqual([])
      expect(r.blandas.filter(x => x.codigo === 'S1')).toEqual([])
    }
  })
  it('si se elige el viernes, la semana se arma completa y el auditor avisa con el ejercicio y qué hacer', () => {
    const { semana, r } = auditar(['lun', 'mie', 'vie'])
    expect(Object.keys(semana.rutinas)).toHaveLength(3)
    expect(r.duras).toEqual([])
    const s1 = r.blandas.filter(x => x.codigo === 'S1')
    expect(s1).toHaveLength(1)
    expect(s1[0]).toMatchObject({ dia: fecha('vie'), dias: [fecha('vie'), fecha('sab')] })
    expect(s1[0].ejercicios.length).toBeGreaterThan(0)
    expect(s1[0].ejercicios.every(id => semana.rutinas.vie.ids.includes(id))).toBe(true)
    expect(s1[0].sugerencia).toMatch(/\S/)
  })
  it('la propuesta no pone gimnasio el viernes si hay otro día', () => {
    for (const objetivo of OBJETIVOS_REPARTO) for (const n of [5, 6]) {
      const { semana } = propuestaSemana(objetivo, n)
      if (semana.sab === 'running_largo' && n === 5) expect(semana.vie, `${objetivo} ${n}`).not.toBe('gimnasio')
    }
  })
})

describe('evitar peso en la espalda en el plan', () => {
  const { E4, E7 } = ESCENARIOS
  const ids = (semana) => Object.values(semana.rutinas).flatMap(r => [...r.ids, ...r.corta, ...r.maquinas.ids])
  it('E7 (E4 con el filtro): a 60 minutos E4 no usa ninguno de los excluidos, así que no hay otra diferencia', () => {
    const [a, b] = [armarEscenario(E4).semana, armarEscenario(E7).semana]
    expect(ids(a).filter(id => CARGA_LUMBAR_IDS.includes(id))).toEqual([])
    expect(b.rutinas).toEqual(a.rutinas)
    expect(ids(b)).toContain('isq_02') // la bisagra de carga media se queda; no se fuerza el Nordic Curl
  })
  it('a 90 minutos, sin el filtro aparece un paseo; con el filtro, ninguno de los excluidos', () => {
    const gym = ['lun', 'mar', 'mie', 'jue', 'vie']
    const armar = (evitarEspalda) => ids(armarSemanaPlan({ respuestas: respuestas(gym, { minutos: 90, evitarEspalda }), lunes: LUNES }).semana)
    expect(armar(false).some(id => CARGA_LUMBAR_IDS.includes(id))).toBe(true)
    expect(armar(true).some(id => CARGA_LUMBAR_IDS.includes(id))).toBe(false)
  })
})

describe('espalda en días seguidos (Fase 3, etapa 5)', () => {
  const foto = simular()
  it('E1: espalda el jueves y el sábado, no el viernes, sin perder días', () => {
    const m = foto.escenarios.E1
    expect(m.focos).toEqual({ jue: 'hecho', vie: 'BP', sab: 'C' })
    expect([m.perdidos, m.sinPlan, m.espalda.racha, m.duras]).toEqual([0, 0, 1, []])
  })
  it('E6: pecho en 2 días no seguidos y todos los mayores', () => {
    expect(foto.escenarios.E6).toMatchObject({ h5: { pecho: true }, h4: [], perdidos: 0, duras: [] })
  })
  it('119 semanas: ninguna con espalda 3 días seguidos, ni días perdidos, ni duras; 2 seguidos solo si no hay otra', () => {
    const max = { 'sin prioridades': 11, pecho: 6, abdomen: 11 }
    for (const [k, b] of Object.entries(foto.barridos)) {
      const r = resumenBarrido(b)
      expect(r, k).toMatchObject({ 'días perdidos': 0, 'semanas sin plan': 0, 'espalda 3+ días seguidos': 0, 'con duras': 0, 'H4 incompleto': 0, 'H5 incompleto': 0 })
      expect(r['espalda 2+ días seguidos'], k).toBe(max[k])
    }
  })
  it('rehacer a mitad de semana con empuje de más ya entrenado no quita días', () => {
    const resp = respuestas(['lun', 'mie', 'vie'])
    const { semana, bloque } = armarSemanaPlan({ respuestas: resp, lunes: LUNES, hoy: LUNES })
    const lunes = hecho('lun', [...semana.rutinas.lun.ids, 'pec_03'])
    const r = rehacerDesdeHoy({ guardada: semana, bloque, respuestas: resp, lunes: LUNES, hoy: fecha('mie'), workouts: [lunes] }).semana
    expect(Object.keys(r.rutinas)).toEqual(['lun', 'mie', 'vie'])
    expect(r.rutinas.lun).toEqual(semana.rutinas.lun)
  })
})

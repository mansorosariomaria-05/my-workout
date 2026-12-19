import { describe, expect, it } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import HoyCard from '../../components/inicio/HoyCard.jsx'
import { exercises } from '../../data/exercises.js'
import { listosParaSubir } from '../listosParaSubir.js'
import { auditarSemana } from './auditor.js'
import { resumirSesion } from './musculos.js'
import { revisarSemanaActual, textoAdaptacion, aplicarMaquinas, armarSemanaPlan, actualizarReglas, rehacerDesdeHoy, variantesRegistro } from './semanasPlan.js'
import { semanaParaAuditarReal } from './ejerciciosFoco.js'
import { validarVariantes } from './validarVariantes.js'
import { anilloSemana, estadoHoy, minimosRacha, tiraSemana } from './inicioPlan.js'

const lunes = '2026-12-14'
const inicio = '2026-12-17'
const viernes = '2026-12-18'
const respuestas = (gym, prioridades = []) => ({
  objetivo: 'fuerza', minutos: 60, prioridades, clases: {}, caminata: {}, evitar: {},
  semana: Object.fromEntries('lun mar mie jue vie sab dom'.split(' ').map(d => [d, gym.includes(d) ? 'gimnasio' : 'descanso'])),
})
const sesion = (date, ids) => ({
  type: 'fuerza', date, rpe: 6,
  exercises: ids.split(' ').map(exerciseId => ({
    exerciseId, sets: Array(exerciseId === 'cua_07' ? 4 : 3).fill({ reps: 12, weight: 20 }),
  })),
})
const planDe = args => ({ respuestas: args.respuestas, inicio: args.inicio ?? lunes,
  semanas: { [lunes]: armarSemanaPlan({ lunes, ...args }).semana } })
const html = estado => renderToStaticMarkup(h(HoyCard, { estado }))
const todos = exercises.map(e => e.id)
const espalda = todos.filter(id => id.startsWith('esp_'))

describe('autoridad del auditor', () => {
  it.each([
    ['siete de espalda', espalda],
    ['todo el catálogo', todos],
    ['prioridad piernas sin ejercicios de piernas', exercises.filter(e => ['Glúteos', 'Cuádriceps', 'Isquios'].includes(e.muscle)).map(e => e.id)],
  ])('no entrega el mejor intento inválido con %s', (_, neverIds) => {
    expect(espalda).toHaveLength(7)
    const plan = planDe({ respuestas: respuestas(['lun', 'mie'], ['piernas']), neverIds })
    const semana = plan.semanas[lunes]
    expect(semana.rutinas).toEqual({})
    expect(semana.dias[0].noDisponible).toBe(true)
    const estado = estadoHoy({ plan, lunes, hoy: lunes, workouts: [] })
    expect(estado.estado).toBe('no_disponible')
    expect(html(estado)).toContain('restricciones')
    expect(html(estado)).not.toContain('Armando')
  })

  it('usa cuatro series reales y rechaza un desequilibrio invisible si se asumieran tres', () => {
    const s = { fecha: lunes, foco: 'A', ids: ['glut_01', 'esp_05', 'pec_02'], series: { glut_01: 4, esp_05: 4, pec_02: 4 } }
    const ctx = { dias: [{ fecha: lunes }], neverIds: [] }
    expect(resumirSesion([s])).toMatchObject({ traccion: 4, empuje: 4 })
    expect(validarVariantes(ctx, [[s]])).toBe(true)
    const corta = { ...s, series: { ...s.series, esp_05: 3 } }
    expect(validarVariantes(ctx, [[s, corta]])).toBe(false)
    expect(validarVariantes({ ...ctx, neverIds: null }, [[s]])).toBe(false)
    expect(validarVariantes({ ...ctx, neverIds: ['pec_02'] }, [[s]])).toBe(false)
  })

  it('audita todas las combinaciones mixtas con exclusiones y 90 minutos', () => {
    const r = respuestas(['lun', 'mie', 'vie'])
    const neverIds = ['glut_01', 'gem_02']
    const { semana } = armarSemanaPlan({ lunes, respuestas: { ...r, minutos: 90 }, neverIds })
    const grupos = semana.dias.filter(d => d.tipo === 'gimnasio').map(d =>
      variantesRegistro({ fecha: d.fecha, rutina: semana.rutinas[d.dia] }))
    expect(grupos.some(g => g.length >= 4)).toBe(true)
    for (const a of grupos[0]) for (const b of grupos[1]) for (const c of grupos[2]) {
      const opciones = [a, b, c]
      expect(opciones.flatMap(x => x.ids).some(id => neverIds.includes(id))).toBe(false)
      const sesiones = new Map(opciones.map(x => [x.fecha, x]))
      const dias = semanaParaAuditarReal({ dias: semana.dias, sesiones })
      expect(auditarSemana({ dias }).duras).toEqual([])
    }
  })

  it('un conflicto histórico inmutable no invalida una sesión nueva compatible', () => {
    const hechos = [sesion(lunes, 'hom_06'), sesion('2026-12-15', 'hom_06')]
    const ctx = { hechos, dias: [], neverIds: [] }
    expect(auditarSemana({ dias: semanaParaAuditarReal(ctx) }).duras.some(x => x.codigo === 'H2')).toBe(true)
    const ids = ['esp_05', 'pec_02', 'glut_01', 'cua_07', 'isq_04']
    const series = Object.fromEntries(ids.map(id => [id, id === 'esp_05' ? 10 : 3]))
    expect(validarVariantes(ctx, [[{ fecha: inicio, foco: 'A', ids, series }]])).toBe(true)
  })
})

it('descanso sugerido sin carga perpetua, pendiente, penalización ni reescritura de semanas antiguas', () => {
  const workouts = [sesion('2026-12-13', 'glut_01 cua_09 pec_01 hom_01 bic_01 tri_01 esp_01 esp_04 isq_01')]
  const plan = planDe({ respuestas: respuestas(['lun']), workouts, inicio: '2026-12-01' })
  const ctx = { plan, lunes, hoy: lunes, workouts }
  const d = plan.semanas[lunes].dias[0]
  expect(d).toMatchObject({ tipo: 'gimnasio', descansoSugerido: true })
  expect(tiraSemana(ctx)[0].tipo).toBe('descanso')
  expect(html(estadoHoy(ctx))).toContain('Descanso sugerido')
  expect(anilloSemana(ctx).total).toBe(0)
  expect(minimosRacha(plan, '2026-12-21')[lunes]).toBe(0)
  delete d.descansoAplicado
  expect(minimosRacha(plan, '2026-12-21')[lunes]).toBe(1)
})

it('jueves 17 a sábado 19: diferencia entre semana guardada y regeneración explícita', () => {
  // abs_05 es una aproximación abdominal al V-up con fitball.
  const jueves = sesion(inicio, 'glut_02 esp_06 cua_07 hom_06 gem_03 isq_04 abs_05')
  const workouts = [jueves]
  const args = { lunes, inicio, respuestas: respuestas(['jue', 'vie', 'sab']) }
  const { semana: guardada } = armarSemanaPlan({ ...args, hoy: inicio })
  const copia = structuredClone({ guardada, workouts })
  const ctx = { ...args, guardada, workouts, hoy: viernes }
  expect(actualizarReglas(ctx)).toBeNull()
  expect(resumirSesion(workouts)).toMatchObject({ traccion: 3, empuje: 3, tiposEspalda: ['traccion_horizontal'],
    musculos: { Glúteos: 3, Espalda: 3, Cuádriceps: 4, Hombros: 3, Gemelos: 3, Isquios: 3, Abdominales: 3 } })
  const evaluar = semana => {
    const sesiones = new Map(semana.dias.filter(d => d.fecha > inicio && semana.rutinas[d.dia]).map(d => [d.fecha, semana.rutinas[d.dia]]))
    return auditarSemana({ dias: semanaParaAuditarReal({ dias: semana.dias, hechos: workouts, sesiones }) }).duras
  }
  expect(evaluar(guardada).map(x => x.codigo)).toEqual(expect.arrayContaining(['H2']))
  const { semana } = rehacerDesdeHoy(ctx)
  expect(semana.dias.slice(0, 3).every(d => d.antesDelPlan)).toBe(true)
  expect(semana.rutinas.jue).toEqual(guardada.rutinas.jue)
  expect(semana.rutinas.vie.nombre).toBe('Cuádriceps y Pecho') // sin espalda: el jueves y el sábado la llevan
  const { ids } = semana.rutinas.vie
  expect(ids).toHaveLength(6)
  expect(resumirSesion([semana.rutinas.vie]).tiposEspalda).toEqual([])
  expect(resumirSesion([semana.rutinas.sab]).musculos.Espalda).toBe(3)
  expect(evaluar(semana)).toEqual([])
  const previas = ['2026-12-11', '2026-12-08'].map(d => sesion(d, 'esp_01 pec_02'))
  const subir = rpe => listosParaSubir({ ids, workouts: [{ ...jueves, rpe }, ...previas], today: viernes })
  expect(Object.keys(subir(6))).toEqual(['pec_02']) // las dominadas ya no van el viernes
  expect(subir(9)).toEqual({})
  expect({ guardada, workouts }).toEqual(copia)
})

it('cubre también activar y desactivar máquinas sobre el foco D de una semana de cuatro días seguidos', () => {
  const r = respuestas(['lun', 'mar', 'mie', 'jue'])
  const { semana } = armarSemanaPlan({ lunes, respuestas: { ...r, minutos: 90 } })
  const rutina = Object.values(semana.rutinas).find(x => x.foco === 'D')
  const crear = exerciseId => ({ exerciseId })
  const con = aplicarMaquinas(rutina.ids.map(crear), rutina, true, crear)
  const vuelta = aplicarMaquinas(con, rutina, false, crear)
  expect(variantesRegistro({ rutina }).map(x => x.ids)).toContainEqual(vuelta.map(x => x.exerciseId))
})

describe('cierre de fase 1', () => {
  const hechos = [sesion(lunes, 'glut_01 esp_05 cua_07 hom_06 isq_04'), sesion('2026-12-16', 'esp_06')]
  const opcion = (ids, fecha = viernes) => ({ fecha, foco: 'A', ids, series: Object.fromEntries(ids.map(id => [id, 3])) })
  const ctx = { hechos, neverIds: [], dias: [] }

  it('no hereda H4 por falta de pecho si el viernes puede cubrirlo', () => {
    const sin = opcion(['glut_02', 'esp_01'])
    const con = opcion([...sin.ids, 'pec_02'])
    expect(validarVariantes(ctx, [[sin]])).toBe(false)
    expect(validarVariantes(ctx, [[con, sin]])).toBe(false)
    expect(validarVariantes(ctx, [[con]])).toBe(true)
    const { semana } = armarSemanaPlan({ lunes, hoy: viernes, workouts: hechos,
      respuestas: respuestas(['lun', 'mie', 'vie']), neverIds: ['pec_02', 'pec_03'] })
    if (semana.rutinas.vie) {
      expect(resumirSesion([semana.rutinas.vie]).musculos.Pecho).toBeGreaterThan(0)
    } else expect(semana.dias[4].noDisponible).toBe(true)
  })

  it('no hereda H5 ni el saldo semanal de tracción H6', () => {
    const previas = [sesion(lunes, 'glut_01 esp_05 cua_07 hom_06 isq_04 pec_01'), sesion('2026-12-16', 'esp_06')]
    const p = { ...ctx, hechos: previas, prioridades: ['pecho'] }
    expect(validarVariantes(p, [[opcion(['glut_02', 'esp_01'])]])).toBe(false)
    expect(validarVariantes(p, [[opcion(['glut_02', 'esp_01', 'pec_02'])]])).toBe(true)
    const conDeficit = { ...ctx, hechos: [previas[0]] }
    // El empuje de más ya entrenado no bloquea si lo que falta no lo aumenta; si lo aumenta, sí.
    expect(validarVariantes(conDeficit, [[opcion(['glut_02', 'bic_01'])]])).toBe(true)
    expect(validarVariantes(conDeficit, [[opcion(['glut_02', 'tri_01'])]])).toBe(false)
    expect(validarVariantes(conDeficit, [[opcion(['glut_02', 'esp_01'])]])).toBe(true)
  })

  it('protege una v4 vacía o excluida sin reescribir ni regenerar el original', () => {
    const plan = planDe({ respuestas: respuestas(['lun', 'mie', 'vie']) })
    const args = { plan, lunes, hoy: lunes, neverIds: [] }
    expect(revisarSemanaActual(args)).toBe(plan)
    const semana = plan.semanas[lunes]
    const id = semana.rutinas.lun.ids[0]
    expect(revisarSemanaActual({ ...args, neverIds: [id] }).semanas[lunes].requiereActualizacion).toBe(true)
    semana.rutinas.lun = { nombre: 'Anterior', ids: [] }
    const copia = structuredClone(plan)
    const vista = revisarSemanaActual(args)
    expect(vista.semanas[lunes].requiereActualizacion).toBe(true)
    expect(vista.semanas[lunes].rutinas.lun).toBeUndefined()
    const estado = estadoHoy({ plan: vista, lunes, hoy: lunes, workouts: [] })
    expect(html(estado)).toContain('revisión')
    expect(estado.empezar).toBeUndefined()
    expect(revisarSemanaActual({ ...args, hoy: '2026-12-21' })).toBe(plan)
    expect(plan).toEqual(copia)
  })

  it('revisa H4 en una v4 con rutinas no vacías', () => {
    const plan = planDe({ respuestas: respuestas(['lun', 'mie', 'vie']) })
    const r = plan.semanas[lunes].rutinas.vie
    const ids = ['glut_02', 'esp_01']
    const series = { glut_02: 3, esp_01: 3 }
    Object.assign(r, { ids, series, corta: ids, huecos: {}, maquinas: { ids, series, huecos: {} } })
    const vista = revisarSemanaActual({ plan, lunes, hoy: viernes, workouts: hechos, neverIds: [] })
    expect(vista.semanas[lunes].requiereActualizacion).toBe(true)
    expect(vista.semanas[lunes].rutinas.lun).toBe(plan.semanas[lunes].rutinas.lun)
  })

  it('informa 90 a 30 minutos sin cambiar respuestas ni confundir la versión corta', () => {
    const r = { ...respuestas(['lun', 'mar', 'mie', 'sab'], ['hombros', 'pecho']), minutos: 90 }
    const plan = planDe({ respuestas: r, neverIds: ['isq_02', 'isq_08'] })
    const rutina = plan.semanas[lunes].rutinas.lun
    expect(rutina).toMatchObject({ minutosSolicitados: 90, minutosGenerados: 30 })
    expect(plan.respuestas.minutos).toBe(90)
    const estado = estadoHoy({ plan, lunes, hoy: lunes, workouts: [] })
    expect(html(estado)).toContain('90 a 30 min')
    expect(estado.empezar.state.plan.corta).toBe(false)
    expect(textoAdaptacion({})).toBeNull()
  })
})

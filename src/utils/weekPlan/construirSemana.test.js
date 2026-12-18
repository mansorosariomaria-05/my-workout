// construirSemana con el motor de focos (asignarFocos + elegirEjerciciosSemana): criterio de aceptación con el auditor
// (1 a 6 días, desde el lunes y desde el jueves con sesiones hechas, básica, con máquinas y versión corta), rutinas
// viejas guardadas, conversión del bloque viejo y pares con saltos al principio.
import { describe, it, expect } from 'vitest'
import {
  armarSemanaPlan, rehacerDesdeHoy, actualizarReglas, idsDeSesion, seriesDeRutina, etiquetaFoco, diasDeLaSemana, avisoSemana,
  planDiaDe, REGLAS_SEMANA,
} from './semanasPlan.js'
import { semanaDelPlan, bloqueDeLaSemana } from './ejerciciosFoco.js'
import { armarGrupos, armarGruposPlan } from '../superseries.js'
import { tituloFuerza } from '../sessionName.js'
import { TERMINOS_PROHIBIDOS } from '../correr/textos.js'
import { exercises } from '../../data/exercises.js'
import { auditarSemana } from './auditor.js'
import { FOCOS, nombreFoco } from './focos.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const JUEVES = addDays(LUNES, 3)
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const combinaciones = (lista, k) => (k === 0 ? [[]] : lista.flatMap((x, i) => combinaciones(lista.slice(i + 1), k - 1).map(r => [x, ...r])))
const respuestas = (gym, { largo = null, minutos = 60, prioridades = [], evitarEspalda = false } = {}) => ({
  objetivo: 'fuerza', semana: Object.fromEntries(DIAS.map(d => [d, gym.includes(d) ? 'gimnasio' : d === largo ? 'running_largo' : 'descanso'])),
  clases: {}, caminata: {}, minutos, evitar: { espalda: evitarEspalda }, prioridades,
})
// Entrenamiento hecho con la rutina del día.
const hecho = (fecha, ids, series) => ({ type: 'fuerza', date: fecha, exercises: ids.map(id => ({ exerciseId: id, sets: Array.from({ length: series?.[id] ?? 3 }, () => ({ reps: 10, weight: 10 })) })) })
// Semana para el auditor: los días entrenados con su entrenamiento; los que faltan con la rutina (versión elegida).
function auditar(semana, workouts, { version = 'basica', prioridades = [] } = {}) {
  const dias = semana.dias.map(d => {
    const tipo = semana.ediciones?.[d.dia] ?? d.tipo
    const ws = workouts.filter(w => w.date === d.fecha && w.type === 'fuerza')
    const r = semana.rutinas[d.dia]
    if (ws.length) return { fecha: d.fecha, tipo, sesiones: ws }
    if (!r || tipo !== 'gimnasio') return { fecha: d.fecha, tipo, sesiones: [] }
    const v = version === 'maquinas' ? r.maquinas : r
    const ids = version === "corta" ? idsDeSesion(r, { corta: true }) : v.ids
    return { fecha: d.fecha, tipo, soloArriba: FOCOS[r.foco]?.soloArriba, sesiones: [{ planificada: true, ejercicios: ids.map(id => ({ id, series: v.series[id] ?? r.series[id] })) }] }
  })
  return auditarSemana({ dias, prioridades })
}

describe('criterio de aceptación: construirSemana + auditor', () => {
  it('1 a 6 días, desde el lunes y desde el jueves con lo hecho; básica, con máquinas y corta → 0 violaciones duras', () => {
    const fallas = []
    let semanas = 0
    for (let k = 1; k <= 6; k++) for (const gym of combinaciones(DIAS, k)) for (const minutos of [30, 60, 90]) {
      const largo = DIAS.find(d => !gym.includes(d) && d === 'sab') ?? null
      const prioridades = { 30: [], 60: ['gluteos', 'piernas'], 90: ['espalda', 'brazos'] }[minutos]
      const resp = respuestas(gym, { largo, minutos, prioridades, evitarEspalda: minutos === 90 })
      const base = armarSemanaPlan({ respuestas: resp, lunes: LUNES, hoy: LUNES }).semana
      semanas++
      for (const version of ['basica', 'maquinas', 'corta']) {
        const a = auditar(base, [], { version, prioridades: resp.prioridades })
        if (a.duras.length) fallas.push(`${gym} ${minutos}′ lunes ${version}: ${a.duras.map(x => x.regla + ' ' + (x.detalle ?? x.mensaje ?? '')).join(' | ')}`)
      }
      // Desde el jueves: lo de lunes a miércoles se entrenó tal cual.
      const workouts = DIAS.slice(0, 3).filter(d => base.rutinas[d]).map(d => hecho(addDays(LUNES, DIAS.indexOf(d)), base.rutinas[d].ids, base.rutinas[d].series))
      const r = rehacerDesdeHoy({ guardada: base, respuestas: resp, lunes: LUNES, hoy: JUEVES, workouts }).semana
      for (const d of DIAS.slice(0, 3)) expect(r.rutinas[d]).toEqual(base.rutinas[d])
      const hechosIds = new Set(workouts.flatMap(w => w.exercises.map(e => e.exerciseId)))
      for (const d of DIAS.slice(3)) expect((r.rutinas[d]?.ids ?? []).filter(id => hechosIds.has(id)), `${gym} ${d}`).toEqual([])
      for (const version of ['basica', 'maquinas', 'corta']) {
        const a = auditar(r, workouts, { version, prioridades: resp.prioridades })
        if (a.duras.length) fallas.push(`${gym} ${minutos}′ jueves ${version}: ${a.duras.map(x => x.regla + ' ' + (x.detalle ?? x.mensaje ?? '')).join(' | ')}`)
      }
    }
    expect(semanas).toBe(126 * 3)
    expect(fallas.slice(0, 15), `${fallas.length} fallas`).toEqual([])
  }, 300000)
})

describe('rutina guardada nueva', () => {
  const resp = respuestas(['lun', 'mie', 'vie'], { largo: 'sab', minutos: 75 })
  const { semana, bloque } = armarSemanaPlan({ respuestas: resp, lunes: LUNES, hoy: LUNES })
  it('{ ids, series, foco, principal, nombre, maquinas: { ids, series } } con el nombre de focos.js', () => {
    expect(semana.reglas).toBe(REGLAS_SEMANA)
    for (const r of Object.values(semana.rutinas)) {
      expect(r.nombre).toBe(nombreFoco(r.foco))
      expect(r.ids.length).toBeGreaterThan(0)
      for (const id of r.ids) expect(r.series[id]).toBeGreaterThanOrEqual(3)
      // 75 min: 4 series en el principal de abajo (y en las zonas prioritarias).
      const abajo = r.principales.find(id => ['Glúteos', 'Cuádriceps', 'Isquios'].includes(exercises.find(e => e.id === id).muscle))
      if (abajo) expect(r.series[abajo]).toBe(4)
      expect(seriesDeRutina(r, r.ids.at(-1))).toBe(r.series[r.ids.at(-1)])
      expect(r.maquinas.ids.length).toBe(r.ids.length)
      expect(r.principales.every(id => r.maquinas.ids.includes(id))).toBe(true)
      expect(etiquetaFoco(r)).toMatch(/^(Cadera|Rodilla|Liviano|Solo tren superior)$/)
    }
    expect(bloque.numero).toBe(1)
    expect(Object.keys(bloque.ejercicios).length).toBeGreaterThan(0)
  })
})

describe('rutinas viejas guardadas (plantillas)', () => {
  const vieja = {
    plantilla: 'rodilla_empuje', nombre: 'Cuádriceps y Pecho', ids: ['pli_01', 'cua_03', 'pec_02', 'isq_02', 'esp_05', 'gem_02'],
    principales: ['cua_03', 'pec_02'], huecos: { 0: 'pli_01', 1: 'cua_03', 2: 'pec_02', 3: 'isq_02', 4: 'esp_05', 5: 'gem_02' },
    maquinas: { ids: ['pli_01', 'cua_03', 'pec_02', 'isq_01', 'esp_04', 'gem_01'], huecos: { 0: 'pli_01', 1: 'cua_03', 2: 'pec_02', 3: 'isq_01', 4: 'esp_04', 5: 'gem_01' } },
  }
  const semana = { dias: DIAS.map((d, i) => ({ dia: d, fecha: addDays(LUNES, i), tipo: d === 'lun' ? 'gimnasio' : 'descanso' })), rutinas: { lun: vieja }, ediciones: {}, reglas: 3 }
  it('se siguen leyendo: rutina del día, etiqueta, corta, series y pares por posición', () => {
    const d = diasDeLaSemana(semana, LUNES, [])
    expect(d[0].rutina).toBe(vieja)
    expect(etiquetaFoco(vieja)).toBe('Rodilla')
    expect(etiquetaFoco({ ...vieja, plantilla: 'suave_pecho_brazos' })).toBe('Liviano')
    expect(idsDeSesion(vieja, { corta: true })).toEqual(vieja.ids.slice(0, 5))
    expect(seriesDeRutina(vieja, 'cua_03')).toBeNull()
    expect(armarGruposPlan(vieja.ids.map(id => ({ exerciseId: id })), vieja)).toEqual(armarGrupos(vieja.ids.map(id => ({ exerciseId: id }))))
  })
  it('con reglas viejas se rearma desde hoy y el día entrenado conserva su rutina vieja', () => {
    const resp = respuestas(['lun', 'mie', 'vie'])
    const workouts = [hecho(LUNES, vieja.ids)]
    const r = actualizarReglas({ guardada: semana, respuestas: resp, lunes: LUNES, hoy: addDays(LUNES, 1), workouts }).semana
    expect(r.rutinas.lun).toEqual(vieja)
    expect(r.rutinas.mie.foco).toBeTruthy()
    expect(r.rutinas.vie.foco).toBeTruthy()
    expect(r.reglas).toBe(REGLAS_SEMANA)
  })
})

describe('bloque', () => {
  it('la semana del plan cuenta desde plan.inicio: 1-6 = bloque 1, 7-12 = bloque 2', () => {
    const inicio = addDays(LUNES, 2) // empezó un miércoles: la semana 1 es la de ese lunes
    expect(semanaDelPlan(LUNES, inicio)).toBe(1)
    expect(semanaDelPlan(addDays(LUNES, 35), inicio)).toBe(6)
    expect(semanaDelPlan(addDays(LUNES, 42), inicio)).toBe(7)
    expect(bloqueDeLaSemana(null, addDays(LUNES, 35), inicio)).toMatchObject({ numero: 1, inicio: LUNES })
    expect(bloqueDeLaSemana(null, addDays(LUNES, 42), inicio)).toMatchObject({ numero: 2, inicio: addDays(LUNES, 42) })
    const b1 = { numero: 1, inicio: LUNES, ejercicios: { 'A·A': { ids: ['glut_01'] } } }
    expect(bloqueDeLaSemana(b1, addDays(LUNES, 49), inicio)).toMatchObject({ numero: 2, inicio: addDays(LUNES, 42), ejercicios: {}, anterior: b1.ejercicios })
  })
  it('bloque viejo (principales por plantilla): se convierte y reusa sus principales si encajan en un foco', () => {
    const viejo = { inicio: addDays(LUNES, -14), principales: { cadera_traccion: ['glut_02', 'esp_06'], rodilla_empuje: ['cua_04', 'pec_01'] } }
    const conv = bloqueDeLaSemana(viejo, LUNES, addDays(LUNES, -14))
    expect(conv).toMatchObject({ numero: 1, inicio: addDays(LUNES, -14), ejercicios: {}, heredados: ['glut_02', 'esp_06', 'cua_04', 'pec_01'] })
    const resp = respuestas(['lun', 'mie', 'vie'])
    const { semana, bloque } = armarSemanaPlan({ respuestas: resp, lunes: LUNES, hoy: LUNES, inicio: addDays(LUNES, -14), bloque: viejo })
    const principales = Object.values(semana.rutinas).flatMap(r => r.principales)
    expect(principales.filter(id => conv.heredados.includes(id)).length).toBeGreaterThan(0)
    expect(bloque.principales).toBeUndefined()
    expect(Object.keys(bloque.ejercicios).length).toBeGreaterThan(0)
    // La semana siguiente usa el bloque nuevo: mismos ejercicios.
    const sig = armarSemanaPlan({ respuestas: resp, lunes: addDays(LUNES, 7), hoy: addDays(LUNES, 7), inicio: addDays(LUNES, -14), bloque }).semana
    for (const d of ['lun', 'mie', 'vie']) if (sig.rutinas[d].foco === semana.rutinas[d].foco) expect(sig.rutinas[d].ids).toEqual(semana.rutinas[d].ids)
  })
})

describe('pares de la sesión del plan', () => {
  // Rodilla (B) con saltos al principio.
  const resp = respuestas(['lun', 'jue'], { largo: 'sab', minutos: 60 })
  const semana = armarSemanaPlan({ respuestas: resp, lunes: LUNES, hoy: LUNES }).semana
  const conSaltos = Object.values(semana.rutinas).find(r => r.huecos.salto)
  it('los saltos del principio no corren los pares: son los de la rutina', () => {
    expect(conSaltos).toBeTruthy()
    const entradas = conSaltos.ids.map(id => ({ exerciseId: id }))
    const g = armarGruposPlan(entradas, conSaltos)
    expect(g[0]).toEqual({ tipo: 'suelto', indices: [0] })
    const pares = g.filter(x => x.tipo === 'par').map(x => x.indices.map(i => conSaltos.ids[i]))
    expect(pares).toEqual(conSaltos.pares)
    // Por posición (como las rutinas viejas) no daría los mismos pares.
    const porPosicion = armarGrupos(entradas).filter(x => x.tipo === 'par').map(x => x.indices.map(i => conSaltos.ids[i]))
    expect(porPosicion).not.toEqual(conSaltos.pares)
  })
  it('con máquinas y con un ejercicio cambiado, los pares siguen por hueco', () => {
    const entradas = conSaltos.maquinas.ids.map(id => ({ exerciseId: id }))
    const g = armarGruposPlan(entradas, conSaltos)
    expect(g.filter(x => x.tipo === 'par').map(x => x.indices.map(i => conSaltos.maquinas.ids[i]))).toEqual(conSaltos.maquinas.pares)
    const [a] = conSaltos.pares[0]
    const cambiado = conSaltos.ids.map(id => (id === a ? { exerciseId: 'otro', originalExerciseId: a } : { exerciseId: id }))
    const g2 = armarGruposPlan(cambiado, conSaltos, (x) => (x.exerciseId === 'otro' ? exercises.find(e => e.id === a) : exercises.find(e => e.id === x.exerciseId)))
    expect(g2.filter(x => x.tipo === 'par')).toHaveLength(conSaltos.pares.length)
  })
})

describe('aviso de la semana y nombres', () => {
  it('descanso sugerido: una línea simple', () => {
    expect(avisoSemana({ descansos: 1, sesiones: 3 })).toBe('Esta semana: 3 sesiones para que tus piernas descansen')
    expect(avisoSemana({})).toBeNull()
    // Alguna semana de 6 días seguidos trae aviso, y ningún texto usa términos técnicos.
    const s = armarSemanaPlan({ respuestas: respuestas(['lun', 'mar', 'mie', 'jue', 'vie', 'sab']), lunes: LUNES, hoy: LUNES }).semana
    if (s.aviso) expect(s.aviso).toMatch(/^Esta semana: /)
    for (const t of TERMINOS_PROHIBIDOS) expect(String(s.aviso ?? '').toLowerCase()).not.toContain(t)
  })
  it('un entrenamiento con planDia muestra el nombre de esa sesión del plan', () => {
    expect(planDiaDe({ planSesion: { lunes: LUNES, dia: 'mie', nombre: 'Cadera y espalda' } })).toEqual({ planDia: { lunes: LUNES, dia: 'mie', nombre: 'Cadera y espalda' } })
    expect(tituloFuerza({ planDia: { nombre: 'Cadera y espalda' }, exercises: [{ muscle: 'Pecho', sets: [{}] }] })).toBe('Cadera y espalda')
    expect(tituloFuerza({ exercises: [{ muscle: 'Pecho', sets: [{}] }] })).toBe('Pecho')
  })
})

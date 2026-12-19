// Ejercicios de cada foco (ejerciciosFoco.js): estructura, minutos, tracción ≥ empuje, espalda baja, pares, bloque de
// 6 semanas y el criterio de aceptación con asignarFocos + auditor.
import { describe, it, expect } from 'vitest'
import {
  elegirEjerciciosFoco, elegirEjerciciosSemana, huecosSesion, cantidadFoco, parPlanOk, bloqueDeLaSemana, claveFoco,
  SERIES_LARGA,
} from './ejerciciosFoco.js'
import { asignarFocos } from './focos.js'
import { exercises } from '../../data/exercises.js'
import { isBasicEquip } from '../routineGenerator.js'
import { tipoArriba, patronPiernas, pesado } from './musculos.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const ex = (id) => exercises.find(e => e.id === id)
const semana = (gym, largo = null, lunes = LUNES) => DIAS.map((d, i) => ({ fecha: addDays(lunes, i), tipo: gym.includes(d) ? 'gimnasio' : d === largo ? 'running_largo' : 'descanso' }))
const combinaciones = (lista, k) => (k === 0 ? [[]] : lista.flatMap((x, i) => combinaciones(lista.slice(i + 1), k - 1).map(r => [x, ...r])))
const series = (s, tipo) => s.ids.filter(id => (tipo === 'empuje' ? tipoArriba(ex(id)) === 'empuje' : tipoArriba(ex(id))?.startsWith('traccion'))).reduce((a, id) => a + s.series[id], 0)
const semanaDe = ({ gym, largo = null, prioridades = [], minutos = 60, lunes = LUNES, ...resto }) => {
  const dias = semana(gym, largo, lunes)
  const { asignacion } = asignarFocos({ dias, prioridades })
  return elegirEjerciciosSemana({ asignacion, dias, prioridades, minutos, lunes, ...resto })
}

describe('estructura de la sesión', () => {
  it('minutos → cantidad: 30 → 4 · 45 → 5 · 60 → 6 · 75 → 6 · 90 → 7', () => {
    expect([30, 45, 60, 75, 90].map(cantidadFoco)).toEqual([4, 5, 6, 6, 7])
    expect(huecosSesion('A', { minutos: 30 }).map(h => h.clave)).toEqual(['ab1', 'ar1', 'ab2', 'ar2'])
    expect(huecosSesion('A', { minutos: 45 }).map(h => h.clave)).toEqual(['ab1', 'ar1', 'ab2', 'ar2', 'ab3'])
    expect(huecosSesion('A', { minutos: 60 }).map(h => h.clave)).toEqual(['ab1', 'ar1', 'ab2', 'ar2', 'ab3', 'co1'])
    expect(huecosSesion('A', { minutos: 90 }).map(h => h.clave)).toEqual(['ab1', 'ar1', 'ab2', 'ar2', 'ab3', 'co1', 'co2'])
  })
  it('saltos al inicio de B y FB solo con running; ocupan un lugar y la tracción no se pierde', () => {
    expect(huecosSesion('B', { minutos: 60, semanaConRunning: true }).map(h => h.clave)).toEqual(['salto', 'ab1', 'ar1', 'ab2', 'ar2', 'ab3'])
    expect(huecosSesion('FB', { minutos: 30, semanaConRunning: true }).map(h => h.clave)).toEqual(['salto', 'ab1', 'ar1', 'ar2'])
    expect(huecosSesion('A', { minutos: 60, semanaConRunning: true })[0].clave).toBe('ab1')
    const r = elegirEjerciciosFoco({ foco: 'B', minutos: 60, semanaConRunning: true, lunes: LUNES })
    expect(ex(r.ids[0]).tipo).toBe('pliometria')
    expect(r.ids).toHaveLength(6)
  })
  it('A: 3 de abajo (principal pesado de empuje de cadera primero, patrones distintos) + pecho y remo + complemento', () => {
    const r = elegirEjerciciosFoco({ foco: 'A', minutos: 60, lunes: LUNES })
    expect(ex(r.huecos.ab1).pattern).toBe('empuje_cadera')
    expect(pesado(ex(r.huecos.ab1))).toBe(true)
    expect(new Set(['ab1', 'ab2', 'ab3'].map(c => ex(r.huecos[c]).pattern)).size).toBe(3)
    expect(ex(r.huecos.ar1).muscle).toBe('Pecho')
    expect(tipoArriba(ex(r.huecos.ar2))).toBe('traccion_horizontal')
    expect(r.principales).toEqual([r.huecos.ab1, r.huecos.ar1])
    expect(r.nombre).toBe('Glúteos y Pecho')
  })
  it('S1 y S2: todo arriba + core', () => {
    for (const foco of ['S1', 'S2']) {
      const r = elegirEjerciciosFoco({ foco, minutos: 60, lunes: LUNES })
      expect(r.ids.every(id => !patronPiernas(ex(id)) && ex(id).pattern !== 'salto')).toBe(true)
      expect(r.ids.some(id => ['Abdominales', 'Core & Estabilidad'].includes(ex(id).muscle))).toBe(true)
    }
  })
  it('FA y FB: los dos patrones abajo; arriba tracción + empuje', () => {
    const fa = elegirEjerciciosFoco({ foco: 'FA', minutos: 60, lunes: LUNES })
    const fb = elegirEjerciciosFoco({ foco: 'FB', minutos: 60, lunes: LUNES })
    expect(patronPiernas(ex(fa.huecos.ab1))).toBe('cadera')
    expect(patronPiernas(ex(fa.huecos.ab2))).toBe('rodilla')
    expect(patronPiernas(ex(fb.huecos.ab1))).toBe('rodilla')
    expect(patronPiernas(ex(fb.huecos.ab2))).toBe('cadera')
    for (const r of [fa, fb]) { expect(series(r, 'traccion')).toBeGreaterThan(0); expect(series(r, 'empuje')).toBeGreaterThan(0) }
  })
  it('75 y 90 minutos: 4 series en el principal de abajo y en las zonas prioritarias', () => {
    const r = elegirEjerciciosFoco({ foco: 'A', minutos: 75, prioridades: ['pecho'], lunes: LUNES })
    expect(r.series[r.huecos.ab1]).toBe(SERIES_LARGA)
    expect(r.series[r.huecos.ar1]).toBe(SERIES_LARGA) // pecho
    expect(series(r, 'traccion')).toBeGreaterThanOrEqual(series(r, 'empuje')) // el remo sube a 4
    expect(elegirEjerciciosFoco({ foco: 'A', minutos: 60, prioridades: ['pecho'], lunes: LUNES }).series[r.huecos.ab1]).toBe(3)
  })
  it('extras de prioridad: reemplazan al complemento (con el músculo que auditó asignarFocos); sin complemento, a un accesorio', () => {
    const sin = elegirEjerciciosFoco({ foco: 'A', minutos: 60, lunes: LUNES })
    const con = elegirEjerciciosFoco({ foco: 'A', minutos: 60, extras: ['brazos'], extrasIds: ['bic_01'], lunes: LUNES })
    expect(con.ids).toHaveLength(sin.ids.length)
    expect(ex(con.huecos.co1).muscle).toBe('Bíceps')
    expect(con.principales).toEqual(sin.principales)
    const corta = elegirEjerciciosFoco({ foco: 'A', minutos: 30, extras: ['brazos'], extrasIds: ['bic_01'], lunes: LUNES })
    expect(corta.ids).toHaveLength(4)
    expect(corta.ids.some(id => ex(id).muscle === 'Bíceps')).toBe(true)
    expect(series(corta, 'traccion')).toBeGreaterThanOrEqual(series(corta, 'empuje'))
    // La zona ya está en la sesión: no se toca.
    const ya = elegirEjerciciosFoco({ foco: 'A', minutos: 60, extras: ['gluteos'], lunes: LUNES })
    expect(ya.ids).toEqual(sin.ids)
  })
  it('complemento: gemelos primero con running si todavía no van 2 veces', () => {
    const r = elegirEjerciciosFoco({ foco: 'A', minutos: 60, semanaConRunning: true, lunes: LUNES })
    expect(ex(r.huecos.co1).muscle).toBe('Gemelos')
    const dos = elegirEjerciciosFoco({ foco: 'A', minutos: 60, semanaConRunning: true, usadosEnLaSemana: ['gem_02', 'gem_03'], lunes: LUNES })
    expect(ex(dos.huecos.co1).muscle).not.toBe('Gemelos')
  })
})

describe('reglas de cada sesión', () => {
  it('con bisagra, el remo no tiene carga en la espalda baja; evitarEspalda y never se respetan', () => {
    const r = elegirEjerciciosFoco({ foco: 'C', minutos: 90, lunes: LUNES })
    expect(ex(r.huecos.ab1).pattern).toBe('bisagra')
    expect(r.ids.filter(id => tipoArriba(ex(id))?.startsWith('traccion') && ex(id).cargaEspaldaBaja)).toEqual([])
    const never = elegirEjerciciosFoco({ foco: 'C', minutos: 60, neverIds: [r.huecos.ab1], lunes: LUNES })
    expect(never.ids).not.toContain(r.huecos.ab1)
    for (const foco of ['A', 'B', 'C', 'FA', 'FB']) {
      const ev = elegirEjerciciosFoco({ foco, minutos: 90, evitarEspalda: true, conMaquinas: true, lunes: LUNES })
      expect(ev.ids.filter(id => ex(id).cargaLumbar)).toEqual([])
    }
  })
  it('principales solo básico; con conMaquinas los accesorios pueden ser de máquina', () => {
    for (const foco of ['A', 'B', 'C', 'FA', 'FB', 'S2']) {
      const r = elegirEjerciciosFoco({ foco, minutos: 60, lunes: LUNES })
      for (const id of r.principales.filter(x => !tipoArriba(ex(x))?.startsWith('traccion'))) expect(isBasicEquip(ex(id).equip), id).toBe(true)
    }
    const maq = elegirEjerciciosFoco({ foco: 'B', minutos: 60, conMaquinas: true, lunes: LUNES })
    expect(maq.ids.some(id => !isBasicEquip(ex(id).equip) && !maq.principales.includes(id))).toBe(true)
  })
  it('ningún id de usadosEnLaSemana', () => {
    const a = elegirEjerciciosFoco({ foco: 'A', minutos: 60, lunes: LUNES })
    const otra = elegirEjerciciosFoco({ foco: 'A', minutos: 60, usadosEnLaSemana: a.ids, lunes: LUNES })
    expect(otra.ids.filter(id => a.ids.includes(id))).toEqual([])
  })
  it('pares: abajo 1 ↔ arriba 1, abajo 2 ↔ arriba 2; nunca pierna unilateral con un ejercicio de mucha estabilidad', () => {
    const r = elegirEjerciciosFoco({ foco: 'A', minutos: 60, lunes: LUNES })
    expect(r.pares[0]).toEqual([r.huecos.ab1, r.huecos.ar1])
    expect(r.ids.slice(0, 4)).toEqual(r.pares.slice(0, 2).flat())
    expect(parPlanOk(ex('glut_04'), ex('hom_06'))).toBe(false) // búlgara + press unilateral de pie
    expect(parPlanOk(ex('cua_05'), ex('esp_02'))).toBe(false) // estocadas + remo con barra (inclinado)
    expect(parPlanOk(ex('glut_04'), ex('hom_01'))).toBe(true)
    expect(parPlanOk(ex('isq_02'), ex('esp_02'))).toBe(false) // dos con carga en la espalda baja
  })
})

describe('bloque de 6 semanas', () => {
  const dias4 = { gym: ['lun', 'mar', 'jue', 'vie'], largo: 'sab', prioridades: ['gluteos'] }
  const semanas = (n, extra = () => ({})) => {
    let bloque = null
    const out = []
    for (let w = 0; w < n; w++) {
      const lunes = addDays(LUNES, 7 * w)
      const r = semanaDe({ ...dias4, lunes, bloque, ...extra(w, lunes) })
      bloque = r.bloque
      out.push(r)
    }
    return out
  }
  const porFoco = (r) => Object.fromEntries(r.sesiones.map(s => [s.foco, s]))

  it('cambia cada 6 semanas', () => {
    expect(bloqueDeLaSemana(null, LUNES)).toMatchObject({ numero: 1, inicio: LUNES })
    const b = { numero: 1, inicio: LUNES, ejercicios: { 'A·A': { ids: ['glut_01'] } } }
    expect(bloqueDeLaSemana(b, addDays(LUNES, 35))).toBe(b)
    expect(bloqueDeLaSemana(b, addDays(LUNES, 42))).toMatchObject({ numero: 2, inicio: addDays(LUNES, 42), ejercicios: {}, anterior: b.ejercicios })
    expect(claveFoco('C', 'B')).toBe('C·B')
  })
  it('mismos ejercicios en las semanas 1 a 6; en la 7, accesorios nuevos y los mismos principales', () => {
    const r = semanas(7)
    const primera = porFoco(r[0])
    for (let w = 1; w < 6; w++) {
      for (const [foco, s] of Object.entries(porFoco(r[w]))) expect(s.ids, `semana ${w + 1} ${foco}`).toEqual(primera[foco].ids)
    }
    expect(r[6].bloque.numero).toBe(2)
    let nuevos = 0
    for (const [foco, s] of Object.entries(porFoco(r[6]))) {
      expect(s.principales, foco).toEqual(primera[foco].principales)
      const accesorios = s.ids.filter(id => !s.principales.includes(id))
      nuevos += accesorios.filter(id => !primera[foco].ids.includes(id)).length
    }
    expect(nuevos).toBeGreaterThanOrEqual(6)
    for (const x of r) expect(x.auditoria.duras).toEqual([])
  })
  it('un principal estancado (3 sesiones sin mejorar) cambia en la mitad del bloque; el resto sigue igual', () => {
    const primera = semanaDe({ ...dias4 })
    const a = primera.sesiones.find(s => s.foco === 'A')
    const ht = a.huecos.ab1
    // 4 sesiones con el mismo peso y repeticiones en las semanas 1 a 3.
    const workouts = [0, 3, 7, 14].map((d, i) => ({ type: 'fuerza', date: addDays(LUNES, d), createdAt: String(i), exercises: [{ exerciseId: ht, sets: [{ reps: 10, weight: 40 }, { reps: 10, weight: 40 }] }] }))
    const r = semanas(4, () => ({ workouts }))
    const sem4 = porFoco(r[3]).A
    expect(sem4.huecos.ab1).not.toBe(ht)
    expect(ex(sem4.huecos.ab1).pattern).toBe('empuje_cadera')
    expect(sem4.huecos.ar1).toBe(porFoco(r[0]).A.huecos.ar1)
    expect(sem4.avisos.join(' ')).toContain('sin mejora')
  })
  it('un ejercicio que pasa a "nunca" se reemplaza; los demás siguen', () => {
    const r = semanas(3, (w) => (w === 2 ? { neverIds: [semanaDe(dias4).sesiones.find(s => s.foco === 'B').huecos.ab2] } : {}))
    const b1 = porFoco(r[0]).B
    const b3 = porFoco(r[2]).B
    expect(b3.huecos.ab2).not.toBe(b1.huecos.ab2)
    expect(b3.huecos.ab1).toBe(b1.huecos.ab1)
    expect(b3.huecos.ar2).toBe(b1.huecos.ar2)
  })
})

// ─── Criterio de aceptación: asignarFocos + elegirEjerciciosSemana + auditor ──────────────────────────────────
describe('criterio de aceptación', () => {
  for (const prioridades of [[], ['gluteos', 'piernas'], ['espalda', 'brazos']]) {
    it(`0 violaciones duras y ningún par incompatible (1 a 6 días, 30 a 90 min, running, evitarEspalda), prioridades [${prioridades.join(', ')}]`, () => {
      let semanas = 0
      for (let k = 1; k <= 6; k++) for (const gym of combinaciones(DIAS, k)) for (const running of [false, true]) {
        const largo = running ? DIAS.find(d => !gym.includes(d)) : null
        for (const minutos of [30, 45, 60, 75, 90]) for (const evitarEspalda of [false, true]) {
          const r = semanaDe({ gym, largo, prioridades, minutos, evitarEspalda })
          semanas++
          const id = `${gym.join(',')} ${minutos}′ running:${running} evitar:${evitarEspalda}`
          expect(r.auditoria.duras, id).toEqual([])
          const total = (tipo) => r.sesiones.reduce((a, s) => a + series(s, tipo), 0)
          expect(total('traccion'), id).toBeGreaterThanOrEqual(total('empuje'))
          const todos = r.sesiones.flatMap(s => s.ids)
          expect(new Set(todos).size, id).toBe(todos.length)
          for (const s of r.sesiones) {
            for (const [a, b] of s.pares) expect(parPlanOk(ex(a), ex(b)), `${id} ${a}+${b}`).toBe(true)
            if (series(s, 'empuje') > 0 && !['AN', 'BN', 'BP'].includes(s.foco)) expect(series(s, 'traccion'), `${id} ${s.foco}`).toBeGreaterThanOrEqual(series(s, 'empuje'))
            expect(s.ids.length, `${id} ${s.foco}`).toBeLessThanOrEqual(cantidadFoco(minutos) + 1)
            if (evitarEspalda) expect(s.ids.filter(x => ex(x).cargaLumbar), id).toEqual([])
          }
        }
      }
      expect(semanas).toBe(126 * 2 * 5 * 2)
    }, 300000)
  }
})

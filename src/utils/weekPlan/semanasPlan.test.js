import { describe, it, expect } from 'vitest'
import {
  armarSemanaPlan, podarSemanas, semanasValidas, rehacerDesdeHoy, editarDia, tipoDelDia, diaHecho, diasDeLaSemana,
  idsCortos, idsDeSesion, aplicarMaquinas, aplicarCorta, rangoSemana, planDiaDe, etiquetaFoco, actualizarReglas, REGLAS_SEMANA,
} from './semanasPlan.js'
import { exercises } from '../../data/exercises.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const ex = (id) => exercises.find(e => e.id === id)
export const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: {}, caminata: { vie: true }, minutos: 60, evitar: { espalda: false },
}
const armar = (o = {}) => armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES, ...o })

describe('armado de la semana', () => {
  it('días de armarSemana + una rutina por día de gimnasio, sin ediciones, origen nueva', () => {
    const { semana, bloque } = armar()
    expect(semana.dias).toHaveLength(7)
    expect(semana.dias[0]).toMatchObject({ dia: 'lun', fecha: LUNES, tipo: 'gimnasio' })
    expect(Object.keys(semana.rutinas)).toEqual(['lun', 'mie', 'vie'])
    expect(semana.ediciones).toEqual({})
    expect(semana.origen).toBe('nueva')
    const lun = semana.rutinas.lun
    expect(lun.foco).toBeTruthy()
    expect(semana.dias[0].sesion).toBeUndefined()
    expect(lun.ids.length).toBeGreaterThanOrEqual(6)
    expect(lun.principales.length).toBeGreaterThan(0)
    expect(lun.nombre).toBeTruthy()
    expect(lun.maquinas.ids).toHaveLength(lun.ids.length)
    expect(Object.values(bloque.ejercicios).some(e => e.ids.join() === lun.ids.join())).toBe(true)
  })

  it('evitar.espalda y never llegan a las rutinas', () => {
    const { semana } = armar({ respuestas: { ...RESPUESTAS, evitar: { espalda: true } }, neverIds: ['glut_01'] })
    for (const r of Object.values(semana.rutinas)) {
      for (const id of [...r.ids, ...r.maquinas.ids]) { expect(ex(id).cargaLumbar).toBeFalsy(); expect(id).not.toBe('glut_01') }
    }
  })

  it('dentro del bloque, la semana siguiente repite los mismos ejercicios del mismo foco', () => {
    const { semana: previa, bloque } = armar()
    const { semana } = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: addDays(LUNES, 7), bloque })
    for (const d of ['lun', 'mie', 'vie']) {
      if (semana.rutinas[d].foco === previa.rutinas[d].foco) expect(semana.rutinas[d].ids).toEqual(previa.rutinas[d].ids)
    }
  })

  it('sin respuestas → null', () => {
    expect(armarSemanaPlan({ respuestas: null, lunes: LUNES })).toBeNull()
  })
})

describe('semanas guardadas', () => {
  it('solo las últimas 8', () => {
    const s = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [addDays(LUNES, 7 * i), { dias: [] }]))
    const p = podarSemanas(s)
    expect(Object.keys(p)).toHaveLength(8)
    expect(Object.keys(p)[0]).toBe(addDays(LUNES, 14))
    expect(Object.keys(p).at(-1)).toBe(addDays(LUNES, 63))
  })

  it('ignora el campo semanas del plan de carrera viejo', () => {
    expect(semanasValidas({ semanas: [{ numero: 1 }] })).toEqual({})
    expect(semanasValidas({ semanas: { 1: { foo: 1 }, [LUNES]: { dias: [] } } })).toEqual({ [LUNES]: { dias: [] } })
  })
})

describe('rehacer desde hoy', () => {
  const guardada = armar().semana
  const otras = { ...RESPUESTAS, semana: { lun: 'running', mar: 'gimnasio', mie: 'running', jue: 'gimnasio', vie: 'descanso', sab: 'gimnasio', dom: 'descanso' } }
  const rehacer = (o) => rehacerDesdeHoy({ respuestas: otras, lunes: LUNES, ...o }).semana

  it('los días anteriores a hoy quedan como estaban; hoy y los que faltan cambian', () => {
    const hoy = addDays(LUNES, 2) // miércoles
    const r = rehacer({ guardada: { ...guardada, ediciones: { mar: 'clase' } }, hoy })
    expect(r.dias.map(d => d.tipo)).toEqual(['gimnasio', 'running', 'running', 'gimnasio', 'descanso', 'gimnasio', 'descanso'])
    expect(r.rutinas.lun).toEqual(guardada.rutinas.lun)
    expect(r.rutinas.mie).toBeUndefined()
    expect(r.rutinas.jue.ids.length).toBeGreaterThan(0)
    expect(r.ediciones).toEqual({ mar: 'clase' })
    expect(r.origen).toBe('editada')
    expect(r.reglas).toBe(REGLAS_SEMANA)
  })

  it('un día con entrenamiento registrado no cambia aunque sea hoy o después', () => {
    const workouts = [{ type: 'clase', date: addDays(LUNES, 4) }] // viernes
    const r = rehacer({ guardada, hoy: LUNES, workouts })
    expect(r.dias[4]).toEqual(guardada.dias[4])
    expect(r.rutinas.vie).toEqual(guardada.rutinas.vie)
    expect(r.dias[0].tipo).toBe('running')
    expect(r.rutinas.lun).toBeUndefined()
  })

  it('sin semana guardada, la nueva', () => {
    expect(rehacer({ guardada: null, hoy: LUNES }).dias).toEqual(armarSemanaPlan({ respuestas: otras, lunes: LUNES, hoy: LUNES }).semana.dias)
  })

  it('la sesión de fuerza ya hecha cuenta para los focos de los días que faltan', () => {
    const G4 = { ...RESPUESTAS, semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'gimnasio', vie: 'descanso', sab: 'gimnasio', dom: 'descanso' } }
    const base = armarSemanaPlan({ respuestas: G4, lunes: LUNES }).semana
    const lun = base.rutinas.lun
    const workouts = [{ type: 'fuerza', date: LUNES, exercises: lun.ids.map(id => ({ exerciseId: id, sets: [1, 2, 3].map(() => ({ reps: 10, weight: 10 })) })) }]
    const r = rehacerDesdeHoy({ guardada: base, respuestas: G4, lunes: LUNES, hoy: addDays(LUNES, 2), workouts }).semana
    expect(r.rutinas.lun).toEqual(lun)
    const todos = ['mie', 'jue', 'sab'].flatMap(d => r.rutinas[d].ids)
    expect(todos.filter(id => lun.ids.includes(id))).toEqual([]) // sin repetir lo hecho
    expect(new Set(['lun', 'mie', 'jue', 'sab'].map(d => r.rutinas[d].foco)).size).toBeGreaterThan(1)
  })
})

describe('reglas nuevas en una semana vieja', () => {
  it('sin `reglas`: rearma desde hoy (conserva ediciones y días entrenados); al día → null', () => {
    const { semana, bloque } = armar()
    const vieja = { ...semana, reglas: undefined, ediciones: { dom: 'descanso' } }
    const workouts = [{ type: 'fuerza', date: LUNES }]
    const r = actualizarReglas({ guardada: vieja, respuestas: RESPUESTAS, lunes: LUNES, hoy: addDays(LUNES, 1), workouts, bloque }).semana
    expect(r.reglas).toBe(REGLAS_SEMANA)
    expect(r.rutinas.lun).toEqual(semana.rutinas.lun)
    expect(r.ediciones).toEqual({ dom: 'descanso' })
    expect(actualizarReglas({ guardada: r, respuestas: RESPUESTAS, lunes: LUNES, hoy: LUNES })).toBeNull()
  })
})

describe('cambiar un día (solo esta semana)', () => {
  const { semana, bloque } = armar()

  it('a otro tipo: queda en ediciones; el plan base no cambia; los focos se rearman', () => {
    const r = editarDia({ semana, dia: 'lun', tipo: 'descanso', respuestas: RESPUESTAS, lunes: LUNES, bloque })
    expect(r.semana.ediciones).toEqual({ lun: 'descanso' })
    expect(r.semana.dias.map(d => d.tipo)).toEqual(semana.dias.map(d => d.tipo))
    expect(tipoDelDia(r.semana, 'lun')).toBe('descanso')
    expect(diasDeLaSemana(r.semana, LUNES, [])[0].rutina).toBeNull()
    expect(['mie', 'vie'].every(d => r.semana.rutinas[d].foco)).toBe(true)
    expect(r.semana.rutinas.lun).toBeUndefined()
  })

  it('a Gimnasio: arma su rutina y reparte los focos', () => {
    const r = editarDia({ semana, dia: 'jue', tipo: 'gimnasio', respuestas: RESPUESTAS, lunes: LUNES, bloque })
    expect(r.semana.ediciones).toEqual({ jue: 'gimnasio' })
    expect(r.semana.rutinas.jue.ids.length).toBeGreaterThan(0)
    expect(['lun', 'mie', 'jue', 'vie'].every(d => r.semana.rutinas[d].foco)).toBe(true)
  })

  it('con hoy: los días anteriores no cambian', () => {
    const r = editarDia({ semana, dia: 'vie', tipo: 'descanso', respuestas: RESPUESTAS, lunes: LUNES, hoy: addDays(LUNES, 2), bloque })
    expect(r.semana.rutinas.lun).toEqual(semana.rutinas.lun)
    expect(r.semana.rutinas.vie).toBeUndefined()
  })

  it('volver al tipo del plan borra la edición y conserva la rutina', () => {
    const a = editarDia({ semana, dia: 'lun', tipo: 'running', respuestas: RESPUESTAS, lunes: LUNES, bloque }).semana
    const b = editarDia({ semana: a, dia: 'lun', tipo: 'gimnasio', respuestas: RESPUESTAS, lunes: LUNES, bloque }).semana
    expect(b.ediciones).toEqual({})
    expect(b.rutinas.lun).toEqual(semana.rutinas.lun)
  })
})
describe('hechos', () => {
  const { semana } = armar()
  const W = [
    { type: 'fuerza', date: LUNES },
    { type: 'cardio', activity: 'Running', date: addDays(LUNES, 1) },
    { type: 'cardio', activity: 'Bici', date: addDays(LUNES, 5) },
    { type: 'clase', date: addDays(LUNES, 6) },
  ]

  it('fuerza → Gimnasio, running → Running, otra actividad no cuenta, Extra con cualquiera', () => {
    const d = diasDeLaSemana(semana, LUNES, W)
    expect(d.map(x => x.hecho)).toEqual([true, true, false, false, false, false, true])
    expect(diaHecho('clase', '2026-12-20', W)).toBe(true)
    expect(diaHecho('descanso', LUNES, W)).toBe(false)
    expect(diaHecho('running_largo', addDays(LUNES, 1), W)).toBe(true)
  })

  it('una sesión del plan cuenta para su día aunque se haga otro día (planDia)', () => {
    const w = [{ type: 'fuerza', date: addDays(LUNES, 3), planDia: { lunes: LUNES, dia: 'mie' } }]
    expect(diasDeLaSemana(semana, LUNES, w)[2].hecho).toBe(true)
  })

})

describe('sesión del plan', () => {
  it('versión corta: los dos primeros pares (y los saltos si van)', () => {
    expect(idsCortos(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['a', 'b', 'c', 'd'])
    expect(idsCortos(['pli_01', 'b', 'c', 'd', 'e', 'f'])).toEqual(['pli_01', 'b', 'c', 'd', 'e'])
    const r = { ids: ['a', 'b', 'c', 'd', 'e'] }
    expect(idsDeSesion(r)).toEqual(r.ids)
    expect(idsDeSesion(r, { corta: true })).toEqual(['a', 'b', 'c', 'd'])
  })

  it('planDia al guardar: solo en sesiones del plan', () => {
    expect(planDiaDe({ planSesion: { lunes: LUNES, dia: 'mie', corta: true } })).toEqual({ planDia: { lunes: LUNES, dia: 'mie' } })
    expect(planDiaDe({ planSesion: { lunes: LUNES, dia: 'mie', nombre: 'X', extra: true } })).toEqual({})
    expect(planDiaDe({ exercises: [] })).toEqual({})
  })

  describe('interruptor "Con máquinas"', () => {
    // Rutina con saltos (rodilla: salto + principales + accesorios).
    const rutina = Object.values(armar({ respuestas: { ...RESPUESTAS, minutos: 90 } }).semana.rutinas).find(r => r.huecos.salto)
    const crear = (id) => ({ exerciseId: id, sets: [{ reps: 10, weight: '' }] })
    const entradas = rutina.ids.map(crear)
    const accesorios = Object.entries(rutina.huecos).filter(([, id]) => !rutina.principales.includes(id) && ex(id).pattern !== 'salto')

    it('la rutina tiene saltos y accesorios que cambian con máquinas', () => {
      expect(ex(rutina.ids[0]).pattern).toBe('salto')
      expect(accesorios.some(([n, id]) => rutina.maquinas.huecos[n] !== id)).toBe(true)
    })

    it('prendido: solo cambian los accesorios; apagado: vuelven los básicos', () => {
      const con = aplicarMaquinas(entradas, rutina, true, crear)
      expect(con[0]).toBe(entradas[0]) // saltos
      rutina.principales.forEach(id => expect(con.find(e => e.exerciseId === id)).toBeTruthy())
      for (const [n, id] of accesorios) {
        const i = rutina.ids.indexOf(id)
        expect(con[i].exerciseId).toBe(rutina.maquinas.huecos[n] && !rutina.ids.includes(rutina.maquinas.huecos[n]) ? rutina.maquinas.huecos[n] : id)
      }
      const sin = aplicarMaquinas(con, rutina, false, crear)
      expect(sin.map(e => e.exerciseId)).toEqual(rutina.ids)
    })

    it('no toca ejercicios con series cargadas ni los agregados a mano', () => {
      const [n, id] = accesorios.find(([k, i]) => rutina.maquinas.huecos[k] !== i)
      const i = rutina.ids.indexOf(id)
      const tocadas = entradas.map((e, k) => (k === i ? { ...e, tocado: true } : e))
      const extra = [...tocadas, crear('hom_02')]
      const con = aplicarMaquinas(extra, rutina, true, crear)
      expect(con[i]).toBe(tocadas[i])
      expect(con.at(-1)).toBe(extra.at(-1))
      expect(rutina.maquinas.huecos[n]).not.toBe(id)
    })

    it('versión corta: la guardada (corta) y de vuelta a la completa', () => {
      const corta = aplicarCorta(entradas, rutina, { corta: true }, crear)
      expect(corta.map(e => e.exerciseId)).toEqual(rutina.corta)
      expect(aplicarCorta(corta, rutina, { corta: false }, crear).map(e => e.exerciseId)).toEqual(rutina.ids)
    })

    it('sin rutina de máquinas no cambia nada', () => {
      expect(aplicarMaquinas(entradas, { ...rutina, maquinas: null }, true, crear)).toBe(entradas)
    })
  })
})

describe('textos', () => {
  it('rango de la semana', () => {
    expect(rangoSemana('2026-12-14')).toBe('lun 14 – dom 20 dic')
    expect(rangoSemana('2026-12-28')).toBe('lun 28 dic – dom 3 ene')
  })
  it('foco de las piernas en la tarjeta', () => {
    expect(['A', 'C', 'FA'].map(f => etiquetaFoco({ foco: f }))).toEqual(['Cadera', 'Cadera', 'Cadera'])
    expect(['B', 'FB'].map(f => etiquetaFoco({ foco: f }))).toEqual(['Rodilla', 'Rodilla'])
    expect(etiquetaFoco({ foco: 'D' })).toBe('Liviano')
    expect(['S1', 'S2'].map(f => etiquetaFoco({ foco: f }))).toEqual(['Solo tren superior', 'Solo tren superior'])
    expect(etiquetaFoco({ plantilla: 'cadera_traccion' })).toBe('Cadera')
    expect(etiquetaFoco(null)).toBeNull()
  })
})

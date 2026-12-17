import { describe, it, expect } from 'vitest'
import {
  armarSemanaPlan, podarSemanas, semanasValidas, rehacerDesdeHoy, editarDia, tipoDelDia, diaHecho, diasDeLaSemana,
  progresoSemana, idsCortos, idsDeSesion, aplicarMaquinas, rangoSemana, planDiaDe, plantillaParaEdicion, piernasDe,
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
    expect(lun.plantilla).toBe(semana.dias[0].sesion.plantilla)
    expect(lun.ids).toHaveLength(6)
    expect(lun.principales).toHaveLength(2)
    expect(lun.nombre).toBeTruthy()
    expect(lun.maquinas.ids).toHaveLength(6)
    expect(bloque.principales[lun.plantilla]).toEqual(lun.principales)
  })

  it('evitar.espalda y never llegan a las rutinas', () => {
    const { semana } = armar({ respuestas: { ...RESPUESTAS, evitar: { espalda: true } }, neverIds: ['glut_01'] })
    for (const r of Object.values(semana.rutinas)) {
      for (const id of [...r.ids, ...r.maquinas.ids]) { expect(ex(id).cargaLumbar).toBeFalsy(); expect(id).not.toBe('glut_01') }
    }
  })

  it('accesorios distintos a la semana anterior guardada', () => {
    const previa = armar().semana
    const lunes = addDays(LUNES, 7)
    const { semana } = armarSemanaPlan({ respuestas: RESPUESTAS, lunes, semanaPrevia: previa })
    const r0 = previa.rutinas.lun
    const r1 = semana.rutinas.lun
    expect(r1.principales).toEqual(r0.principales)
    expect(r1.ids).not.toEqual(r0.ids)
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
  const nueva = armarSemanaPlan({ respuestas: otras, lunes: LUNES }).semana

  it('los días anteriores a hoy quedan como estaban; hoy y los que faltan cambian', () => {
    const hoy = addDays(LUNES, 2) // miércoles
    const r = rehacerDesdeHoy({ guardada: { ...guardada, ediciones: { mar: 'clase' } }, nueva, hoy })
    expect(r.dias.map(d => d.tipo)).toEqual(['gimnasio', 'running', 'running', 'gimnasio', 'descanso', 'gimnasio', 'descanso'])
    expect(r.rutinas.lun).toEqual(guardada.rutinas.lun)
    expect(r.rutinas.mie).toBeUndefined()
    expect(r.rutinas.jue).toEqual(nueva.rutinas.jue)
    expect(r.ediciones).toEqual({ mar: 'clase' })
    expect(r.origen).toBe('editada')
  })

  it('un día con entrenamiento registrado no cambia aunque sea hoy o después', () => {
    const hoy = LUNES
    const workouts = [{ type: 'clase', date: addDays(LUNES, 4) }] // viernes
    const r = rehacerDesdeHoy({ guardada, nueva, hoy, workouts })
    expect(r.dias[4]).toEqual(guardada.dias[4])
    expect(r.rutinas.vie).toEqual(guardada.rutinas.vie)
    expect(r.dias[0].tipo).toBe('running')
    expect(r.rutinas.lun).toBeUndefined()
  })

  it('sin semana guardada, la nueva', () => {
    expect(rehacerDesdeHoy({ guardada: null, nueva, hoy: LUNES }).dias).toEqual(nueva.dias)
  })
})

describe('cambiar un día (solo esta semana)', () => {
  const { semana, bloque } = armar()

  it('a otro tipo: queda en ediciones; el plan base no cambia', () => {
    const r = editarDia({ semana, dia: 'lun', tipo: 'descanso', respuestas: RESPUESTAS, lunes: LUNES, bloque })
    expect(r.semana.ediciones).toEqual({ lun: 'descanso' })
    expect(r.semana.dias).toEqual(semana.dias)
    expect(tipoDelDia(r.semana, 'lun')).toBe('descanso')
    expect(diasDeLaSemana(r.semana, LUNES, [])[0].rutina).toBeNull()
  })

  it('a Gimnasio: arma su rutina con una plantilla que no usa otro día', () => {
    const r = editarDia({ semana, dia: 'jue', tipo: 'gimnasio', respuestas: RESPUESTAS, lunes: LUNES, bloque })
    const usadas = ['lun', 'mie', 'vie'].map(d => semana.rutinas[d].plantilla)
    expect(r.semana.ediciones).toEqual({ jue: 'gimnasio' })
    expect(r.semana.rutinas.jue.ids.length).toBeGreaterThan(0)
    expect(usadas).not.toContain(r.semana.rutinas.jue.plantilla)
    expect(plantillaParaEdicion(semana, 'jue')).toBe(r.semana.rutinas.jue.plantilla)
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

  it('"Esta semana: N de M": sin Descanso ni Extra, con las ediciones', () => {
    const plan = { respuestas: RESPUESTAS, semanas: { [LUNES]: semana } }
    expect(progresoSemana(plan, LUNES, W)).toEqual({ hechas: 2, total: 5 })
    const editada = { ...plan, semanas: { [LUNES]: { ...semana, ediciones: { jue: 'running' } } } }
    expect(progresoSemana(editada, LUNES, W)).toEqual({ hechas: 2, total: 6 })
    // Sin semana guardada todavía: el total sale de las respuestas.
    expect(progresoSemana({ respuestas: RESPUESTAS }, LUNES, [])).toEqual({ hechas: 0, total: 5 })
    expect(progresoSemana(null, LUNES, [])).toEqual({ hechas: 0, total: 0 })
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
    expect(planDiaDe({ exercises: [] })).toEqual({})
  })

  describe('interruptor "Con máquinas"', () => {
    // Rutina de rodilla con saltos (salto + 2 principales + accesorios).
    const rutina = armar({ respuestas: { ...RESPUESTAS, minutos: 90 } }).semana.rutinas.vie // vie = rodilla_empuje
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
  it('piernas', () => {
    expect(piernasDe('cadera_traccion')).toBe('fuertes')
    expect(piernasDe('suave_pecho_brazos')).toBe('suaves')
  })
})

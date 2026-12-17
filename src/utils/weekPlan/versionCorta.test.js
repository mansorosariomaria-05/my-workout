// Interruptor "Versión corta" del registro (aplicarCorta): ida y vuelta, no quita ejercicios con series y se combina
// con "Con máquinas".
import { describe, it, expect } from 'vitest'
import { armarSemanaPlan, aplicarCorta, aplicarMaquinas, idsCortos } from './semanasPlan.js'

const LUNES = '2026-12-14'
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: {}, caminata: {}, minutos: 75, evitar: { espalda: false },
}
const semana = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
// Una rutina con versión con máquinas que cambie algún accesorio.
const [dia, rutina] = Object.entries(semana.rutinas).find(([, r]) => r.maquinas && r.ids.some(id => !r.maquinas.ids.includes(id)))
const crear = (id) => ({ exerciseId: id, sets: [{ reps: 8, weight: 20 }] })
const ids = (lista) => lista.map(e => e.exerciseId)
const completa = () => rutina.ids.map(crear)

describe('aplicarCorta', () => {
  it(`la rutina de prueba (${dia}) tiene más ejercicios que la versión corta`, () => {
    expect(rutina.ids.length).toBeGreaterThan(idsCortos(rutina.ids).length)
    expect(idsCortos(rutina.ids)).toHaveLength(4) // los dos primeros pares, sin saltos
  })

  it('prendida: quedan los dos primeros pares; apagada: vuelve la rutina completa en orden', () => {
    const corta = aplicarCorta(completa(), rutina, { corta: true }, crear)
    expect(ids(corta)).toEqual(idsCortos(rutina.ids))
    const vuelta = aplicarCorta(corta, rutina, { corta: false }, crear)
    expect(ids(vuelta)).toEqual(rutina.ids)
    // Los que ya estaban son las mismas entradas (no se recrean).
    expect(vuelta[0]).toBe(corta[0])
  })

  it('nunca quita un ejercicio con series cargadas en esta sesión (tocado)', () => {
    const lista = completa()
    const ultimo = lista.length - 1
    lista[ultimo] = { ...lista[ultimo], tocado: true, sets: [{ reps: 10, weight: 30 }] }
    const corta = aplicarCorta(lista, rutina, { corta: true }, crear)
    expect(ids(corta)).toEqual([...idsCortos(rutina.ids), rutina.ids[ultimo]])
    expect(corta.at(-1).sets).toEqual([{ reps: 10, weight: 30 }])
    expect(ids(aplicarCorta(corta, rutina, { corta: false }, crear))).toEqual(rutina.ids)
  })

  it('respeta lo que se cambió con "Cambiar" y lo agregado a mano', () => {
    const lista = completa()
    lista[1] = { exerciseId: 'pec_99', originalExerciseId: rutina.ids[1], sets: [] }
    const agregado = { exerciseId: 'gem_01', sets: [] }
    const corta = aplicarCorta([...lista, agregado], rutina, { corta: true }, crear)
    expect(ids(corta)).toEqual([rutina.ids[0], 'pec_99', ...idsCortos(rutina.ids).slice(2), 'gem_01'])
  })

  it('combinado con "Con máquinas": al volver a completa, los que faltan llegan en su versión con máquinas', () => {
    const conMaq = aplicarMaquinas(completa(), rutina, true, crear)
    const corta = aplicarCorta(conMaq, rutina, { corta: true, conMaquinas: true }, crear)
    expect(ids(corta)).toEqual(ids(conMaq).slice(0, idsCortos(rutina.ids).length))
    const vuelta = aplicarCorta(corta, rutina, { corta: false, conMaquinas: true }, crear)
    expect(ids(vuelta)).toEqual(ids(conMaq))
    // Y apagar "Con máquinas" después vuelve a la básica completa.
    expect(ids(aplicarMaquinas(vuelta, rutina, false, crear))).toEqual(rutina.ids)
  })
})

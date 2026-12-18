import { describe, it, expect } from 'vitest'
import { exercises } from '../data/exercises.js'
import { nombreSesion } from './sessionName.js'

const sets = (n) => Array.from({ length: n }, () => ({ reps: 10, weight: 20 }))
const ex = (muscle, n = 3, extra = {}) => ({ name: `${muscle} ej`, muscle, sets: sets(n), ...extra })

describe('nombreSesion', () => {
  it('Hip Thrust + Jalón + Step-up + Press hombros + B-stance + Gemelos (3 series c/u) → "Glúteos y Espalda"', () => {
    const exercises = [
      ex('Glúteos', 3, { name: 'Hip Thrust' }),
      ex('Espalda', 3, { name: 'Jalón al pecho' }),
      ex('Glúteos', 3, { name: 'Step-ups al cajón alto' }),
      ex('Hombros', 3, { name: 'Press hombros' }),
      ex('Isquios', 3, { name: 'Peso muerto B-stance' }),
      ex('Gemelos', 3, { name: 'Elevación de talones de pie' }),
    ]
    expect(nombreSesion(exercises)).toBe('Glúteos y Espalda')
  })

  it('solo piernas: los dos de abajo con más series', () => {
    expect(nombreSesion([ex('Cuádriceps', 4), ex('Glúteos', 5), ex('Gemelos', 2)])).toBe('Glúteos y Cuádriceps')
  })

  it('solo arriba: los dos de arriba con más series', () => {
    expect(nombreSesion([ex('Bíceps', 3), ex('Pecho', 4), ex('Tríceps', 4)])).toBe('Pecho y Tríceps')
  })

  it('un solo músculo: ese solo', () => {
    expect(nombreSesion([ex('Pecho'), ex('Pecho', 4)])).toBe('Pecho')
  })

  it('core solo aparece si no hay otro músculo', () => {
    expect(nombreSesion([ex('Abdominales', 3)])).toBe('Abdominales')
    expect(nombreSesion([ex('Core & Estabilidad', 4), ex('Abdominales', 3)])).toBe('Core & Estabilidad y Abdominales')
    expect(nombreSesion([ex('Abdominales', 9), ex('Hombros', 1)])).toBe('Hombros')
    expect(nombreSesion([ex('Abdominales', 9), ex('Glúteos', 1), ex('Pecho', 1)])).toBe('Glúteos y Pecho')
  })

  it('empate: gana el que aparece primero en la rutina', () => {
    expect(nombreSesion([ex('Cuádriceps', 3), ex('Glúteos', 3), ex('Bíceps', 3), ex('Espalda', 3)])).toBe('Cuádriceps y Bíceps')
    expect(nombreSesion([ex('Glúteos', 3), ex('Cuádriceps', 3), ex('Espalda', 3), ex('Bíceps', 3)])).toBe('Glúteos y Espalda')
    expect(nombreSesion([ex('Core & Estabilidad', 3), ex('Abdominales', 3)])).toBe('Core & Estabilidad y Abdominales')
    // Más series gana aunque aparezca después.
    expect(nombreSesion([ex('Hombros', 3), ex('Gemelos', 3), ex('Espalda', 4)])).toBe('Gemelos y Espalda')
  })

  it('usa originalMuscle si existe (ejercicio reemplazado)', () => {
    expect(nombreSesion([ex('Glúteos', 3, { originalMuscle: 'Isquios' }), ex('Pecho', 2)])).toBe('Isquios y Pecho')
  })

  it('ejercicios sin series (rutina generada) suman 1 cada uno', () => {
    const generated = [{ muscle: 'Pecho', sets: 3 }, { muscle: 'Cuádriceps' }, { muscle: 'Cuádriceps', sets: [] }, { muscle: 'Glúteos' }]
    expect(nombreSesion(generated)).toBe('Cuádriceps y Pecho')
  })

  it('movilidad no cuenta; lista vacía, sin datos o sin músculos válidos → "Fuerza"', () => {
    expect(nombreSesion([ex('Movilidad', 5), ex('Hombros', 1)])).toBe('Hombros')
    expect(nombreSesion([])).toBe('Fuerza')
    expect(nombreSesion(undefined)).toBe('Fuerza')
    expect(nombreSesion([ex('Movilidad', 3), { name: 'sin músculo' }])).toBe('Fuerza')
  })
})

describe('nombreSesion: manda el ejercicio principal de cada bloque', () => {
  const de = (id, n = 3, extra = {}) => ({ exerciseId: id, muscle: exercises.find(e => e.id === id)?.muscle, sets: sets(n), ...extra })
  it('Hip Thrust a una pierna define abajo aunque la isométrica tenga más series, y el remo en prono define arriba', () => {
    expect(nombreSesion([
      de('glut_02'), de('esp_06'), de('cua_07', 4), de('hom_06'), de('gem_03'), de('isq_04'),
      { exerciseId: 'propio-1', name: 'Uno propio', sets: sets(3) },
    ])).toBe('Glúteos y Espalda')
  })
  it('con dos principales gana el de más series; en empate, el primero', () => {
    expect(nombreSesion([de('cua_03', 3), de('glut_01', 4), de('pec_01', 3), de('esp_04', 3)])).toBe('Glúteos y Pecho')
  })
  it('un salto, un monoarticular o un nivel C no definen el nombre si hay un principal', () => {
    expect(nombreSesion([de('pli_01', 5), de('cua_03', 3), de('hom_02', 5), de('esp_05', 2)])).toBe('Cuádriceps y Espalda')
  })
  it('sin principal: el músculo con más series directas según los metadatos', () => {
    // Puente de glúteo y puente con pies elevados: Glúteos es principal en los dos, Isquios en uno.
    expect(nombreSesion([de('isq_05', 4), de('glut_07', 3), de('bic_02')])).toBe('Glúteos y Bíceps')
  })
  it('un entrenamiento viejo con el músculo anterior del catálogo usa el actual; un reemplazo, el original', () => {
    expect(nombreSesion([de('adu_04', 3, { muscle: 'Aductores', originalMuscle: 'Aductores' }), de('esp_05')])).toBe('Cuádriceps y Espalda')
    expect(nombreSesion([de('cua_03', 3, { originalMuscle: 'Glúteos' }), de('esp_05')])).toBe('Glúteos y Espalda')
  })
  it('el tibial anterior no da nombre', () => {
    expect(nombreSesion([de('gem_06', 5), de('pec_01')])).toBe('Pecho')
  })
})

import { describe, it, expect } from 'vitest'
import {
  OBJETIVOS, emptyRespuestas, emptyCarrera, planSteps, validateStep, validateRespuestas, normalizeRespuestas, planDoc,
  profileSyncFor, OBJETIVO_PERFIL, runningBaseline, initialRespuestas, mostrarNotaCombinacion, hmsToSeconds,
  partsToHms, hmsToParts, readPlanDraft, writePlanDraft, clearPlanDraft, PLAN_DRAFT_KEY, hasSavedAnswers,
  validarOtraCarrera, stepSummary, kmCarreraLabel,
} from './planAnswers.js'

const TODAY = '2026-12-15'

// Respuestas completas válidas (fuerza, sin condicionales).
const base = (over = {}) => ({
  ...emptyRespuestas(),
  objetivoPrincipal: 'fuerza',
  horizonteSemanas: 12,
  diasDisponibles: ['lun', 'mie', 'vie'],
  minutosPorSesion: 60,
  tipoRutina: 'fullbody',
  nivel: 'intermedio',
  equipamiento: 'gym',
  lesiones: { tiene: false, detalle: '' },
  ...over,
})
const carreraOk = (over = {}) => ({
  ...emptyCarrera(), distancia: '21K', meta: 'terminar', kmSemanaActual: '25', largaActualKm: '12',
  yaCorrio21k: false, diaLarga: 'dom', ...over,
})
const storage = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }
}

describe('opciones', () => {
  it('9 objetivos con clave y etiqueta', () => {
    expect(OBJETIVOS.map(o => o.key)).toEqual(['carrera', 'reducir_grasa', 'masa', 'fuerza', 'resistencia', 'hiit', 'salud', 'movilidad', 'volver'])
  })
})

describe('validaciones por paso', () => {
  it('objetivo principal obligatorio', () => {
    expect(validateStep('objetivoPrincipal', emptyRespuestas(), TODAY)).toBeTruthy()
    expect(validateStep('objetivoPrincipal', base(), TODAY)).toBeNull()
  })
  it('secundarios: máximo 2, sin repetir el principal ni entre sí', () => {
    expect(validateStep('objetivosSecundarios', base({ objetivosSecundarios: ['masa', 'salud'] }), TODAY)).toBeNull()
    expect(validateStep('objetivosSecundarios', base({ objetivosSecundarios: ['masa', 'salud', 'hiit'] }), TODAY)).toMatch(/hasta 2/)
    expect(validateStep('objetivosSecundarios', base({ objetivosSecundarios: ['fuerza'] }), TODAY)).toMatch(/principal/)
    expect(validateStep('objetivosSecundarios', base({ objetivosSecundarios: ['masa', 'masa'] }), TODAY)).toMatch(/repitas/)
  })
  it('carrera: fecha obligatoria y futura', () => {
    const r = base({ objetivoPrincipal: 'carrera', horizonteSemanas: null })
    expect(validateStep('plazo', r, TODAY)).toMatch(/fecha de la carrera/)
    expect(validateStep('plazo', { ...r, fechaObjetivo: TODAY }, TODAY)).toMatch(/futura/)
    expect(validateStep('plazo', { ...r, fechaObjetivo: '2026-12-01' }, TODAY)).toMatch(/futura/)
    expect(validateStep('plazo', { ...r, fechaObjetivo: '2027-04-12' }, TODAY)).toBeNull()
    expect(validateStep('plazo', { ...r, fechaObjetivo: '2027-02-30' }, TODAY)).toMatch(/válida/)
  })
  it('otros objetivos: fecha futura opcional o "Sin fecha" con 8/12/16 semanas', () => {
    expect(validateStep('plazo', base({ horizonteSemanas: null }), TODAY)).toBeTruthy()
    expect(validateStep('plazo', base({ horizonteSemanas: 10 }), TODAY)).toBeTruthy()
    ;[8, 12, 16].forEach(h => expect(validateStep('plazo', base({ horizonteSemanas: h }), TODAY)).toBeNull())
    expect(validateStep('plazo', base({ horizonteSemanas: null, fechaObjetivo: '2027-03-01' }), TODAY)).toBeNull()
    expect(validateStep('plazo', base({ horizonteSemanas: null, fechaObjetivo: '2026-11-01' }), TODAY)).toMatch(/futura/)
  })
  it('días: mínimo 2', () => {
    expect(validateStep('diasDisponibles', base({ diasDisponibles: ['lun'] }), TODAY)).toBeTruthy()
    expect(validateStep('diasDisponibles', base({ diasDisponibles: ['lun', 'xx'] }), TODAY)).toBeTruthy()
    expect(validateStep('diasDisponibles', base({ diasDisponibles: ['lun', 'dom'] }), TODAY)).toBeNull()
  })
  it('minutos, nivel y equipamiento', () => {
    expect(validateStep('minutosPorSesion', base({ minutosPorSesion: 50 }), TODAY)).toBeTruthy()
    expect(validateStep('nivel', base({ nivel: 'experto' }), TODAY)).toBeTruthy()
    expect(validateStep('equipamiento', base({ equipamiento: null }), TODAY)).toBeTruthy()
  })
  it('lesiones: sí necesita texto', () => {
    expect(validateStep('lesiones', base({ lesiones: { tiene: null, detalle: '' } }), TODAY)).toBeTruthy()
    expect(validateStep('lesiones', base({ lesiones: { tiene: true, detalle: '  ' } }), TODAY)).toMatch(/cuál/)
    expect(validateStep('lesiones', base({ lesiones: { tiene: true, detalle: 'Rodilla' } }), TODAY)).toBeNull()
  })
  it('actividades fijas: en días disponibles, clase de la lista o deporte con nombre', () => {
    const ok = base({ actividadesFijas: [{ dia: 'mie', tipo: 'clase', nombre: 'HIIT', minutos: '' }, { dia: 'vie', tipo: 'deporte', nombre: 'Pádel', minutos: '90' }] })
    expect(validateStep('actividadesFijas', ok, TODAY)).toBeNull()
    expect(validateStep('actividadesFijas', base({ actividadesFijas: [{ dia: 'mar', tipo: 'clase', nombre: 'HIIT' }] }), TODAY)).toMatch(/días disponibles/)
    expect(validateStep('actividadesFijas', base({ actividadesFijas: [{ dia: 'lun', tipo: 'clase', nombre: 'Yoga' }] }), TODAY)).toBeTruthy()
    expect(validateStep('actividadesFijas', base({ actividadesFijas: [{ dia: 'lun', tipo: 'deporte', nombre: ' ' }] }), TODAY)).toBeTruthy()
    expect(validateStep('actividadesFijas', base({ actividadesFijas: [{ dia: 'lun', tipo: 'deporte', nombre: 'Tenis', minutos: '0' }] }), TODAY)).toBeTruthy()
  })
  it('carrera: distancia, meta y tiempo objetivo', () => {
    const r = (c) => base({ objetivoPrincipal: 'carrera', carrera: carreraOk(c) })
    expect(validateStep('carreraObjetivo', r({}), TODAY)).toBeNull()
    expect(validateStep('carreraObjetivo', r({ distancia: '15K' }), TODAY)).toBeTruthy()
    expect(validateStep('carreraObjetivo', r({ meta: 'tiempo', tiempoObjetivo: null }), TODAY)).toMatch(/h:mm:ss/)
    expect(validateStep('carreraObjetivo', r({ meta: 'tiempo', tiempoObjetivo: '1:55:00' }), TODAY)).toBeNull()
  })
  it('carrera: km por semana 0–200 y larga 0–50', () => {
    const r = (c) => base({ objetivoPrincipal: 'carrera', carrera: carreraOk(c) })
    expect(validateStep('carreraVolumen', r({ kmSemanaActual: '0', largaActualKm: '0' }), TODAY)).toBeNull()
    expect(validateStep('carreraVolumen', r({ kmSemanaActual: '201' }), TODAY)).toBeTruthy()
    expect(validateStep('carreraVolumen', r({ largaActualKm: '50,5' }), TODAY)).toBeTruthy()
    expect(validateStep('carreraVolumen', r({ kmSemanaActual: '' }), TODAY)).toBeTruthy()
  })
  it('carrera: 21K previo obligatorio y tiempo reciente opcional pero completo', () => {
    const r = (c) => base({ objetivoPrincipal: 'carrera', carrera: carreraOk(c) })
    expect(validateStep('carreraExperiencia', r({ yaCorrio21k: null }), TODAY)).toBeTruthy()
    expect(validateStep('carreraExperiencia', r({ tiempoReciente: { distancia: '10K', tiempo: '0:52:30' } }), TODAY)).toBeNull()
    expect(validateStep('carreraExperiencia', r({ tiempoReciente: { distancia: '42K', tiempo: '3:50:00' } }), TODAY)).toBeTruthy()
    expect(validateStep('carreraExperiencia', r({ tiempoReciente: { distancia: '5K', tiempo: '25' } }), TODAY)).toBeTruthy()
  })
  it('día de la larga dentro de los días disponibles', () => {
    const r = (dia) => base({ objetivoPrincipal: 'carrera', diasDisponibles: ['mar', 'jue', 'sab'], carrera: carreraOk({ diaLarga: dia }) })
    expect(validateStep('diaLarga', r('sab'), TODAY)).toBeNull()
    expect(validateStep('diaLarga', r('dom'), TODAY)).toBeTruthy()
  })
  it('cardio preferido: al menos uno', () => {
    expect(validateStep('cardioPreferido', base({ cardioPreferido: [] }), TODAY)).toBeTruthy()
    expect(validateStep('cardioPreferido', base({ cardioPreferido: ['bici', 'hiit'] }), TODAY)).toBeNull()
  })
  it('validateRespuestas junta los errores de los pasos que corresponden', () => {
    expect(validateRespuestas(base(), TODAY)).toEqual({})
    expect(Object.keys(validateRespuestas(base({ objetivosSecundarios: ['reducir_grasa'] }), TODAY))).toEqual(['cardioPreferido'])
  })
})

describe('preguntas condicionales', () => {
  it('sin carrera ni reducir_grasa: solo las generales', () => {
    expect(planSteps(base())).toEqual(['objetivoPrincipal', 'objetivosSecundarios', 'plazo', 'diasDisponibles', 'minutosPorSesion', 'tipoRutina', 'nivel', 'equipamiento', 'lesiones', 'actividadesFijas'])
  })
  it('carrera como principal o secundario agrega las de carrera', () => {
    const extra = ['carreraObjetivo', 'carreraVolumen', 'carreraExperiencia', 'diaLarga']
    expect(planSteps(base({ objetivoPrincipal: 'carrera' })).slice(-5)).toEqual([...extra, 'otrasCarreras'])
    expect(planSteps(base({ objetivosSecundarios: ['carrera'] })).slice(-4)).toEqual(extra)
  })
  it('reducir_grasa como principal o secundario agrega cardio preferido', () => {
    expect(planSteps(base({ objetivoPrincipal: 'reducir_grasa' })).at(-1)).toBe('cardioPreferido')
    expect(planSteps(base({ objetivosSecundarios: ['reducir_grasa'] })).at(-1)).toBe('cardioPreferido')
  })
  it('nota al combinar carrera con masa o fuerza', () => {
    expect(mostrarNotaCombinacion(base({ objetivoPrincipal: 'carrera', objetivosSecundarios: ['masa'] }))).toBe(true)
    expect(mostrarNotaCombinacion(base({ objetivoPrincipal: 'fuerza', objetivosSecundarios: ['carrera'] }))).toBe(true)
    expect(mostrarNotaCombinacion(base({ objetivoPrincipal: 'carrera', objetivosSecundarios: ['salud'] }))).toBe(false)
  })
  it('normalizar borra lo que ya no corresponde (todas las claves presentes)', () => {
    const r = normalizeRespuestas(base({ carrera: carreraOk(), cardioPreferido: ['bici'], objetivosSecundarios: ['fuerza', 'masa'] }))
    expect(r.carrera).toBeNull()
    expect(r.cardioPreferido).toBeNull()
    expect(r.objetivosSecundarios).toEqual(['masa'])
    expect(Object.keys(r).sort()).toEqual(Object.keys(emptyRespuestas()).sort())
  })
  it('normalizar con carrera convierte números y limpia el tiempo si la meta es terminar', () => {
    const r = normalizeRespuestas(base({ objetivoPrincipal: 'carrera', horizonteSemanas: 12, fechaObjetivo: '2027-04-12', carrera: carreraOk({ kmSemanaActual: '22,5', tiempoObjetivo: '1:50:00' }) }))
    expect(r.carrera).toMatchObject({ kmSemanaActual: 22.5, largaActualKm: 12, tiempoObjetivo: null, diaLarga: 'dom' })
    expect(r.horizonteSemanas).toBeNull()
  })
  it('planDoc: versión 1 y respuestas, sin campos del plan generado', () => {
    expect(planDoc(base())).toMatchObject({ version: 1, respuestas: { objetivoPrincipal: 'fuerza' } })
    expect(Object.keys(planDoc(base())).sort()).toEqual(['respuestas', 'version'])
    expect(hasSavedAnswers(planDoc(base()))).toBe(true)
    expect(hasSavedAnswers(null)).toBe(false)
  })
})

describe('tiempos h:mm:ss', () => {
  it('parseo y armado', () => {
    expect(hmsToSeconds('1:05:30')).toBe(3930)
    expect(hmsToSeconds('0:00:00')).toBeNull()
    expect(hmsToSeconds('1:60:00')).toBeNull()
    expect(partsToHms('1', '5', '3')).toBe('1:05:03')
    expect(partsToHms('', '', '')).toBeNull()
    expect(hmsToParts('0:52:30')).toEqual({ h: '0', m: '52', s: '30' })
  })
})

describe('precarga desde el historial de Running', () => {
  const run = (date, distancia, activity = 'Running') => ({ type: 'cardio', date, activity, distancia, durationSeconds: 1800 })
  it('km por semana (promedio de 30 días) y la salida más larga', () => {
    const workouts = [run('2026-12-14', 10), run('2026-12-10', 20), run('2026-11-20', 15), run('2026-11-15', 30), run('2026-12-12', 8, 'Bici')]
    // Dentro de 30 días (desde 2026-11-16): 10 + 20 + 15 = 45 → 45 × 7 / 30 = 10,5 km/sem; larga 20.
    expect(runningBaseline(workouts, TODAY)).toEqual({ kmSemanaActual: 10.5, largaActualKm: 20 })
  })
  it('sin carreras en el período → null', () => {
    expect(runningBaseline([run('2026-10-01', 10)], TODAY)).toBeNull()
    expect(runningBaseline([], TODAY)).toBeNull()
  })
  it('las fechas futuras no cuentan', () => {
    expect(runningBaseline([run('2026-12-20', 10)], TODAY)).toBeNull()
  })
  it('initialRespuestas completa los km vacíos con el historial, sin pisar lo que ya cargó', () => {
    const baseline = { kmSemanaActual: 18, largaActualKm: 14 }
    expect(initialRespuestas({ carrera: { distancia: '10K' } }, baseline).carrera).toMatchObject({ kmSemanaActual: 18, largaActualKm: 14 })
    expect(initialRespuestas({ carrera: { kmSemanaActual: 30, largaActualKm: null } }, baseline).carrera).toMatchObject({ kmSemanaActual: 30, largaActualKm: 14 })
    expect(emptyCarrera(baseline)).toMatchObject({ kmSemanaActual: 18, largaActualKm: 14 })
  })
  it('sin respuestas guardadas arranca vacío', () => {
    expect(initialRespuestas(null)).toEqual(emptyRespuestas())
  })
})

describe('sincronización con el perfil', () => {
  it('días, nivel, lesiones y objetivo', () => {
    expect(profileSyncFor(base({ lesiones: { tiene: true, detalle: ' Hombro derecho ' } }))).toEqual({
      diasSemana: 3, nivel: 'intermedio', lesiones: 'Hombro derecho', lesionesYes: true, objetivo: 'Ganar fuerza',
    })
  })
  it('sin lesiones → "Ninguna" y lesionesYes false', () => {
    expect(profileSyncFor(base())).toMatchObject({ lesiones: 'Ninguna', lesionesYes: false })
  })
  it('nivel principiante sigue siendo detectado por isBeginner (empieza con "principiante")', () => {
    expect(profileSyncFor(base({ nivel: 'principiante' })).nivel.toLowerCase().startsWith('principiante')).toBe(true)
  })
  it('mapeo provisorio de objetivo', () => {
    expect(OBJETIVO_PERFIL).toEqual({
      fuerza: 'Ganar fuerza', carrera: 'Ganar fuerza', masa: 'Ganar masa muscular', reducir_grasa: 'Tonificar',
      resistencia: 'Mejorar resistencia', hiit: 'Mejorar resistencia',
      salud: 'Bienestar general', movilidad: 'Bienestar general', volver: 'Bienestar general',
    })
    OBJETIVOS.forEach(o => expect(profileSyncFor(base({ objetivoPrincipal: o.key })).objetivo).toBe(OBJETIVO_PERFIL[o.key]))
  })
})

describe('borrador local', () => {
  it('guarda, lee y borra plan_draft_{uid}', () => {
    const s = storage()
    expect(readPlanDraft('u1', s)).toBeNull()
    writePlanDraft('u1', { step: 'nivel', respuestas: base() }, s)
    expect(s.m.has(PLAN_DRAFT_KEY('u1'))).toBe(true)
    const d = readPlanDraft('u1', s)
    expect(d.step).toBe('nivel')
    expect(d.respuestas.objetivoPrincipal).toBe('fuerza')
    expect(readPlanDraft('u2', s)).toBeNull()
    clearPlanDraft('u1', s)
    expect(readPlanDraft('u1', s)).toBeNull()
  })
  it('borrador dañado o sin storage → null, sin errores', () => {
    const s = storage()
    s.setItem(PLAN_DRAFT_KEY('u1'), '{no es json')
    expect(readPlanDraft('u1', s)).toBeNull()
    expect(readPlanDraft('u1', null)).toBeNull()
    expect(writePlanDraft('u1', { step: 'nivel', respuestas: {} }, { setItem: () => { throw new Error('lleno') } })).toBe(false)
  })
})

import { stepSummary } from './planAnswers.js'
describe('resumen de la revisión', () => {
  it('textos cortos por paso', () => {
    const r = base({
      objetivoPrincipal: 'carrera', objetivosSecundarios: ['masa'], fechaObjetivo: '2027-04-12', horizonteSemanas: null,
      diasDisponibles: ['vie', 'lun', 'mie'], actividadesFijas: [{ dia: 'mie', tipo: 'clase', nombre: 'HIIT', minutos: '45' }],
      carrera: carreraOk({ meta: 'tiempo', tiempoObjetivo: '1:55:00', kmSemanaActual: '22,5', tiempoReciente: { distancia: '10K', tiempo: '0:52:00' } }),
    })
    expect(stepSummary('objetivoPrincipal', r)).toBe('Correr una carrera')
    expect(stepSummary('objetivosSecundarios', r)).toBe('Ganar masa muscular')
    expect(stepSummary('plazo', r)).toBe('12/04/2027')
    expect(stepSummary('plazo', base())).toBe('Sin fecha · 12 semanas')
    expect(stepSummary('diasDisponibles', r)).toBe('Lun · Mié · Vie')
    expect(stepSummary('actividadesFijas', r)).toBe('Mié: HIIT (45 min)')
    expect(stepSummary('carreraObjetivo', r)).toBe('21K · en 1:55:00')
    expect(stepSummary('carreraVolumen', r)).toBe('22,5 km/semana · larga 12 km')
    expect(stepSummary('carreraExperiencia', r)).toBe('Todavía no corrió 21K · 10K en 0:52:00')
    expect(stepSummary('diaLarga', r)).toBe('Domingo')
    expect(stepSummary('lesiones', base())).toBe('No')
  })
})

describe('tipoRutina (organización de las sesiones de fuerza)', () => {
  it('va después de minutosPorSesion y antes de nivel', () => {
    const s = planSteps(base())
    expect(s.indexOf('tipoRutina')).toBe(s.indexOf('minutosPorSesion') + 1)
    expect(s.indexOf('nivel')).toBe(s.indexOf('tipoRutina') + 1)
  })
  it('valores válidos y obligatoria', () => {
    for (const k of ['fullbody', 'split', 'indistinto']) expect(validateStep('tipoRutina', base({ tipoRutina: k }), TODAY)).toBe(null)
    expect(validateStep('tipoRutina', base({ tipoRutina: null }), TODAY)).toBeTruthy()
    expect(validateStep('tipoRutina', base({ tipoRutina: 'ppl' }), TODAY)).toBeTruthy()
    expect(normalizeRespuestas(base({ tipoRutina: 'split' })).tipoRutina).toBe('split')
    expect(normalizeRespuestas(base({ tipoRutina: 'ppl' })).tipoRutina).toBe(null)
  })
  it('respuestas viejas sin el campo: faltante, y el asistente la precarga en fullbody', () => {
    const vieja = { ...base() }
    delete vieja.tipoRutina
    expect(validateRespuestas(vieja, TODAY)).toHaveProperty('tipoRutina')
    expect(initialRespuestas(vieja).tipoRutina).toBe('fullbody')
    expect(initialRespuestas({ ...vieja, tipoRutina: 'split' }).tipoRutina).toBe('split')
    expect(initialRespuestas(null).tipoRutina).toBe(null) // sin respuestas guardadas: la elige
  })
  it('aparece en la revisión', () => {
    expect(stepSummary('tipoRutina', base({ tipoRutina: 'split' }))).toBe('Dividido')
    expect(stepSummary('tipoRutina', base({ tipoRutina: null }))).toBe('—')
  })
})

describe('otras carreras (respuestas.otrasCarreras)', () => {
  const carrera = (over = {}) => ({
    ...emptyRespuestas(), objetivoPrincipal: 'carrera', fechaObjetivo: '2027-05-02', diasDisponibles: ['mar', 'jue', 'dom'],
    minutosPorSesion: 60, tipoRutina: 'fullbody', nivel: 'intermedio', equipamiento: 'gym', lesiones: { tiene: false, detalle: '' },
    carrera: { ...emptyCarrera(), distancia: '42K', meta: 'terminar', kmSemanaActual: 20, largaActualKm: 12, yaCorrio21k: false, diaLarga: 'dom' },
    ...over,
  })
  const c = (fecha, distanciaKm, id = fecha, nombre = null) => ({ id, fecha, distanciaKm, nombre })
  const v = (x, r = carrera(), otras = []) => validarOtraCarrera(x, r, TODAY, otras)

  it('el paso aparece solo con objetivo principal carrera, al final de los de carrera', () => {
    const steps = planSteps(carrera())
    expect(steps[steps.length - 1]).toBe('otrasCarreras')
    expect(planSteps(base({ objetivosSecundarios: ['carrera'] }))).not.toContain('otrasCarreras')
  })
  it('válida: futura, 3 semanas antes, más corta y sola en su semana', () => {
    expect(v(c('2027-03-07', 10))).toBe(null)
    expect(v(c('2027-04-11', 21.1))).toBe(null) // justo 3 semanas antes
  })
  it('fecha futura', () => {
    expect(v(c('2026-12-15', 10))).toBe('La fecha tiene que ser futura.')
    expect(v(c('2026-12-01', 10))).toBe('La fecha tiene que ser futura.')
    expect(v(c('2027-02-30', 10))).toBe('Elegí la fecha de la carrera.')
  })
  it('al menos 3 semanas antes de la principal', () => {
    expect(v(c('2027-04-12', 10))).toBe('Tiene que ser al menos 3 semanas antes de tu carrera principal.')
  })
  it('distancia: entre 3 y 42 km y menor que la principal', () => {
    expect(v(c('2027-03-07', 2))).toBe('La distancia va de 3 a 42 km.')
    expect(v(c('2027-03-07', 43))).toBe('La distancia va de 3 a 42 km.')
    expect(v(c('2027-03-07', 42.2))).toBe('La distancia va de 3 a 42 km.')
    const r21 = carrera({ carrera: { ...carrera().carrera, distancia: '21K' } })
    expect(v(c('2027-03-07', 21.1), r21)).toBe('Tiene que ser más corta que tu carrera principal.')
    expect(v(c('2027-03-07', 15), r21)).toBe(null)
  })
  it('sin dos carreras en la misma semana (la misma carrera no choca consigo)', () => {
    const otras = [c('2027-03-06', 10, 'a')]
    expect(v(c('2027-03-07', 5, 'b'), carrera(), otras)).toBe('Ya tenés otra carrera esa semana.')
    expect(v(c('2027-03-07', 5, 'a'), carrera(), otras)).toBe(null)
    expect(v(c('2027-03-08', 5, 'b'), carrera(), otras)).toBe(null)
  })
  it('máximo 6 próximas', () => {
    const otras = ['2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31', '2027-02-07', '2027-02-14'].map(f => c(f, 5))
    expect(v(c('2027-03-07', 10, 'x'), carrera(), otras)).toBe('Podés cargar hasta 6 carreras.')
    expect(v(c('2027-03-07', 10, 'x'), carrera(), otras.slice(1))).toBe(null)
  })
  it('las pasadas se conservan como historia y no se validan', () => {
    const r = carrera({ otrasCarreras: [c('2026-11-01', 50, 'vieja'), c('2026-12-15', 10, 'hoy'), c('2027-03-07', 10, 'ok')] })
    expect(validateStep('otrasCarreras', r, TODAY)).toBe(null)
    expect(normalizeRespuestas(r).otrasCarreras.map(x => x.id)).toEqual(['vieja', 'hoy', 'ok'])
    expect(validateStep('otrasCarreras', carrera({ otrasCarreras: [c('2027-04-30', 10)] }), TODAY)).toBe('Tiene que ser al menos 3 semanas antes de tu carrera principal.')
  })
  it('normalización: números, nombre sin espacios, orden por fecha; sin carrera principal queda vacía', () => {
    const r = carrera({ otrasCarreras: [{ id: 'b', fecha: '2027-03-07', distanciaKm: '15,5', nombre: '  Carrera del barrio ' }, c('2027-01-10', 10, 'a')] })
    expect(normalizeRespuestas(r).otrasCarreras).toEqual([
      { id: 'a', fecha: '2027-01-10', distanciaKm: 10, nombre: null },
      { id: 'b', fecha: '2027-03-07', distanciaKm: 15.5, nombre: 'Carrera del barrio' },
    ])
    expect(normalizeRespuestas({ ...r, objetivoPrincipal: 'masa' }).otrasCarreras).toEqual([])
    expect(emptyRespuestas().otrasCarreras).toEqual([])
  })
  it('resumen para la revisión y nombre de la distancia', () => {
    expect(stepSummary('otrasCarreras', carrera())).toBe('Ninguna')
    expect(stepSummary('otrasCarreras', carrera({ otrasCarreras: [c('2027-03-07', 21.1, 'a', 'Media de BA'), c('2027-01-10', 7.5)] }))).toBe('7,5K · 10/01/2027 · Media de BA · 21K · 07/03/2027')
    expect(kmCarreraLabel(10)).toBe('10K')
    expect(kmCarreraLabel(42.2)).toBe('42K')
  })
})

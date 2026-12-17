import { describe, it, expect } from 'vitest'
import {
  OBJETIVOS, emptyRespuestas, planSteps, validateStep, validateRespuestas, normalizeRespuestas, planDoc,
  profileSyncFor, OBJETIVO_PERFIL, initialRespuestas, readPlanDraft, writePlanDraft, clearPlanDraft, PLAN_DRAFT_KEY,
  hasSavedAnswers, stepSummary, objetivoLabel,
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
const storage = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }
}

describe('opciones', () => {
  it('8 objetivos con clave y etiqueta (sin "Correr una carrera")', () => {
    expect(OBJETIVOS.map(o => o.key)).toEqual(['reducir_grasa', 'masa', 'fuerza', 'resistencia', 'hiit', 'salud', 'movilidad', 'volver'])
  })
})

describe('objetivo "carrera" guardado (rama eliminada): se lee como "Ganar fuerza"', () => {
  const vieja = {
    ...base({ objetivoPrincipal: 'carrera', objetivosSecundarios: ['carrera', 'masa'], horizonteSemanas: null, fechaObjetivo: '2027-04-12' }),
    carrera: { distancia: '21K', meta: 'terminar', kmSemanaActual: 20, largaActualKm: 12, yaCorrio21k: false, diaLarga: 'dom' },
    aceptaRiesgo: true, otrasCarreras: [{ id: 'a', fecha: '2027-03-07', distanciaKm: 10, nombre: null }],
  }
  it('etiqueta, precarga, normalización y perfil', () => {
    expect(objetivoLabel('carrera')).toBe('Ganar fuerza')
    const r = initialRespuestas(vieja)
    expect(r.objetivoPrincipal).toBe('fuerza')
    expect(r.objetivosSecundarios).toEqual(['masa'])
    expect(r).not.toHaveProperty('carrera')
    expect(r).not.toHaveProperty('aceptaRiesgo')
    expect(r).not.toHaveProperty('otrasCarreras')
    expect(validateRespuestas(r, TODAY)).toEqual({})
    expect(planSteps(r)).not.toContain('carreraObjetivo')
    const n = normalizeRespuestas(vieja)
    expect(n.objetivoPrincipal).toBe('fuerza')
    expect(n.objetivosSecundarios).toEqual(['masa'])
    expect(Object.keys(n).sort()).toEqual(Object.keys(emptyRespuestas()).sort())
    expect(profileSyncFor(vieja).objetivo).toBe('Ganar fuerza')
    expect(stepSummary('objetivoPrincipal', vieja)).toBe('Ganar fuerza')
    expect(hasSavedAnswers({ respuestas: vieja })).toBe(true)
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
  it('sin reducir_grasa: solo las generales', () => {
    expect(planSteps(base())).toEqual(['objetivoPrincipal', 'objetivosSecundarios', 'plazo', 'diasDisponibles', 'minutosPorSesion', 'tipoRutina', 'nivel', 'equipamiento', 'lesiones', 'actividadesFijas'])
  })
  it('reducir_grasa como principal o secundario agrega cardio preferido', () => {
    expect(planSteps(base({ objetivoPrincipal: 'reducir_grasa' })).at(-1)).toBe('cardioPreferido')
    expect(planSteps(base({ objetivosSecundarios: ['reducir_grasa'] })).at(-1)).toBe('cardioPreferido')
  })
  it('normalizar borra lo que ya no corresponde (todas las claves presentes)', () => {
    const r = normalizeRespuestas(base({ cardioPreferido: ['bici'], objetivosSecundarios: ['fuerza', 'masa'] }))
    expect(r.cardioPreferido).toBeNull()
    expect(r.objetivosSecundarios).toEqual(['masa'])
    expect(Object.keys(r).sort()).toEqual(Object.keys(emptyRespuestas()).sort())
  })
  it('planDoc: versión 1 y respuestas, sin campos del plan generado', () => {
    expect(planDoc(base())).toMatchObject({ version: 1, respuestas: { objetivoPrincipal: 'fuerza' } })
    expect(Object.keys(planDoc(base())).sort()).toEqual(['respuestas', 'version'])
    expect(hasSavedAnswers(planDoc(base()))).toBe(true)
    expect(hasSavedAnswers(null)).toBe(false)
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
      fuerza: 'Ganar fuerza', masa:'Ganar masa muscular', reducir_grasa: 'Tonificar',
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

describe('resumen de la revisión', () => {
  it('textos cortos por paso', () => {
    const r = base({
      objetivoPrincipal: 'masa', objetivosSecundarios: ['fuerza'], fechaObjetivo: '2027-04-12', horizonteSemanas: null,
      diasDisponibles: ['vie', 'lun', 'mie'], actividadesFijas: [{ dia: 'mie', tipo: 'clase', nombre: 'HIIT', minutos: '45' }],
      cardioPreferido: ['bici', 'hiit'],
    })
    expect(stepSummary('objetivoPrincipal', r)).toBe('Ganar masa muscular')
    expect(stepSummary('objetivosSecundarios', r)).toBe('Ganar fuerza')
    expect(stepSummary('plazo', r)).toBe('12/04/2027')
    expect(stepSummary('plazo', base())).toBe('Sin fecha · 12 semanas')
    expect(stepSummary('diasDisponibles', r)).toBe('Lun · Mié · Vie')
    expect(stepSummary('actividadesFijas', r)).toBe('Mié: HIIT (45 min)')
    expect(stepSummary('cardioPreferido', r)).toBe('Bici · HIIT')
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

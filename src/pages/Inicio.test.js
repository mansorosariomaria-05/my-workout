// Inicio: orden de los bloques y "Último entrenamiento" desplegable. Entorno Node: render a HTML con los hooks mockeados.
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const memoria = new Map()
globalThis.localStorage = {
  getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
  setItem: (k, v) => memoria.set(k, String(v)),
  removeItem: (k) => memoria.delete(k),
}

const estado = vi.hoisted(() => ({ workouts: [], exclusiones: { estado: 'lista', neverIds: [], evitarEspalda: false } }))
vi.mock('react-router-dom', () => ({ useNavigate: () => () => {} }))
vi.mock('../context/AuthContext', () => ({
  useAuthContext: () => ({ user: { uid: 'u1' }, settings: {}, profile: { name: 'Ro', genero: 'femenino' }, updateProfile: () => {} }),
}))
vi.mock('../hooks/usePlanGuardado', () => ({ usePlanGuardado: () => null }))
vi.mock('../hooks/useWorkouts', () => ({
  useWorkouts: () => ({ workouts: estado.workouts, loading: false, reload: () => {} }),
}))
vi.mock('../context/WorkoutDraftContext', () => ({
  useWorkoutDraft: () => ({ resolveDraft: () => Promise.resolve(null), clearDraft: () => {} }),
}))
vi.mock('../hooks/useExclusiones', () => ({ useExclusiones: () => ({ ...estado.exclusiones, reintentar: () => {} }) }))

const { default: Inicio, InicioBloques, UltimoEntrenamiento } = await import('./Inicio.jsx')
const { getTodayLocal } = await import('../utils/dates.js')

const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const bloques = (html) => [...html.matchAll(/data-bloque="([a-z]+)"/g)].map(m => m[1])

describe('orden del Inicio', () => {
  const ORDEN = ['saludo', 'anillo', 'frase', 'semana', 'sugerencia', 'ultimo']

  it('saludo, anillo y racha, frase del día, días de la semana, sugerencia y último entrenamiento', () => {
    estado.workouts = [{ id: 'w1', type: 'cardio', activity: 'Running', date: getTodayLocal(), distancia: 5 }]
    const html = renderToStaticMarkup(h(Inicio))
    expect(bloques(html)).toEqual(ORDEN)
    const t = texto(html)
    expect(t.indexOf('Esta semana')).toBeLessThan(t.indexOf('Racha semanal'))
    expect(t).toContain('¡Ya entrenaste!')
    expect(t).not.toContain('Plan semanal')
  })
  it('sin entrenar hoy: la tarjeta de la sugerencia; si la lista de excluidos no cargó, avisa', () => {
    estado.workouts = []
    estado.exclusiones = { estado: 'lista', neverIds: [], evitarEspalda: false }
    let t = texto(renderToStaticMarkup(h(Inicio)))
    expect(t).toContain('Hoy te sugerimos:')
    expect(t).not.toContain('No pudimos cargar')
    estado.exclusiones = { estado: 'error', neverIds: [], evitarEspalda: false }
    t = texto(renderToStaticMarkup(h(Inicio)))
    expect(t).toContain('Hoy te sugerimos:')
    expect(t).toContain('No pudimos cargar los ejercicios que no hacés')
  })
  it('el aviso "¿Continuás donde lo dejaste?" va justo debajo del saludo', () => {
    const base = { saludo: 'S', anillo: 'A', frase: 'F', semana: 'P', sugerencia: 'H', ultimo: 'U' }
    expect(bloques(renderToStaticMarkup(h(InicioBloques, { ...base, aviso: 'X' })))).toEqual(['saludo', 'aviso', ...ORDEN.slice(1)])
    expect(bloques(renderToStaticMarkup(h(InicioBloques, base)))).toEqual(ORDEN)
  })
})

describe('último entrenamiento desplegable', () => {
  const ayer = '2026-12-16'
  const ultimo = (workouts, abiertoInicial = false) => renderToStaticMarkup(h(UltimoEntrenamiento, { workouts, abiertoInicial }))
  const fuerza = {
    id: 'f', type: 'fuerza', date: ayer,
    exercises: [
      { exerciseId: 'cua_01', name: 'Sentadilla Libre', muscle: 'Cuádriceps', sets: [{ reps: 8, weight: 40 }, { reps: 8, weight: 40 }] },
      { exerciseId: 'esp_01', name: 'Remo', muscle: 'Espalda', sets: [{ reps: 10, weight: 30 }] },
    ],
  }
  const running = { id: 'r', type: 'cardio', activity: 'Running', date: ayer, distancia: 7, rpe: 6 }
  const clase = { id: 'c', type: 'clase', clase: 'Strong', duracion: 45, rpe: 7, date: ayer }

  it('cerrada muestra lo de siempre; al tocarla se despliega y la flecha gira', () => {
    const cerrada = ultimo([fuerza])
    expect(cerrada).toContain('data-ultimo="cerrado"')
    expect(cerrada).not.toContain('data-ultimo-detalle')
    expect(cerrada).toContain('aria-expanded="false"')
    const abierta = ultimo([fuerza], true)
    expect(abierta).toContain('data-ultimo-detalle')
    expect(abierta).toContain('rotate-180')
  })
  it('fuerza: ejercicios en orden con series y músculos', () => {
    const t = texto(ultimo([fuerza], true).split('data-ultimo-detalle')[1])
    expect(t.indexOf('Sentadilla Libre')).toBeLessThan(t.indexOf('Remo'))
    expect(t).toMatch(/8\s*×\s*40/)
    expect(t).toContain('Músculos: Cuádriceps · Espalda')
  })
  it('running: km y esfuerzo', () => {
    const t = texto(ultimo([running], true).split('data-ultimo-detalle')[1])
    expect(t).toMatch(/7\s?km/)
    expect(t).toContain('Esfuerzo 6/10')
  })
  it('clase: tipo, duración y esfuerzo', () => {
    const t = texto(ultimo([clase], true).split('data-ultimo-detalle')[1])
    expect(t).toContain('Strong')
    expect(t).toContain('45 min')
    expect(t).toContain('Esfuerzo 7/10')
  })
  it('dos el mismo día (dos columnas): se despliegan los dos', () => {
    const html = ultimo([fuerza, running], true)
    expect(html).toContain('grid-cols-2')
    const t = texto(html.split('data-ultimo-detalle')[1])
    expect(t).toContain('Sentadilla Libre')
    expect(t).toMatch(/7\s?km/)
  })
})

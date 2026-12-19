// Render de "Mi semana" (la lista de días, sin hooks).
import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('../services/db', () => ({ getPlan: vi.fn(), getNeverList: vi.fn(), savePlanAnswers: vi.fn(), savePlanSemanas: vi.fn() }))
vi.mock('../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' } }) }))

const { SemanaLista, textoTipo, AvisoSemana, ActualizarRutinas } = await import('./MiSemana.jsx')
const { armarSemanaPlan, diasDeLaSemana, idsDeSesion, etiquetaFoco, hayPendientes, rehacerDesdeHoy } = await import('../utils/weekPlan/semanasPlan.js')
const { TERMINOS_PROHIBIDOS } = await import('../utils/correr/textos.js')
const { exercises } = await import('../data/exercises.js')

const LUNES = '2026-12-14'
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'clase', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: { jue: 'Strong' }, caminata: { mie: true }, minutos: 60, evitar: { espalda: false },
}
const semana = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
const workouts = [{ type: 'fuerza', date: LUNES }]
const lista = (props = {}) => renderToStaticMarkup(h(SemanaLista, {
  dias: diasDeLaSemana(semana, LUNES, workouts), hoy: '2026-12-16', abierto: null, onAbrir: () => {},
  cambiando: null, onCambiando: () => {}, onEmpezar: () => {}, onCambiar: () => {}, ...props,
}))

describe('Mi semana', () => {
  it('los 7 días con su tipo, hecho y hoy resaltado', () => {
    const html = lista()
    for (const d of ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']) expect(html).toContain(d)
    for (const t of ['Gimnasio', 'Running', 'Running largo', 'Clase · Strong', 'Extra']) expect(html).toContain(t)
    expect((html.match(/aria-label="Hecho"/g) ?? []).length).toBe(1)
    expect(html).toMatch(/data-dia="mie" data-hoy="si"/)
    expect(html).toContain('Miércoles · Hoy')
  })

  it('días de gimnasio: nombre de la rutina, foco de las piernas y caminata; sin "Piernas fuertes/suaves"', () => {
    const html = lista()
    expect(html).toContain(semana.rutinas.lun.nombre)
    for (const d of ['lun', 'mie', 'vie']) expect(html).toContain(etiquetaFoco(semana.rutinas[d]))
    expect(html).not.toContain('Piernas fuertes')
    expect(html).not.toContain('Piernas suaves')
    expect(html).toContain('+ Caminata')
    expect(html).not.toContain('Empezar')
  })

  it('al tocar un día de gimnasio: ejercicios, Empezar, Versión corta y Cambiar este día', () => {
    const html = lista({ abierto: 'lun' })
    for (const id of semana.rutinas.lun.ids) expect(html).toContain(exercises.find(e => e.id === id).name.replace('&', '&amp;'))
    expect(html).toContain('Empezar')
    expect(html).toContain('Versión corta')
    expect(html).toContain('Cambiar este día')
  })

  it('Cambiar este día: los 6 tipos, el actual marcado', () => {
    const html = lista({ abierto: 'jue', cambiando: 'jue' })
    for (const t of ['Gimnasio', 'Running', 'Running largo', 'Clase', 'Extra', 'Descanso']) expect(html).toContain(`>${t}</button>`)
    expect(html).not.toContain('Empezar')
  })

  it('un día cambiado dice "solo esta semana"', () => {
    const editada = { ...semana, ediciones: { dom: 'descanso' } }
    const html = renderToStaticMarkup(h(SemanaLista, {
      dias: diasDeLaSemana(editada, LUNES, []), hoy: LUNES, abierto: null, onAbrir: () => {}, cambiando: null,
      onCambiando: () => {}, onEmpezar: () => {}, onCambiar: () => {},
    }))
    expect(html).toContain('Descanso (solo esta semana)')
  })

  it('sin términos técnicos', () => {
    const html = lista({ abierto: 'lun', cambiando: 'lun' }).replace(/<[^>]+>/g, ' ').toLowerCase()
    for (const t of TERMINOS_PROHIBIDOS) expect(html).not.toMatch(new RegExp(`\\b${t}\\b`))
    expect(textoTipo({ tipo: 'clase', claseTipo: null })).toBe('Clase')
  })
})

describe('Mi semana: listos para subir', () => {
  it('al lado del ejercicio: "Podés subir a X kg" (solo los listos, y no en un día hecho)', () => {
    const id = idsDeSesion(semana.rutinas.mie)[0]
    const html = lista({ abierto: 'mie', subir: { [id]: 25 } }).replace(/&nbsp;|\u00a0/g, ' ')
    expect(html).toContain('Podés subir a 25 kg')
    expect((html.match(/Podés subir/g) ?? []).length).toBe(1)
    const lun = idsDeSesion(semana.rutinas.lun)[0]
    expect(lista({ abierto: 'lun', subir: { [lun]: 25 } })).not.toContain('Podés subir') // el lunes ya está hecho
  })
})
describe('Mi semana: aviso de la semana', () => {
  it('una línea simple si hay aviso; nada si no', () => {
    const html = renderToStaticMarkup(h(AvisoSemana, { aviso: 'Esta semana: 3 sesiones para que tus piernas descansen' }))
    expect(html).toContain('Esta semana: 3 sesiones para que tus piernas descansen')
    expect(renderToStaticMarkup(h(AvisoSemana, { aviso: null }))).toBe('')
  })
})

it('distingue descanso sugerido y falta de solución sin ofrecer una rutina vacía', () => {
  for (const [marca, texto] of [['descansoSugerido', 'Descanso sugerido'], ['noDisponible', 'Planificación no disponible']]) {
    const prueba = { ...semana, rutinas: {}, dias: semana.dias.map(d => d.dia === 'lun' ? { ...d, [marca]: true } : d) }
    const vista = lista({ dias: diasDeLaSemana(prueba, LUNES, []), abierto: 'lun' })
    expect(vista).toContain(texto)
    expect(vista).not.toContain('Empezar')
    expect(vista).not.toContain('Armando')
  }
})

it('Mi semana indica la adaptación y oculta el inicio de una rutina en revisión', () => {
  const dias = diasDeLaSemana(semana, LUNES, [])
  dias[0].rutina = { ...dias[0].rutina, minutosSolicitados: 90, minutosGenerados: 30 }
  expect(lista({ dias })).toContain('90 a 30 min')
  dias[0] = { ...dias[0], rutina: null, revisar: true }
  const html = lista({ dias, abierto: 'lun' })
  expect(html).toContain('Revisar rutina')
  expect(html).not.toContain('Empezar')
})

describe('Actualizar rutinas pendientes', () => {
  const dias = (w) => diasDeLaSemana(semana, LUNES, w)
  it('disponible si queda gimnasio sin entrenar desde hoy; hoy cuenta mientras no haya fuerza registrada', () => {
    const [mie, vie] = ['2026-12-16', '2026-12-18']
    expect(hayPendientes(dias([]), mie, [])).toBe(true)
    expect(hayPendientes(dias([]), vie, [])).toBe(true)
    expect(hayPendientes(dias([]), vie, [{ type: 'cardio', date: vie }])).toBe(true)
    const conFuerza = [{ type: 'fuerza', date: vie }]
    expect(hayPendientes(dias(conFuerza), vie, conFuerza)).toBe(false)
    expect(hayPendientes(dias([]), '2026-12-19', [])).toBe(false)
  })
  it('el botón se ve sin incompatibilidades; no se ve si no hay nada pendiente', () => {
    const ver = (props) => renderToStaticMarkup(h(ActualizarRutinas, { onActualizar: () => {}, ...props }))
    expect(ver({ disponible: true })).toContain('Actualizar rutinas pendientes')
    expect(ver({ disponible: true })).not.toContain('incompatibles')
    expect(ver({ incompatible: true })).toContain('incompatibles')
    expect(ver({ disponible: true, listo: true })).toContain('al día')
    expect(ver({})).toBe('')
  })
  it('hoy con una caminata registrada se rehace; los días entrenados no se tocan', () => {
    const viejo = { ...semana, rutinas: { ...semana.rutinas, mie: { ...semana.rutinas.mie, nombre: 'Vieja' }, lun: { ...semana.rutinas.lun, nombre: 'Hecha' } } }
    const w = [{ type: 'fuerza', date: LUNES, exercises: [] }, { type: 'cardio', date: '2026-12-16' }]
    const r = rehacerDesdeHoy({ guardada: viejo, conservarEdiciones: true, respuestas: RESPUESTAS, lunes: LUNES, hoy: '2026-12-16', workouts: w }).semana
    expect(r.rutinas.mie.nombre).not.toBe('Vieja')
    expect(r.rutinas.lun.nombre).toBe('Hecha')
  })
})

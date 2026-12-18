// Plan semanal del Inicio: tira con ✏️ y flecha, días pasados apagados, menú, "Solo esta semana", semana desplegada y
// tarjeta del día (una sola cosa abierta a la vez).
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlanSemanal, { Planificado, EditarSemana, DiaTarjeta, SemanaDesplegada, alternar } from './PlanSemanal.jsx'
import { tiraSemana } from '../../utils/weekPlan/inicioPlan.js'
import { armarSemanaPlan, idsDeSesion, etiquetaFoco } from '../../utils/weekPlan/semanasPlan.js'
import { addDays } from '../../utils/weeks.js'

const LUNES = '2026-12-14'
const fecha = (i) => addDays(LUNES, i)
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'clase', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: { jue: 'Strong' }, caminata: { mie: true }, minutos: 75, evitar: { espalda: false },
}
const semana = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
const PLAN = { respuestas: RESPUESTAS, semanas: { [LUNES]: semana } }
const fuerza = (date) => ({ type: 'fuerza', date, exercises: [] })
const running = (date, extra = {}) => ({ type: 'cardio', activity: 'Running', date, ...extra })
const clase = (date) => ({ type: 'clase', clase: 'Strong', date })
const texto = (html) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"')

const tira = (i, workouts = [], plan = PLAN) => tiraSemana({ plan, lunes: LUNES, hoy: fecha(i), workouts })
const planSemanal = (i, workouts = [], extra = {}) => renderToStaticMarkup(h(PlanSemanal, {
  dias: tira(i, workouts), workouts, conPlan: true, onSoloEstaSemana: () => {}, onTodasLasSemanas: () => {}, ...extra,
}))
const entre = (html, a, b) => html.slice(html.indexOf(a), b ? html.indexOf(b) : undefined)

describe('Plan semanal (render)', () => {
  it('título "Plan semanal" con ✏️, 7 letras con ícono, ✓, hoy resaltado y la flecha ⌄ debajo de la D', () => {
    const html = planSemanal(1, [fuerza(fecha(0))])
    const t = texto(html)
    expect(t.startsWith('Plan semanal✏️')).toBe(true)
    expect(t.match(/[LMXJVSD](?=\p{Extended_Pictographic})/gu).join('')).toBe('LMXJVSD')
    expect(html).toContain('🛣️')
    expect(html.match(/✓/g)).toHaveLength(1)
    expect(html.match(/ring-app-purple/g)).toHaveLength(1)
    expect(html).toMatch(/col-start-7[^>]*><span[^>]*>⌄/)
    expect(html).toContain('aria-label="Ver la semana completa"')
    expect(html).not.toContain('role="menu"')
  })
  it('días pasados apagados (gris y poca opacidad); el ✓ sigue si se entrenó', () => {
    const html = planSemanal(3, [fuerza(fecha(0))])
    expect(html.match(/data-pasado="si"/g)).toHaveLength(3)
    expect(html.match(/grayscale opacity-40/g)).toHaveLength(3)
    expect(entre(html, 'aria-label="L hecho"', 'aria-label="M"')).toContain('✓')
  })
  it('✏️ abre el menú con "Solo esta semana" y "Todas las semanas"', () => {
    const html = planSemanal(1, [], { menuInicial: true })
    expect(html).toContain('role="menu"')
    expect(texto(entre(html, 'role="menu"'))).toMatch(/Solo esta semana.*Todas las semanas/)
  })
  it('"Solo esta semana": los 6 tipos y no deja cambiar días pasados ni días con entrenamiento', () => {
    const html = renderToStaticMarkup(h(EditarSemana, { dias: tira(2, [running(fecha(2))]), onCambiar: () => {} }))
    expect(html.match(/data-editable="no"/g)).toHaveLength(3) // lunes y martes pasaron; el miércoles ya tiene entrenamiento
    expect(html.match(/data-editable="si"/g)).toHaveLength(4)
    for (const s of ['Gimnasio', 'Running', 'Running largo', 'Clase · Strong', 'Extra', 'Descanso']) expect(texto(html)).toContain(s)
    const lun = entre(html, 'data-editar-dia="lun"', 'data-editar-dia="mar"')
    expect(lun.match(/disabled/g)).toHaveLength(6)
    expect(texto(lun)).toContain('ya pasó')
    expect(texto(entre(html, 'data-editar-dia="mie"', 'data-editar-dia="jue"'))).toContain('ya entrenaste')
    expect(entre(html, 'data-editar-dia="jue"', 'data-editar-dia="vie"')).not.toContain('disabled')
  })
  it('semana desplegada: una fila por día con tipo, rutina, caminata, ✓ y pasados apagados; la flecha gira', () => {
    const html = planSemanal(3, [fuerza(fecha(0))], { abiertoInicial: 'semana' })
    const sem = entre(html, 'data-semana-desplegada')
    expect(sem.match(/<li/g)).toHaveLength(7)
    expect(texto(sem)).toContain(`Gimnasio · ${semana.rutinas.lun.nombre}`)
    expect(texto(sem)).toContain('+ Caminata')
    expect(texto(sem)).toContain('Clase · Strong')
    expect(sem.match(/data-pasado="si"/g)).toHaveLength(3)
    expect(sem.match(/✓/g)).toHaveLength(1)
    expect(html).toContain('rotate-180')
    expect(html).toContain('aria-label="Cerrar la semana"')
  })
  it('una sola cosa abierta entre la tarjeta del día y la semana desplegada', () => {
    expect(alternar(null, 'semana')).toBe('semana')
    expect(alternar('semana', fecha(1))).toBe(fecha(1)) // abrir un día cierra la semana
    expect(alternar(fecha(1), fecha(2))).toBe(fecha(2)) // otro día la cambia
    expect(alternar(fecha(2), fecha(2))).toBeNull() // el mismo día la cierra
    expect(alternar(fecha(2), 'semana')).toBe('semana')
    const html = planSemanal(1, [], { abiertoInicial: fecha(4) })
    expect(html.match(/data-tarjeta-dia=/g)).toHaveLength(1)
    expect(html).toContain('data-tarjeta-dia="vie"')
    expect(html).not.toContain('data-semana-desplegada')
  })
  it('sin plan: ni título, ni ✏️, ni flecha; solo los días entrenados', () => {
    const w = [running(fecha(1)), clase(fecha(2))]
    const html = renderToStaticMarkup(h(PlanSemanal, { dias: tira(3, w, null), workouts: w, conPlan: false }))
    expect(html).not.toContain('Plan semanal')
    expect(html).not.toContain('✏️')
    expect(html).not.toContain('⌄')
    expect(html).not.toContain('🏋️')
    expect(html.match(/✓/g)).toHaveLength(2)
  })
})

describe('tarjeta del día', () => {
  const dia = (i, hoyI, workouts = []) => renderToStaticMarkup(h(DiaTarjeta, { d: tira(hoyI, workouts)[i], workouts }))
  it('día futuro de gimnasio: rutina, foco de las piernas, caminata y ejercicios en pares con sus series; sin botones', () => {
    const html = dia(2, 0)
    const t = texto(html)
    expect(t).toContain(semana.rutinas.mie.nombre)
    expect(t).toContain(etiquetaFoco(semana.rutinas.mie))
    expect(t).not.toMatch(/Piernas (fuertes|suaves)/)
    expect(t).toContain('+ Caminata')
    expect(t).toContain('Par 1')
    expect(t.match(/· \d series/g)).toHaveLength(idsDeSesion(semana.rutinas.mie).length)
    for (const id of semana.rutinas.mie.ids) expect(t).toContain(`· ${semana.rutinas.mie.series[id]} series`)
    expect(html).not.toContain('<button')
  })
  it('hoy sin entrenamiento: lo planificado; running, clase y extra con su línea', () => {
    expect(texto(dia(1, 1))).toContain('Salida a correr a tu ritmo')
    expect(texto(dia(3, 1))).toContain('Clase · Strong')
    expect(texto(dia(6, 1))).toContain('Opcional')
  })
  it('día pasado con entrenamiento: lo que se hizo (km, ritmo)', () => {
    const w = [running(fecha(1), { distancia: 5 })]
    const t = texto(dia(1, 3, w))
    expect(t).toContain('Running')
    expect(t).toMatch(/5\s?km/)
    expect(t).not.toContain('No registraste')
  })
  it('día pasado sin entrenamiento: "No registraste entrenamiento" y lo planificado apagado', () => {
    const html = dia(0, 3)
    expect(texto(html)).toContain('No registraste entrenamiento')
    expect(html).toContain('opacity-50')
    expect(texto(html)).toContain(semana.rutinas.lun.nombre)
  })
  it('hoy con entrenamiento de fuerza: ejercicios y músculos', () => {
    const w = [{ type: 'fuerza', date: fecha(0), exercises: [{ exerciseId: 'cua_01', name: 'Sentadilla', muscle: 'Cuádriceps', sets: [{ reps: 8, weight: 40 }] }] }]
    const t = texto(dia(0, 0, w))
    expect(t).toContain('Sentadilla')
    expect(t).toContain('Músculos: Cuádriceps')
  })
})

describe('primera semana parcial (plan que empieza el jueves)', () => {
  const INICIO = fecha(3)
  const PARCIAL = { respuestas: RESPUESTAS, inicio: INICIO, semanas: { [LUNES]: armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES, hoy: INICIO, inicio: INICIO }).semana } }
  const W = [running(fecha(1), { distancia: 5 })]
  const dias = tira(4, W, PARCIAL)

  it('tira: lun-mié solo con la letra (sin ícono ni apagado) y ✓ si se entrenó', () => {
    const html = renderToStaticMarkup(h(PlanSemanal, { dias, workouts: W, conPlan: true }))
    const botones = html.match(/<button[^>]*aria-label="[LMXJVSD][^"]*"[^>]*>.*?<\/button>/g)
    for (const b of botones.slice(0, 3)) {
      expect(b).not.toContain('grayscale')
      expect(texto(b).replace('✓', '')).not.toMatch(/\p{Extended_Pictographic}/u)
      expect(texto(b).replace(/[·✓]/g, '').trim()).toMatch(/^[LMX]$/)
    }
    expect(texto(botones[1])).toContain('✓')
    expect(botones[3]).toContain('🧘')
  })

  it('tarjeta del día y semana desplegada: "Antes de empezar tu plan" y lo que se hizo', () => {
    const lun = texto(renderToStaticMarkup(h(DiaTarjeta, { d: dias[0], workouts: W })))
    expect(lun).toContain('Antes de empezar tu plan')
    expect(lun).not.toContain('No registraste')
    const mar = texto(renderToStaticMarkup(h(DiaTarjeta, { d: dias[1], workouts: W })))
    expect(mar).toContain('Antes de empezar tu plan')
    expect(mar).toContain('Running')
    const sem = texto(renderToStaticMarkup(h(SemanaDesplegada, { dias })))
    expect(sem.match(/Antes de empezar tu plan/g)).toHaveLength(3)
  })

  it('"Solo esta semana": los días antes del inicio no se pueden cambiar', () => {
    const html = renderToStaticMarkup(h(EditarSemana, { dias, onCambiar: () => {} }))
    expect(html.match(/data-editable="no"/g).length).toBeGreaterThanOrEqual(3)
    expect(texto(html).match(/antes de empezar tu plan/g)).toHaveLength(3)
  })
})

it('explica el descanso y la falta de solución sin esperar una rutina', () => {
  const ver = p => renderToStaticMarkup(h(Planificado, { p }))
  expect(ver({ tipo: 'descanso', descansoSugerido: true })).toContain('Descanso sugerido')
  expect(ver({ tipo: 'gimnasio', noDisponible: true })).toContain('restricciones')
  expect(ver({ tipo: 'gimnasio', noDisponible: true })).not.toContain('Armando')
})

it('el detalle del Inicio distingue revisión y adaptación', () => {
  expect(renderToStaticMarkup(h(Planificado, { p: { revisar: true } }))).toContain('revisión')
  const rutina = { ids: [], minutosSolicitados: 90, minutosGenerados: 30 }
  expect(renderToStaticMarkup(h(Planificado, { p: { tipo: 'gimnasio', rutina } }))).toContain('90 a 30 min')
})

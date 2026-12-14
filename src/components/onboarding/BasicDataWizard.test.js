// Pruebas del asistente de datos básicos renderizado a HTML (sin navegador): primer paso del onboarding y de la
// pantalla de datos faltantes.
import { describe, it, expect } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import BasicDataWizard from './BasicDataWizard.jsx'

const render = (props) => renderToStaticMarkup(h(BasicDataWizard, { onFinish: () => {}, finishLabel: 'Empezar 💪', ...props }))
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('BasicDataWizard', () => {
  it('onboarding: 5 pasos, empieza por el nombre y no deja continuar vacío', () => {
    const html = render({ fields: ['name', 'genero', 'fechaNacimiento', 'pesoKg', 'alturaCm'] })
    expect(text(html)).toContain('1 / 5')
    expect(text(html)).toContain('¿Cómo te llamás?')
    expect(html).toContain('placeholder="Tu nombre"')
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Continuar<\/button>/)
    expect(text(html)).not.toContain('Filtramos ejercicios')
  })

  it('datos faltantes: solo los campos pedidos, con la intro; el paso Sexo tiene dos opciones', () => {
    const html = render({ fields: ['genero', 'pesoKg'], intro: 'Nos faltan algunos datos para completar tu perfil.' })
    const t = text(html)
    expect(t).toContain('Nos faltan algunos datos')
    expect(t).toContain('1 / 2')
    expect(t).toContain('Sexo')
    expect(t).toContain('Femenino')
    expect(t).toContain('Masculino')
    expect(t).not.toContain('Prefiero no decir')
  })

  it('último paso con valor válido: muestra el texto final habilitado', () => {
    const html = render({ fields: ['alturaCm'], initial: { alturaCm: '165' }, finishLabel: 'Guardar' })
    expect(html).toMatch(/<button(?![^>]*disabled="")[^>]*>Guardar<\/button>/)
    expect(text(html)).toContain('cm')
  })
})

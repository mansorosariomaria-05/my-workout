// Auditor de reglas del entrenador para una semana del plan. Función pura: no arma ni cambia nada, solo informa.
// Ver LOGICA_TECNICA.md, "Reglas del entrenador y auditor".
//
// auditarSemana({ dias, respuestas, prioridades }) → { duras: [], blandas: [] }, cada violación { codigo, dia, detalle }
// (dia: la fecha, o null si es de la semana). dias: [{ fecha, tipo, sesiones, soloArriba? }], tipo = gimnasio |
// running | running_largo | clase | extra | descanso; sesiones: la planificada (rutina { ids }) o las hechas
// (entrenamientos { exercises }), en cualquiera de las formas de normalizarSesion. Todo cuenta lo planificado y lo
// hecho (también sesiones libres); H3 y H8 miran solo las planificadas. prioridades: claves de ZONAS (si no viene,
// respuestas.prioridades).
import { addDays } from '../weeks.js'
import {
  ZONAS, MAYORES, MENORES, normalizarSesion, resumirSesion, gruposPrincipales, zonaEn, seriesZona, ejercicio, zonaLabel,
} from './musculos.js'

const ARRIBA_SIN_SEGUIDOS = ['Pecho', 'Hombros', 'Bíceps', 'Tríceps']
const PATRON_TEXTO = { cadera: 'cadera', rodilla: 'rodilla' }
export const VOLUMEN_PRIORIDAD = { min: 9, max: 12 }
export const GLUTEOS_MAX_CON_RUNNING = 14
export const MAYOR_MIN_SERIES = 3

const nombre = (id) => ejercicio(id)?.name ?? id
const v = (codigo, dia, detalle) => ({ codigo, dia, detalle })
const seguidos = (a, b) => addDays(a.fecha, 1) === b.fecha

export function auditarSemana({ dias = [], respuestas = null, prioridades = null, catalogo = null } = {}) {
  const zonas = (prioridades ?? respuestas?.prioridades ?? []).filter(z => ZONAS[z])
  const lista = [...dias].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0)).map(d => {
    const sesiones = (d.sesiones ?? []).map(normalizarSesion)
    return { ...d, sesiones, resumen: resumirSesion(sesiones, { catalogo }) }
  })
  const fuerza = lista.filter(d => d.resumen.fuerza)
  const pares = lista.slice(1).map((d, i) => [lista[i], d]).filter(([a, b]) => seguidos(a, b) && a.resumen.fuerza && b.resumen.fuerza)
  const conRunning = lista.some(d => d.tipo === 'running' || d.tipo === 'running_largo')
  const duras = []
  const blandas = []

  // H1: piernas por patrón (cadera pesado + cadera pesado, rodilla pesado + rodilla pesado en días seguidos).
  for (const [a, b] of pares) {
    for (const p of a.resumen.piernasPesado.filter(x => b.resumen.piernasPesado.includes(x))) {
      duras.push(v('H1', b.fecha, `Piernas pesadas de ${PATRON_TEXTO[p]} dos días seguidos (${a.fecha} y ${b.fecha})`))
    }
  }

  // H2: Pecho, Hombros, Bíceps y Tríceps no van como principales en días seguidos. Espalda sí, si alterna tipo
  // (horizontal ↔ vertical) y no repite ejercicio.
  for (const [a, b] of pares) {
    for (const m of ARRIBA_SIN_SEGUIDOS) {
      if (a.resumen.musculos[m] && b.resumen.musculos[m]) duras.push(v('H2', b.fecha, `${m} como principal dos días seguidos (${a.fecha} y ${b.fecha})`))
    }
    if (a.resumen.musculos.Espalda && b.resumen.musculos.Espalda) {
      const ta = a.resumen.tiposEspalda
      const tb = b.resumen.tiposEspalda
      const alterna = ta.length === 1 && tb.length === 1 && ta[0] !== tb[0]
      const repetido = a.resumen.idsEspalda.find(id => b.resumen.idsEspalda.includes(id))
      if (!alterna) duras.push(v('H2', b.fecha, `Espalda dos días seguidos sin alternar tracción horizontal y vertical (${a.fecha} y ${b.fecha})`))
      else if (repetido) duras.push(v('H2', b.fecha, `Espalda dos días seguidos con el mismo ejercicio: ${nombre(repetido)}`))
    }
  }

  // H3: cada sesión planificada con algo de abajo y algo de arriba (salvo soloArriba).
  for (const d of lista) {
    if (d.soloArriba) continue
    for (const s of d.sesiones.filter(x => x.planificada && x.ejercicios.length)) {
      const r = resumirSesion([s], { catalogo })
      if (!r.abajo) duras.push(v('H3', d.fecha, 'La sesión no tiene ningún ejercicio de piernas o glúteos'))
      if (!r.arriba) duras.push(v('H3', d.fecha, 'La sesión no tiene ningún ejercicio de la parte de arriba'))
    }
  }

  // H4: con 2+ días de gimnasio, cada mayor como principal al menos una vez.
  if (fuerza.length >= 2) {
    for (const m of MAYORES) {
      if (!fuerza.some(d => d.resumen.musculos[m])) duras.push(v('H4', null, `${m} no aparece como principal en la semana`))
    }
  }

  // H5: cada zona prioritaria en al menos 2 días no seguidos, si la semana tiene 2+ días de gimnasio no seguidos.
  const hayNoSeguidos = fuerza.some((a, i) => fuerza.slice(i + 1).some(b => !seguidos(a, b)))
  if (hayNoSeguidos) {
    for (const z of zonas) {
      const conZona = fuerza.filter(d => zonaEn(z, d.resumen))
      const ok = conZona.some((a, i) => conZona.slice(i + 1).some(b => !seguidos(a, b)))
      if (!ok) duras.push(v('H5', null, `${zonaLabel(z)} (prioridad) no está en 2 días no seguidos`))
    }
  }

  // H6: tracción ≥ empuje en la semana, y tracción en todos los días de gimnasio menos uno como máximo.
  const traccion = lista.reduce((acc, d) => acc + d.resumen.traccion, 0)
  const empuje = lista.reduce((acc, d) => acc + d.resumen.empuje, 0)
  if (traccion < empuje) duras.push(v('H6', null, `Menos series de tracción (${traccion}) que de empuje (${empuje})`))
  const sinTraccion = fuerza.filter(d => d.resumen.traccion === 0)
  if (sinTraccion.length > 1) duras.push(v('H6', null, `Días de gimnasio sin tracción: ${sinTraccion.map(d => d.fecha).join(', ')}`))

  // H7: nada con carga en la espalda baja en días seguidos; un día con bisagra no lleva remo con esa carga.
  for (const [a, b] of pares) {
    if (a.resumen.espaldaBaja && b.resumen.espaldaBaja) duras.push(v('H7', b.fecha, `Carga en la espalda baja dos días seguidos (${a.fecha} y ${b.fecha})`))
  }
  for (const d of fuerza) {
    if (d.resumen.bisagra && d.resumen.remoEspaldaBaja) duras.push(v('H7', d.fecha, 'Bisagra y remo con carga en la espalda baja el mismo día'))
  }

  // H8: ningún ejercicio repetido entre las sesiones planificadas de la semana.
  const vistos = new Map()
  for (const d of lista) {
    for (const s of d.sesiones.filter(x => x.planificada)) {
      for (const { id } of s.ejercicios) {
        if (vistos.has(id)) duras.push(v('H8', d.fecha, `${nombre(id)} repetido (también el ${vistos.get(id)})`))
        else vistos.set(id, d.fecha)
      }
    }
  }

  // S1: el día antes y el después de un running largo, sin piernas pesadas.
  for (const largo of lista.filter(d => d.tipo === 'running_largo')) {
    for (const d of lista.filter(x => x.fecha === addDays(largo.fecha, -1) || x.fecha === addDays(largo.fecha, 1))) {
      if (d.resumen.piernasPesado.length) blandas.push(v('S1', d.fecha, `Piernas pesadas pegadas al running largo del ${largo.fecha}`))
    }
  }

  // S2: con 3+ días de gimnasio, cada menor al menos una vez; gemelos 2 veces si la semana tiene running.
  if (fuerza.length >= 3) {
    const veces = (g) => fuerza.filter(d => gruposPrincipales(d.resumen).has(g)).length
    for (const g of MENORES) {
      const min = g === 'Gemelos' && conRunning ? 2 : 1
      if (veces(g) < min) blandas.push(v('S2', null, `${g}: ${veces(g)} ${veces(g) === 1 ? 'vez' : 'veces'} en la semana (mínimo ${min})`))
    }
  }

  // S3: volumen semanal (series de los músculos principales).
  for (const z of zonas) {
    const n = lista.reduce((acc, d) => acc + seriesZona(z, d.resumen), 0)
    if (n < VOLUMEN_PRIORIDAD.min || n > VOLUMEN_PRIORIDAD.max) {
      blandas.push(v('S3', null, `${zonaLabel(z)} (prioridad): ${n} series en la semana (entre ${VOLUMEN_PRIORIDAD.min} y ${VOLUMEN_PRIORIDAD.max})`))
    }
  }
  const seriesDe = (m) => lista.reduce((acc, d) => acc + (d.resumen.musculos[m] ?? 0), 0)
  if (conRunning && seriesDe('Glúteos') > GLUTEOS_MAX_CON_RUNNING) {
    blandas.push(v('S3', null, `Glúteos: ${seriesDe('Glúteos')} series con running en la semana (máximo ${GLUTEOS_MAX_CON_RUNNING})`))
  }
  if (fuerza.length) {
    for (const m of MAYORES) {
      if (seriesDe(m) < MAYOR_MIN_SERIES) blandas.push(v('S3', null, `${m}: ${seriesDe(m)} series en la semana (mínimo ${MAYOR_MIN_SERIES})`))
    }
  }

  // S4: con 3+ días de gimnasio, cada mayor en 2 días.
  if (fuerza.length >= 3) {
    for (const m of MAYORES) {
      const n = fuerza.filter(d => d.resumen.musculos[m]).length
      if (n < 2) blandas.push(v('S4', null, `${m} en ${n} ${n === 1 ? 'día' : 'días'} (mínimo 2)`))
    }
  }

  return { duras, blandas }
}

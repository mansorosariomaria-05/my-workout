// Auditor de reglas del entrenador para una semana del plan. Función pura: no arma ni cambia nada, solo informa.
// Ver LOGICA_TECNICA.md, "Reglas del entrenador y auditor".
//
// auditarSemana({ dias, respuestas, prioridades }) → { duras: [], blandas: [] }. Cada violación:
//   { codigo, gravedad: 'dura' | 'blanda', dias: [fechas], ejercicios: [ids responsables], detalle, sugerencia, dia }
//   dias: las fechas afectadas ([] si es algo que falta en toda la semana). dia: la fecha principal (la segunda de dos días
//   seguidos) o null si es de la semana; queda por compatibilidad.
// dias: [{ fecha, tipo, sesiones, soloArriba? }], tipo = gimnasio |
// running | running_largo | clase | extra | descanso; sesiones: la planificada (rutina { ids }) o las hechas
// (entrenamientos { exercises }), en cualquiera de las formas de normalizarSesion. Todo cuenta lo planificado y lo
// hecho (también sesiones libres); H3 y H8 miran solo las planificadas. prioridades: claves de ZONAS (si no viene,
// respuestas.prioridades). diaAnterior / diaSiguiente (opcionales, { fecha, sesiones }): el domingo de la semana
// anterior y el lunes de la siguiente; solo entran en las reglas de días seguidos (H1, H2, H7), no en las de la semana.
// diaAnterior.anterior (opcional): el sábado anterior, solo para la racha de espalda de H2.
// limitadas: prioridades que esta semana no pueden ir en 2 días sin romper la recuperación (construirSemana): su H5 se
// informa como blanda.
// También es blanda la parte de H6 que ya no se puede corregir: empuje de más en lo entrenado.
import { addDays } from '../weeks.js'
import {
  ZONAS, MAYORES, MENORES, normalizarSesion, resumirSesion, gruposPrincipales, zonaEn, seriesZona, exposicionZona, ejercicio, zonaLabel,
  esDirecto, patronPiernas, pesado, tipoArriba, cargaEspaldaBaja,
} from './musculos.js'

const ARRIBA_SIN_SEGUIDOS = ['Pecho', 'Hombros', 'Bíceps', 'Tríceps']
const PATRON_TEXTO = { cadera: 'cadera', rodilla: 'rodilla' }
// S3, en exposición semanal (directas + 0,5 por cada serie en que el grupo es secundario). Calibrado con
// scripts/simular-semanas.mjs: 9 y 12 series directas (la especificación pide unas 10) por la relación mediana entre
// exposición y directas de cada zona (glúteos 1,42; piernas 1,38; espalda 1; pecho 1,19; hombros 2; brazos 1,94; abdomen
// 1,44). El mínimo se redondea hacia abajo. Cambia por zona porque hombros, brazos y piernas reciben mucho trabajo secundario y
// espalda casi nada.
export const EXPOSICION_PRIORIDAD = {
  gluteos: { min: 12, max: 17 }, piernas: { min: 12, max: 17 }, espalda: { min: 9, max: 12 }, pecho: { min: 10, max: 14 },
  hombros: { min: 18, max: 24 }, brazos: { min: 17, max: 23 }, abdomen: { min: 12, max: 17 },
}
export const GLUTEOS_MAX_CON_RUNNING = 15 // equivale a 12–14 directas
export const MAYOR_MIN_EXPOSICION = 4.5 // equivale a 3 directas (un ejercicio) más algo de trabajo secundario
export const ESPALDA_MAX_SEGUIDOS = 2 // H2
// Gravedad de cada blanda, para elegir entre semanas con la misma cantidad (asignarFocos): primero la recuperación.
export const GRAVEDAD_BLANDA = { S1: 3, S5: 3, S6: 3, H5: 3, H6: 3, S3: 2, S4: 2, S2: 1 }
// S5: exposición de un grupo mayor en una sesión que ya es alta (dos ejercicios completos de 3 series).
export const EXPOSICION_ALTA = 6

const num = (n) => String(n).replace('.', ',')
const nombre = (id) => ejercicio(id)?.name ?? id
// { dia, dias, ejercicios, detalle, sugerencia } → violación. dias: por defecto, la fecha principal si la hay.
const violacion = (gravedad) => (codigo, { dia = null, dias = dia ? [dia] : [], ejercicios = [], detalle, sugerencia }) =>
  ({ codigo, gravedad, dias, ejercicios, detalle, sugerencia, dia })
const dura = violacion('dura')
const blanda = violacion('blanda')
// Ids de un día (o de varios) que cumplen la condición.
const idsCon = (dias, cumple, catalogo = null) => [...new Set([dias].flat().flatMap(d => d.resumen.ids.filter(id => cumple(ejercicio(id, catalogo)))))]
const seguidos = (a, b) => addDays(a.fecha, 1) === b.fecha

// Violaciones duras entre dos días seguidos con fuerza (H1, H2 y la primera parte de H7). a y b: { fecha, resumen }.
export function conflictosPar(a, b, catalogo = null) {
  const out = []
  const ids = (cumple) => idsCon([a, b], cumple, catalogo)
  const v = (codigo, detalle, ejercicios, sugerencia) => out.push(dura(codigo, { dia: b.fecha, dias: [a.fecha, b.fecha], ejercicios, detalle, sugerencia }))
  for (const p of a.resumen.piernasPesado.filter(x => b.resumen.piernasPesado.includes(x))) {
    v('H1', `Piernas pesadas de ${PATRON_TEXTO[p]} dos días seguidos (${a.fecha} y ${b.fecha})`,
      ids(e => pesado(e) && patronPiernas(e) === p), 'Separar las dos sesiones o dejar las piernas livianas en una de ellas.')
  }
  for (const m of ARRIBA_SIN_SEGUIDOS) {
    if (a.resumen.categorias[m] && b.resumen.categorias[m]) {
      v('H2', `${m} como principal dos días seguidos (${a.fecha} y ${b.fecha})`, ids(e => e.muscle === m), `Cambiar el ejercicio de ${m} de uno de los dos días por otro músculo.`)
    }
  }
  if (a.resumen.musculos.Espalda && b.resumen.musculos.Espalda) {
    const ta = a.resumen.tiposEspalda
    const tb = b.resumen.tiposEspalda
    const alterna = ta.length === 1 && tb.length === 1 && ta[0] !== tb[0]
    const repetido = a.resumen.idsEspalda.find(id => b.resumen.idsEspalda.includes(id))
    if (!alterna) {
      v('H2', `Espalda dos días seguidos sin alternar tracción horizontal y vertical (${a.fecha} y ${b.fecha})`,
        [...new Set([...a.resumen.idsEspalda, ...b.resumen.idsEspalda])], 'Dejar remos un día y jalones o dominadas el otro.')
    }
    else if (repetido) v('H2', `Espalda dos días seguidos con el mismo ejercicio: ${nombre(repetido)}`, [repetido], 'Usar otro ejercicio de espalda en uno de los dos días.')
  }
  if (a.resumen.espaldaBaja && b.resumen.espaldaBaja) {
    v('H7', `Carga en la espalda baja dos días seguidos (${a.fecha} y ${b.fecha})`, ids(cargaEspaldaBaja), 'Cambiar en uno de los días los ejercicios que cargan la espalda baja por versiones apoyadas.')
  }
  return out
}

// Un día ({ fecha, sesiones, ... }) con su resumen.
export const conResumen = (d, catalogo = null) => {
  const sesiones = (d.sesiones ?? []).map(normalizarSesion)
  return { ...d, sesiones, resumen: resumirSesion(sesiones, { catalogo }) }
}

export function auditarSemana({ dias = [], respuestas = null, prioridades = null, catalogo = null, diaAnterior = null, diaSiguiente = null, limitadas = [] } = {}) {
  const zonas = (prioridades ?? respuestas?.prioridades ?? []).filter(z => ZONAS[z])
  const lista = [...dias].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0)).map(d => conResumen(d, catalogo))
  const fuerza = lista.filter(d => d.resumen.fuerza)
  // Días seguidos: los de la semana y, si vienen, el domingo anterior y el lunes siguiente.
  const conVecinos = [...(diaAnterior ? [conResumen(diaAnterior, catalogo)] : []), ...lista, ...(diaSiguiente ? [conResumen(diaSiguiente, catalogo)] : [])]
  const pares = conVecinos.slice(1).map((d, i) => [conVecinos[i], d]).filter(([a, b]) => seguidos(a, b) && a.resumen.fuerza && b.resumen.fuerza)
  const conRunning = lista.some(d => d.tipo === 'running' || d.tipo === 'running_largo')
  // Para la racha de espalda (H2): también el día previo al domingo anterior, si viene (diaAnterior.anterior).
  const cadena = [...(diaAnterior?.anterior ? [conResumen(diaAnterior.anterior, catalogo)] : []), ...conVecinos]
  const duras = []
  const blandas = []
  const ids = (dias, cumple) => idsCon(dias, cumple, catalogo)
  const fechasDe = (dias) => dias.map(d => d.fecha)

  // H1, H2 y H7 (días seguidos): conflictosPar.
  for (const [a, b] of pares) duras.push(...conflictosPar(a, b, catalogo))

  // H2 (espalda): nunca 3 días seguidos o más como principal, aunque alterne el tipo de tracción.
  const rachas = cadena.reduce((acc, d, i) => {
    if (!d.resumen.musculos.Espalda) return acc
    const actual = acc.at(-1)
    if (actual && i > 0 && actual.at(-1) === cadena[i - 1] && seguidos(cadena[i - 1], d)) actual.push(d)
    else acc.push([d])
    return acc
  }, [])
  for (const racha of rachas.filter(x => x.length > ESPALDA_MAX_SEGUIDOS)) {
    duras.push(dura('H2', {
      dia: racha.at(-1).fecha, dias: fechasDe(racha), ejercicios: [...new Set(racha.flatMap(d => d.resumen.idsEspalda))],
      detalle: `Espalda como principal ${racha.length} días seguidos (${fechasDe(racha).join(', ')})`, sugerencia: 'Hacer uno de los días del medio sin espalda.',
    }))
  }

  // H3: cada sesión planificada con algo de abajo y algo de arriba (salvo soloArriba).
  for (const d of lista) {
    if (d.soloArriba) continue
    for (const s of d.sesiones.filter(x => x.planificada && x.ejercicios.length)) {
      const r = resumirSesion([s], { catalogo })
      if (!r.abajo) duras.push(dura('H3', { dia: d.fecha, ejercicios: r.ids, detalle: 'La sesión no tiene ningún ejercicio de piernas o glúteos', sugerencia: 'Sumar un ejercicio de piernas o glúteos.' }))
      if (!r.arriba) duras.push(dura('H3', { dia: d.fecha, ejercicios: r.ids, detalle: 'La sesión no tiene ningún ejercicio de la parte de arriba', sugerencia: 'Sumar un ejercicio de la parte de arriba.' }))
    }
  }

  // H4: con 2+ días de gimnasio, cada mayor como principal al menos una vez.
  if (fuerza.length >= 2) {
    for (const m of MAYORES) {
      if (!fuerza.some(d => d.resumen.musculos[m])) duras.push(dura('H4', { detalle: `${m} no aparece como principal en la semana`, sugerencia: `Sumar un ejercicio de ${m} en uno de los días.` }))
    }
  }

  // H5: cada zona prioritaria en al menos 2 días no seguidos, si la semana tiene 2+ días de gimnasio no seguidos.
  const hayNoSeguidos = fuerza.some((a, i) => fuerza.slice(i + 1).some(b => !seguidos(a, b)))
  if (hayNoSeguidos) {
    for (const z of zonas) {
      const conZona = fuerza.filter(d => zonaEn(z, d.resumen))
      const ok = conZona.some((a, i) => conZona.slice(i + 1).some(b => !seguidos(a, b)))
      if (ok) continue
      const limitada = limitadas.includes(z)
      ;(limitada ? blandas : duras).push((limitada ? blanda : dura)('H5', {
        dias: fechasDe(conZona), ejercicios: ids(conZona, e => ZONAS[z].grupos.some(g => esDirecto(e, g))), detalle: `${zonaLabel(z)} (prioridad) no está en 2 días no seguidos`,
        sugerencia: limitada ? 'Esta semana no hay dos días separados con la recuperación que necesita: queda como está.' : `Sumar un ejercicio de ${zonaLabel(z)} en otro día que no sea el siguiente ni el anterior.`,
      }))
    }
  }

  // H6: tracción ≥ empuje en la semana, y tracción en al menos la mitad de los días de gimnasio (hacia arriba).
  const traccion = lista.reduce((acc, d) => acc + d.resumen.traccion, 0)
  const empuje = lista.reduce((acc, d) => acc + d.resumen.empuje, 0)
  if (traccion < empuje) {
    // Si el empuje de más ya está entrenado y lo planificado no lo aumenta, no bloquea: se informa como blanda.
    const planificadas = lista.flatMap(d => d.sesiones.filter(s => s.planificada))
    const plan = resumirSesion(planificadas, { catalogo })
    const yaEntrenado = planificadas.length > 0 && plan.traccion >= plan.empuje
    ;(yaEntrenado ? blandas : duras).push((yaEntrenado ? blanda : dura)('H6', {
      dias: fechasDe(lista.filter(d => d.resumen.empuje > d.resumen.traccion)), ejercicios: ids(lista, e => tipoArriba(e) === 'empuje'),
      detalle: `Menos series de tracción (${traccion}) que de empuje (${empuje})`, sugerencia: 'Sumar un remo o un jalón, o sacar un ejercicio de empuje.',
    }))
  }
  const sinTraccion = fuerza.filter(d => d.resumen.traccion === 0)
  const conTraccion = fuerza.length - sinTraccion.length
  const minTraccion = Math.ceil(fuerza.length / 2)
  // Si lo ya hecho no alcanza y todos los días planificados llevan tracción, no hay nada que corregir.
  const planificados = fuerza.filter(d => d.sesiones.some(s => s.planificada))
  const corregible = !planificados.length || planificados.some(d => d.resumen.traccion === 0)
  if (conTraccion < minTraccion && corregible) {
    duras.push(dura('H6', { dias: fechasDe(sinTraccion), detalle: `Tracción en ${conTraccion} de ${fuerza.length} días de gimnasio (mínimo ${minTraccion})`, sugerencia: 'Sumar un remo o un jalón en uno de esos días.' }))
  }

  // H7 (el resto): un día con bisagra no lleva remo con carga en la espalda baja.
  for (const d of fuerza) {
    if (d.resumen.bisagra && d.resumen.remoEspaldaBaja) {
      duras.push(dura('H7', {
        dia: d.fecha, ejercicios: ids(d, e => e.pattern === 'bisagra' || (cargaEspaldaBaja(e) && tipoArriba(e) === 'traccion_horizontal')),
        detalle: 'Bisagra y remo con carga en la espalda baja el mismo día', sugerencia: 'Cambiar el remo por uno apoyado o en polea.',
      }))
    }
  }

  // H8: ningún ejercicio repetido entre las sesiones planificadas de la semana.
  const vistos = new Map()
  for (const d of lista) {
    for (const s of d.sesiones.filter(x => x.planificada)) {
      for (const { id } of s.ejercicios) {
        if (vistos.has(id)) {
          duras.push(dura('H8', { dia: d.fecha, dias: [vistos.get(id), d.fecha], ejercicios: [id], detalle: `${nombre(id)} repetido (también el ${vistos.get(id)})`, sugerencia: 'Cambiarlo por una variante en uno de los días.' }))
        }
        else vistos.set(id, d.fecha)
      }
    }
  }

  // S1: el día antes y el después de un running largo, sin piernas pesadas.
  for (const largo of lista.filter(d => d.tipo === 'running_largo')) {
    for (const d of lista.filter(x => x.fecha === addDays(largo.fecha, -1) || x.fecha === addDays(largo.fecha, 1))) {
      if (!d.resumen.piernasPesado.length) continue
      blandas.push(blanda('S1', {
        dia: d.fecha, dias: [d.fecha, largo.fecha].sort(), ejercicios: ids(d, e => pesado(e) && ['cadera', 'rodilla'].includes(patronPiernas(e))),
        detalle: `Piernas pesadas pegadas al running largo del ${largo.fecha}`, sugerencia: 'Pasar esa sesión a otro día o dejar las piernas livianas.',
      }))
    }
  }

  // S2: con 3+ días de gimnasio, cada menor al menos una vez; gemelos 2 veces si la semana tiene running.
  if (fuerza.length >= 3) {
    const veces = (g) => fuerza.filter(d => gruposPrincipales(d.resumen).has(g)).length
    for (const g of MENORES) {
      const min = g === 'Gemelos' && conRunning ? 2 : 1
      if (veces(g) >= min) continue
      blandas.push(blanda('S2', {
        dias: fechasDe(fuerza.filter(d => gruposPrincipales(d.resumen).has(g))), ejercicios: ids(fuerza, e => esDirecto(e, g)),
        detalle: `${g}: ${veces(g)} ${veces(g) === 1 ? 'vez' : 'veces'} en la semana (mínimo ${min})`, sugerencia: `Sumar un ejercicio de ${g} como complemento.`,
      }))
    }
  }

  // S3: volumen semanal, en exposición.
  const volumen = (cumple, detalle, sugerencia) => {
    const con = lista.filter(d => ids(d, cumple).length)
    blandas.push(blanda('S3', { dias: fechasDe(con), ejercicios: ids(con, cumple), detalle, sugerencia }))
  }
  for (const z of zonas) {
    const n = lista.reduce((acc, d) => acc + exposicionZona(z, d.resumen), 0)
    const directas = lista.reduce((acc, d) => acc + seriesZona(z, d.resumen), 0)
    const { min, max } = EXPOSICION_PRIORIDAD[z]
    if (n < min || n > max) {
      volumen(e => ZONAS[z].grupos.some(g => esDirecto(e, g)), `${zonaLabel(z)} (prioridad): exposición de ${num(n)} en la semana, ${directas} series directas (entre ${min} y ${max})`,
        n < min ? 'Sumar series o un ejercicio de la zona.' : 'Sacar series de la zona.')
    }
  }
  const exposicionDe = (m) => lista.reduce((acc, d) => acc + (d.resumen.exposicion[m] ?? 0), 0)
  if (conRunning && exposicionDe('Glúteos') > GLUTEOS_MAX_CON_RUNNING) {
    volumen(e => esDirecto(e, 'Glúteos'), `Glúteos: exposición de ${num(exposicionDe('Glúteos'))} con running en la semana (máximo ${GLUTEOS_MAX_CON_RUNNING})`, 'Sacar series de glúteos: el running también los carga.')
  }
  if (fuerza.length) {
    for (const m of MAYORES) {
      if (exposicionDe(m) < MAYOR_MIN_EXPOSICION) volumen(e => esDirecto(e, m), `${m}: exposición de ${num(exposicionDe(m))} en la semana (mínimo ${num(MAYOR_MIN_EXPOSICION)})`, `Sumar un ejercicio de ${m}.`)
    }
  }

  // S4: con 3+ días de gimnasio, cada mayor en 2 días.
  if (fuerza.length >= 3) {
    for (const m of MAYORES) {
      const con = fuerza.filter(d => d.resumen.musculos[m])
      const n = con.length
      if (n < 2) blandas.push(blanda('S4', { dias: fechasDe(con), ejercicios: ids(con, e => esDirecto(e, m)), detalle: `${m} en ${n} ${n === 1 ? 'día' : 'días'} (mínimo 2)`, sugerencia: `Sumar un ejercicio de ${m} en otro día.` }))
    }
  }

  // S5: el mismo mayor con exposición alta en dos días seguidos, aunque cambie el patrón (glúteos entre un día de rodilla y
  // uno de cadera).
  for (const [a, b] of pares) {
    for (const m of MAYORES) {
      const [x, y] = [a, b].map(d => d.resumen.exposicion[m] ?? 0)
      if (x < EXPOSICION_ALTA || y < EXPOSICION_ALTA) continue
      blandas.push(blanda('S5', {
        dia: b.fecha, dias: [a.fecha, b.fecha], ejercicios: ids([a, b], e => esDirecto(e, m)),
        detalle: `${m} con mucha carga dos días seguidos (exposición de ${num(x)} y ${num(y)})`, sugerencia: `Separar los dos días o cambiar un ejercicio de ${m} por otro músculo.`,
      }))
    }
  }

  // S6: espalda como principal dos días seguidos (lo que H2 permite si alterna la tracción).
  for (const [a, b] of pares) {
    if (!a.resumen.musculos.Espalda || !b.resumen.musculos.Espalda) continue
    blandas.push(blanda('S6', {
      dia: b.fecha, dias: [a.fecha, b.fecha], ejercicios: [...new Set([...a.resumen.idsEspalda, ...b.resumen.idsEspalda])],
      detalle: `Espalda como principal dos días seguidos (${a.fecha} y ${b.fecha})`, sugerencia: 'Hacer uno de los dos días sin espalda.',
    }))
  }

  return { duras, blandas }
}

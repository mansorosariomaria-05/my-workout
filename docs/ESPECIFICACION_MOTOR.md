**MY WORKOUT**

Motor de entrenamiento  
Especificación y plan de evolución

*Documento de referencia para auditoría, diseño e implementación*

**Versión 1.1 · 18/12/2026** (1.0: 18/12/2026, versión inicial)

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th>PROPÓSITO<br />
Definir cómo queremos que funcione el motor que genera, controla y adapta planes de entrenamiento. Este documento es la referencia funcional para comparar el código actual con el comportamiento deseado. No presupone que las funcionalidades ya estén implementadas.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

# 1. Visión del producto

My Workout debe comportarse como un entrenador virtual: no limitarse a combinar ejercicios, sino planificar estímulos a lo largo de la semana, respetar la recuperación, adaptar el plan a lo que la persona realmente entrena y permitir medir su evolución.

La filosofía elegida es un modelo híbrido: una estructura de focos relativamente estable durante bloques de entrenamiento, con adaptación de ejercicios, cargas y distribución cuando el historial, las sesiones realizadas o la fatiga lo justifiquen.

## Principios rectores

- La semana completa importa más que una rutina aislada.

- Cada ejercicio debe tener un propósito: cubrir un músculo, patrón, prioridad o necesidad concreta.

- La planificación debe equilibrar tren inferior y superior, según el objetivo y la disponibilidad.

- La recuperación se evalúa por músculo, patrón, carga y tiempo entre sesiones; no solo por el nombre del ejercicio.

- La progresión depende del rendimiento y de la calidad de ejecución, no del simple paso del tiempo.

- El historial real —incluidas las sesiones libres— alimenta las decisiones futuras.

- Las reglas duras no se rompen para completar una plantilla. Si no hay combinación válida, el motor debe simplificar el plan.

# 2. Alcance y objetivos

El motor debe resolver seis problemas conectados:

1.  Construir una semana realista según objetivo, disponibilidad, duración y restricciones.

2.  Asignar focos musculares y patrones a cada sesión.

3.  Elegir ejercicios compatibles y distribuir series, repeticiones y complementos.

4.  Evitar conflictos de recuperación, exceso de volumen y repeticiones innecesarias.

5.  Progresar cargas y repeticiones de manera individualizada.

6.  Replanificar lo que queda de semana cuando la persona entrena fuera del plan o cambia su disponibilidad.

# 3. Datos de entrada del deportista

Cuestionario y perfil que el motor necesita considerar:

| **Dato**       | **Definición**                                                                           | **Uso en el motor**                                               |
|----------------|------------------------------------------------------------------------------------------|-------------------------------------------------------------------|
| Objetivo       | Ganar músculo; ganar fuerza sin dejar cardio; correr más; perder grasa; estar saludable. | Define la distribución gimnasio/cardio y el énfasis del plan.     |
| Disponibilidad | 1 a 7 días semanales; cuentan gimnasio, running y clases.                                | Determina cantidad y ubicación de sesiones.                       |
| Duración       | Minutos disponibles por sesión.                                                          | Determina primero series y luego cantidad de ejercicios.          |
| Experiencia    | Principiante, intermedio o avanzado (propuesta a validar).                               | Ajusta complejidad, volumen, progresión y selección.              |
| Restricciones  | Zonas sensibles, ejercicios que evita y limitaciones declaradas.                         | Filtra ejercicios y reglas de seguridad.                          |
| Prioridades    | Hasta dos zonas musculares o cuerpo completo por igual.                                  | Aumenta frecuencia/volumen de esas zonas sin romper recuperación. |

# 4. Planificación semanal

La lógica existente del documento Motor entrenador v2 distribuye gimnasio (G) y cardio/running (C) según objetivo y cantidad de días. Se conserva como punto de partida, sujeta a la auditoría del código y a pruebas de factibilidad.

| **Días** | **Ganar músculo**            | **Correr más** | **Fuerza + cardio** | **Perder grasa** | **Salud** |
|----------|------------------------------|----------------|---------------------|------------------|-----------|
| 1        | 1G                           | 1C             | 1G                  | 1G + caminata    | 1G        |
| 2        | 2G                           | 1G + 1C        | 1G + 1C             | 2G + caminata    | 2G        |
| 3        | 3G                           | 1G + 2C        | 2G + 1C             | 2G + 1C          | 2G + 1C   |
| 4        | 3G + 1C                      | 2G + 2C        | 2G + 2C             | 3G + 1C          | 2G + 2C   |
| 5        | 4G + 1C                      | 2G + 3C        | 3G + 2C             | 3G + 2C          | 3G + 2C   |
| 6        | 4G + 2C                      | 2G + 4C        | 4G + 2C             | 4G + 2C          | 3G + 3C   |
| 7        | Como 6 + 1 día extra liviano |                |                     |                  |           |

Reglas de ubicación a preservar del diseño actual: al menos un día de descanso completo cuando sea posible; running largo preferentemente sábado; evitar gimnasio el día anterior al largo si se puede; maximizar separación entre sesiones de gimnasio y evitar tres días consecutivos de entrenamiento cuando sea viable. La caminata se contabiliza aparte de los minutos de sesión.

Nota: las cantidades y combinaciones anteriores son la tabla definida en Motor entrenador v2; no deben considerarse validadas hasta comprobar su implementación y sus casos límite.

# 5. Focos musculares por día

El motor debe asignar focos antes de seleccionar ejercicios. Cada día de tren inferior se clasifica como dominante de cadera, dominante de rodilla o liviano.

| **Cantidad de días de gimnasio** | **Focos definidos**                                                                                                               |
|----------------------------------|-----------------------------------------------------------------------------------------------------------------------------------|
| 1                                | Cuerpo completo; alternar semanalmente foco de cadera + tracción y rodilla + empuje + tracción.                                   |
| 2                                | A: cadera + tracción. B: rodilla + empuje + una tracción.                                                                         |
| 3                                | A: cadera/glúteos + pecho + remo. B: rodilla/cuádriceps + hombros + tracción vertical. C: cadera/isquios-glúteos + remo + brazos. |
| 4                                | A, B, C y D liviano: abductores, gemelos, core, brazos y hombros.                                                                 |
| 5–6                              | Como cuatro días, más sesiones de tren superior y core.                                                                           |

**Versiones sin espalda (v1.1).** Reemplazan a A, B o C cuando evitan poner la espalda como principal en días seguidos. Mantienen al menos un ejercicio de abajo y uno de arriba.

| **Foco** | **Versión sin espalda** |
|---|---|
| A | Glúteos y Pecho (core en lugar del remo) |
| B | Cuádriceps y Hombros, o Cuádriceps y Pecho si el día anterior ya llevó hombros |
| C | Isquios y Brazos |

**Nombre de la sesión (v1.1).** Se define por los ejercicios principales: fuerza, nivel A o B y multiarticulares. Si un bloque no tiene ninguno, cuentan las series directas. Los saltos no definen el nombre.

Las prioridades deben aparecer en al menos dos días no consecutivos cuando la cantidad de sesiones lo permita. Si un foco se repite, cada aparición debe usar un ejercicio principal distinto cuando corresponda.

La cobertura debe comprobarse por músculo real, no inferirse únicamente de etiquetas genéricas como «empuje» o «tracción».

# 6. Biblioteca y clasificación de ejercicios

La biblioteca es una dependencia crítica: si la clasificación es incompleta o inconsistente, el planificador y el auditor tomarán decisiones incorrectas. Cada ejercicio debería disponer, como mínimo, de los siguientes atributos (los existentes se auditarán antes de agregar campos):

- Identificador estable, nombre visible, variantes y alternativas.

- Región: tren inferior, tren superior o core.

- Músculo principal, músculos secundarios y músculos estabilizadores.

- Patrón: cadera, rodilla, empuje horizontal/vertical, tracción horizontal/vertical, core u otro que corresponda.

- Tipo: compuesto o aislamiento; unilateral o bilateral.

- Rol en la sesión: principal, accesorio o complemento.

- Demanda de estabilidad y participación del tronco.

- Demanda/carga sobre espalda baja y restricciones relevantes.

- Equipo requerido y disponibilidad de alternativa.

- Nivel de dificultad y posibilidad de progresión.

- Etiquetas para impacto, saltos y compatibilidad con running, cuando aplique.

## Contabilidad muscular: dos capas

Separar (1) volumen efectivo para contabilizar el trabajo de un músculo y (2) exposición/fatiga acumulada. La regla actual del auditor indica que un músculo o patrón cuenta para sus reglas con dos series o más; esa condición no debe llevar a ignorar por completo una exposición menor al evaluar recuperación.

**Definición vigente (v1.1).** Cada serie de un ejercicio suma:

- **Series directas:** 1 a cada grupo en el que el ejercicio tiene un músculo principal.
- **Exposición:** 1 a cada grupo con un músculo principal y 0,5 a cada grupo con un secundario. Un grupo suma una sola vez por serie. Los estabilizadores y los músculos sin grupo en la app no suman.

Las reglas duras usan las series directas (2 o más). El volumen semanal y la carga en días seguidos usan la exposición. El 0,5 es un criterio del motor, no un dato medido.

Ejemplo conceptual: en press de banca, pecho es principal y tríceps/hombro participan como secundarios. Una sesión posterior de tríceps no debe bloquearse automáticamente, pero el motor debe considerar la carga indirecta previa.

# 7. Selección y estructura de cada sesión

- Con seis ejercicios: tres de foco inferior, dos de superior y un complemento (priorizar gemelos cuando haya running y falte trabajo de gemelos).

- Con cuatro ejercicios: dos inferiores y dos superiores. Con cinco: tres inferiores y dos superiores.

- Duración: 30 minutos → 4 ejercicios; 45 → 5; 60 → 6. Para 75/90 minutos, aumentar primero series en principales y prioridades y luego agregar ejercicios.

- Colocar primero el principal compuesto; después accesorios con patrones variados.

- Combinar pares inferior/superior cuando sean compatibles y no generen interferencia relevante.

- No emparejar ejercicios que fatiguen el mismo sistema o exijan simultáneamente mucha estabilidad del tronco.

- Las superseries son una sugerencia de organización, no una obligación; permitir descanso suficiente para preservar técnica y rendimiento.

- Mantener filtros de ejercicios evitados, restricciones y alternativas.

- "Evitar peso en la espalda" excluye los ejercicios con carga externa alta sobre la columna según los metadatos: sentadilla libre, peso muerto convencional, hip thrust unilateral con barra, remo con barra, paseo del granjero y zancada con rotación con disco. *(v1.1)*

# 8. Reglas del auditor

El auditor valida la semana completa, incluyendo sesiones planificadas y realizadas. Debe distinguir reglas duras (bloquean la aceptación) y blandas (se optimizan y se reportan).

## Reglas duras definidas en Motor entrenador v2

| **Regla**                    | **Comportamiento esperado**                                                                                                                                                                      |
|------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **H1 · Piernas por patrón**  | No programar en días consecutivos de gimnasio cadera pesada + cadera pesada ni rodilla pesada + rodilla pesada. Un día pesado puede ir seguido de uno liviano.                                   |
| **H2 · Tren superior** | El mismo músculo principal de tren superior no debe ser principal en días consecutivos. Excepción para espalda: puede ser principal en 2 días seguidos si alterna tracción horizontal y vertical sin repetir ejercicio, y nunca en 3 días seguidos o más. *(v1.1)* |
| **H3 · Inferior + superior** | Cada sesión debe incluir al menos un ejercicio inferior y uno superior, salvo los días previstos solo de tren superior.                                                                          |
| **H4 · Cobertura**           | Con dos o más días de gimnasio, cubrir como principal glúteos, cuádriceps, isquios, espalda, pecho y hombros al menos una vez.                                                                   |
| **H5 · Prioridades** | Cada zona prioritaria debe aparecer en al menos dos días no consecutivos cuando la disponibilidad lo permita. Si otra regla dura lo impide, se informa y no bloquea la semana. *(v1.1)* |
| **H6 · Tracción/empuje** | Las series de tracción deben ser iguales o superiores a las de empuje en la semana, con tracción en al menos la mitad de los días de gimnasio, redondeando hacia arriba. Si el empuje de más ya se entrenó y lo que falta no lo aumenta, es una advertencia. *(v1.1)* |
| **H7 · Espalda baja** | No cargar la espalda baja en días consecutivos. En días con bisagra de cadera, evitar remos que carguen la zona lumbar; preferir remo apoyado o polea. La sentadilla libre con barra también cuenta como carga. *(v1.1)* |
| **H8 · Sin repetidos**       | No repetir el mismo ejercicio dentro del plan semanal; la regla no aplica a sesiones libres.                                                                                                     |

## Reglas blandas definidas

- Proteger el running largo: piernas livianas el día anterior y piernas livianas o solo tren superior el día posterior.

- Con tres o más días, trabajar los grupos menores (bíceps, tríceps, gemelos, abductores/aductores y core); gemelos dos veces en semanas con running.

- Volumen (S3), medido en exposición desde la v1.1. Equivale a las 9 a 12 series directas de la v1.0, convertidas según cuánto trabajo indirecto recibe cada zona:

| **Zona prioritaria** | **Exposición semanal** |
|---|---|
| Glúteos | 12–17 |
| Piernas | 12–17 |
| Espalda | 9–12 |
| Pecho | 10–14 |
| Hombros | 18–24 |
| Brazos | 17–23 |
| Abdomen | 12–17 |

- Glúteos con running en la semana: hasta 15 de exposición (antes, 12–14 series). Músculos mayores no prioritarios: al menos 4,5 (unas 3 series directas).

- Carga alta en días seguidos (S5, v1.1): advertir si un músculo mayor recibe 6 o más de exposición en dos días consecutivos.

- Espalda en días seguidos (S6, v1.1): advertir si la espalda es principal en 2 días consecutivos, para evitarlo cuando haya alternativa.

- Buscar frecuencia de dos estímulos semanales para músculos mayores cuando los días disponibles lo permitan.

**Orden para elegir una semana (v1.1).** Cero violaciones duras; después, la menor cantidad y gravedad de blandas; en empates, los focos originales antes que las versiones sin espalda. Gravedad: S1, S5, S6 y las versiones blandas de H5 y H6 valen 3; S3 y S4, 2; S2, 1.

**Formato del informe (v1.1).** Cada violación tiene `codigo`, `gravedad`, `dias`, `ejercicios`, `detalle` y `sugerencia`.

Recomendación de diseño: el informe del auditor debe indicar regla, severidad, día/s afectados, ejercicio/s responsables y sugerencia de reparación. Una semana solo se acepta si tiene cero violaciones duras. Las reglas blandas deben generar métricas y advertencias, no fallos absolutos.

# 9. Progresión, cargas y esfuerzo

La escalera de progreso ya existente se conserva inicialmente: primero se audita y documenta su comportamiento exacto. No reemplazarla sin conocer sus reglas, datos persistidos y pruebas existentes.

## Comportamiento deseado

- Registrar por ejercicio y serie: carga, repeticiones, series completadas y esfuerzo percibido (RPE/RIR si ya está soportado).

- Aumentar carga cuando el rendimiento alcance el criterio definido para ese ejercicio, con técnica adecuada y esfuerzo compatible.

- Si no se alcanza el objetivo, mantener o ajustar según la regla existente; no subir automáticamente por cambio de semana.

- Diferenciar incrementos por tipo de ejercicio y disponibilidad de carga: grandes compuestos, aislamientos, ejercicios unilaterales y core.

- Detectar estancamiento con el criterio actual de tres sesiones sin mejora, verificarlo en el código y documentar excepciones.

- Ante esfuerzo 9–10, aplicar el freno definido en la guía; evaluar cómo se comunica y cómo afecta la próxima sesión.

- Después de 15 días sin fuerza, aplicar la reducción inicial definida: 10% (15–28 días), 15% (29–56 días), 20% (57 días o más). Verificar que el cálculo use la última exposición relevante y no una fecha incorrecta.

## Doble progresión como modelo conceptual

Como referencia funcional, se puede trabajar dentro de un rango de repeticiones: primero mejorar repeticiones con la misma carga y, cuando se alcance el criterio superior en todas las series con esfuerzo y técnica adecuados, aumentar la carga y volver a la parte baja del rango. Esto debe integrarse con la escalera existente, no imponerse como reemplazo hasta completar la auditoría.

# 10. Bloques y variación

- Plan de 12 semanas dividido en dos bloques de seis.

- Dentro de cada bloque, mantener los mismos ejercicios por foco para facilitar la comparación de rendimiento.

- En semana 7, cambiar accesorios; conservar el principal si progresa.

- Si se acumulan tres sesiones sin mejora, evaluar el cambio antes de finalizar el bloque según la regla de estancamiento existente.

- Al finalizar, mostrar resumen de cargas, constancia y evolución, y ofrecer repetir el plan o crear uno nuevo.

# 11. Sesiones libres y replanificación

Toda sesión de fuerza libre, prearmada o generada debe alimentar el historial, la racha y el progreso.

- Detectar músculos y patrones usando la misma clasificación que utiliza el auditor.

- Contabilizar series realizadas y exposiciones relevantes.

- No modificar el pasado: las sesiones ya realizadas permanecen intactas.

- Reorganizar únicamente los días futuros para respetar las reglas.

- Si un ejercicio libre coincide con uno planificado, no eliminarlo automáticamente del día del plan.

- Si se ejecuta un ejercicio principal, actualizar su progreso de carga.

- Los ejercicios sin clasificación deben quedar explícitamente como no contabilizados para reglas musculares, con posibilidad de asignarles músculo al registrarlos.

Mejora propuesta: incorporar señales de fatiga/rendimiento (por ejemplo, esfuerzo muy alto, caída repetida de repeticiones o sesión incompleta) como información adicional para adaptar el futuro. No asumir que completar una sesión equivale a estar recuperado.

# 12. Arquitectura funcional propuesta

**A. Perfil —** Objetivos, experiencia, disponibilidad, prioridades, restricciones.

**B. Planificador semanal —** Cantidad y ubicación de gimnasio, running, clases, descanso y focos.

**C. Generador de sesiones —** Ejercicios, series, repeticiones, complementos y pares compatibles.

**D. Auditor —** Validación independiente de reglas duras y evaluación de reglas blandas.

**E. Registro —** Sesiones planificadas y libres, cargas, repeticiones, esfuerzo y cumplimiento.

**F. Motor de progresión/adaptación —** Aumentos de carga, estancamiento, vuelta tras parate y replanificación.

Flujo: Perfil → Planificador → Generador → Auditor → Plan visible → Registro real → Progresión/adaptación → nueva planificación.

# 13. Plan de trabajo

## Fase 0 · Auditoría técnica obligatoria (solo lectura)

Antes de implementar, Claude Code debe inspeccionar el repositorio y producir un diagnóstico basado en el código real. No debe modificar archivos, refactorizar, borrar código ni implementar funcionalidades.

- Mapear la biblioteca y los metadatos reales de cada ejercicio.

- Seguir el flujo de generación actual desde las entradas del usuario hasta la rutina mostrada.

- Documentar cómo se construye y ubica la semana.

- Rastrear las reglas de recuperación, músculos, patrones, sesiones libres y reacomodo.

- Documentar la escalera de progresión, esfuerzo, estancamiento y vuelta tras parate.

- Identificar código muerto, duplicado, obsoleto, desconectado, contradictorio o potencialmente defectuoso.

- Revisar pruebas, cobertura, persistencia y dependencias entre pantallas y funciones.

- Entregar hallazgos con ruta de archivo, nombre de función/símbolo y líneas relevantes; distinguir confirmado, probable y no verificable.

### Entregables de la auditoría

- Mapa de arquitectura y flujo de datos actual.

- Inventario de biblioteca y evaluación de calidad de clasificación.

- Matriz de reglas: implementada, parcial, ausente, contradictoria o defectuosa.

- Lista priorizada de bugs, riesgos y código muerto con evidencia.

- Comparación entre comportamiento actual y esta especificación.

- Propuesta de cambios ordenada por dependencias, sin ejecutarlos.

## Fase 1 · Diseño técnico y decisiones

- Resolver discrepancias entre el código real y las reglas deseadas.

- Definir el esquema de datos de ejercicios y el modelo de exposición muscular.

- Definir contratos de entrada/salida del planificador, generador y auditor.

- Acordar qué reglas son duras y cuáles blandas, y qué hacer ante una semana imposible.

- Definir pruebas unitarias, de integración y escenarios límite antes de tocar producción.

## Fase 2 · Implementación incremental

| **Etapa**                | **Resultado esperado**                                                                                                |
|--------------------------|-----------------------------------------------------------------------------------------------------------------------|
| **M1 · Auditor**         | Modelo muscular/patrones y validador independiente; cero violaciones duras.                                           |
| **M2 · Reparto semanal** | Cuestionario de días y distribución por objetivo.                                                                     |
| **M3 · Prioridades**     | Selección de hasta dos zonas prioritarias.                                                                            |
| **M4 · Focos**           | Asignación determinista de focos por día, prioridades, largo y fechas reales.                                         |
| **M5 · Ejercicios**      | Selección por metadatos, volumen, patrones, restricciones y compatibilidad de pares.                                  |
| **M6 · Integración**     | Conectar semana, pantalla Hoy y tarjetas al motor nuevo; retirar plantillas antiguas solo tras comprobar referencias. |
| **M7 · Sesiones libres** | Contabilización y reacomodo futuro sin alterar historial.                                                             |
| **M8 · Registro**        | Solo ajustes necesarios; respetar decisiones existentes sobre interfaz y descansos.                                   |
| **M9 · Bloques**         | Plan de 12 semanas, cambio de accesorios y resumen final.                                                             |

Cada etapa debe incluir tests, actualización de documentación técnica, revisión de regresiones y verificación del despliegue. No avanzar si los tests críticos del auditor fallan.

# 14. Criterios de aceptación

- El motor genera semanas válidas para combinaciones representativas de objetivos y disponibilidad.

- El auditor detecta todas las violaciones duras definidas y no acepta semanas con errores.

- La cobertura se verifica por músculo y no solo por etiquetas amplias.

- No hay ejercicios duplicados dentro del plan semanal, salvo excepciones explícitas documentadas.

- Las prioridades se distribuyen en días no consecutivos cuando es posible.

- La selección respeta restricciones, alternativas, equipo y demanda lumbar.

- El volumen semanal se calcula a partir de las series registradas y de la clasificación validada.

- La progresión no aumenta cargas por calendario; utiliza rendimiento y criterios por ejercicio.

- Las sesiones libres actualizan el historial y replanifican solo el futuro.

- El plan no entra en bucles de generación: si no encuentra solución, informa el conflicto y aplica una degradación segura.

- Los datos históricos y los planes existentes no se corrompen durante migraciones o cambios.

# 15. Casos de prueba que no pueden faltar

- Dos días de gimnasio: cobertura de los seis grupos mayores y equilibrio de tracción/empuje.

- Tres días con dos focos de cadera: principales distintos y recuperación compatible.

- Running largo el sábado: protección de piernas antes y después.

- Día con bisagra de cadera: no asignar remo con carga lumbar.

- Sesión libre de piernas entre dos días planificados: reacomodar los días futuros.

- Sesión libre con ejercicio no clasificado: no contabilizarlo indebidamente.

- Semana iniciada a mitad de semana: generar solo lo viable sin romper reglas.

- Siete días disponibles: incluir día extra liviano y respetar la recuperación.

- Prioridad muscular que no puede aparecer dos veces sin violar recuperación: informar limitación y resolver de forma segura.

- Quince, veintinueve y cincuenta y siete días sin fuerza: comprobar reducción inicial de carga.

- Tres sesiones consecutivas sin mejora: validar la regla de estancamiento.

- Esfuerzo 9–10: comprobar el freno y su efecto sobre las siguientes decisiones.

# 16. Decisiones pendientes de validar en la auditoría

- Qué significa exactamente «músculo principal» cuando un compuesto involucra varios grupos.

- Cómo se calculan series efectivas y exposición indirecta para cada músculo.

- Qué ventanas temporales de recuperación se usan por músculo, patrón e intensidad.

- Cómo se calcula el volumen cuando hay sesiones libres o ejercicios con clasificación parcial.

- Qué rangos de series/repeticiones/RPE corresponden a cada ejercicio y objetivo.

- Cómo se compatibiliza la escalera de progreso existente con una doble progresión conceptual.

- Qué nivel de entrenamiento se puede inferir o debe preguntarse explícitamente.

- Cómo debe comportarse el motor ante restricciones múltiples o falta de ejercicios elegibles.

- Qué métricas de fatiga puede usar sin convertir la app en un cuestionario excesivo.

# 17. Límites y criterio de seguridad

El motor debe respetar restricciones declaradas y evitar recomendar ejercicios que contradigan esas restricciones. No debe diagnosticar lesiones ni sustituir indicaciones de profesionales de salud. Ante dolor, lesión o limitación clínica, la app debe permitir detener, sustituir o excluir movimientos y recomendar evaluación profesional cuando corresponda. La progresión automática nunca debe prevalecer sobre dolor, técnica deficiente o señales claras de fatiga.

# 18. Documentos de referencia

Este documento consolida:

- La especificación «Motor entrenador v2: reglas y orden de prompts (actualizado 18/12/2026, 10:45)», que contiene decisiones, reglas H1–H8/S1–S4 y secuencia M1–M9.

- La conversación de diseño del 18/12/2026, donde se acordó la filosofía híbrida, la importancia de clasificar ejercicios por músculos/patrones y separar volumen efectivo de exposición/fatiga.

Este documento no reemplaza la auditoría del repositorio ni la guía técnica de implementación. Es la referencia funcional contra la que se evaluará el código.

# 19. Cambios de la versión 1.1

Todos del 18/12/2026, durante la Fase 3. Los umbrales son heurísticos.

| **Cambio** | **Antes (v1.0)** | **Ahora (v1.1)** | **Motivo** |
|---|---|---|---|
| H2 · Espalda | Podía ser principal todos los días si alternaba la tracción | Nunca 3 días seguidos; 2 solo alternando | 34 de 119 semanas tenían espalda 3 días seguidos o más |
| S6 | No existía | Advierte espalda en 2 días seguidos | Que la asignación lo evite si hay alternativa |
| Focos sin espalda | No existían | Versiones de A, B y C | Sin ellas, H2 y H6 no se cumplían juntas en días seguidos |
| H6 · Días con tracción | Todos menos uno | La mitad, hacia arriba | La regla anterior obligaba a entrenar espalda casi todos los días |
| H6 · Empuje ya entrenado | Bloqueaba | Advierte si lo que falta no lo aumenta | Un press de más quitaba sesiones al rehacer la semana |
| H5 · Prioridades | Bloqueaba siempre | Si otra regla dura lo impide, se informa | Había semanas sin plan por una prioridad imposible de ubicar |
| H7 | Cinco bisagras y remo con barra | Suma la sentadilla libre | Los metadatos le asignan demanda lumbar alta |
| Conteo muscular | Series por categoría del ejercicio | Series directas y exposición | El trabajo indirecto no aparecía en ninguna cuenta |
| S3 | 9–12 series por prioridad | Exposición, con un rango por zona | Mantener la misma exigencia con el conteo nuevo |
| S5 | No existía | Exposición de 6 o más en dos días seguidos | Detectar fatiga acumulada que las series directas no muestran |
| Filtro de espalda | Sentadilla libre y peso muerto convencional | Los seis ejercicios de la sección 7 | Faltaban ejercicios con carga alta sobre la columna |
| Informe del auditor | Código, día y detalle | Suma gravedad, días, ejercicios y sugerencia | Saber qué ejercicio causa el problema y cómo repararlo |
| Nombre de la sesión | Músculo con más series | Ejercicios principales | Un accesorio o un salto podía dar el nombre |

Última actualización: 2026-12-18 · commit 9b6d454

# Lógica Técnica — My Workout

Reglas, fórmulas, umbrales y nombres de funciones/archivos de la app tal como están en el código. La arquitectura general está en `CONTEXTO.md`. Si tocás una de estas lógicas, actualizá la sección correspondiente.

**Índice:**
1. Convenciones
2. Datos en Firestore
3. Auth y carga del perfil
4. Historial: guardado, sincronización y lectura
5. Entrenamiento en curso
6. Registro de fuerza: precarga y serie de progreso
7. Pesos y doble progresión
8. Modo regreso (por ejercicio)
9. Baja automática de pesos después de un parate
10. Aviso de inactividad
11. Semana de descarga
12. Duración de la sesión de fuerza
13. Cardio y clase
14. Generador de rutinas
15. Inicio: orden, Plan semanal, tarjeta Hoy y anillo
16. Racha y avisos de Inicio
17. PRs y mejoras
18. Pantalla Progreso
19. Running
20. Historial
21. Alias de ejercicios
22. Formato de números
23. Pendiente / no implementado
24. Deuda técnica detectada
25. Cuestionario del plan
26. Reglas de running: utils/correr
27. Semana del plan: armarSemana (tipos de día)
28. Pares y descanso en el registro
29. Rutinas del plan: el motor de focos
30. Mi semana: semanas guardadas, armado automático y sesiones del plan
31. Reglas del entrenador y auditor
32. Focos de la semana
33. Ejercicios del bloque
34. Fase 1. Validación final y recuperación
35. Biblioteca: modelo de clasificación
36. Fase 3: modelo muscular y recuperación

---

## 1. Convenciones

- **Fechas**: los workouts guardan `date: 'YYYY-MM-DD'` en hora local y se comparan como strings. Las funciones están en `utils/dates.js`: `getTodayLocal()`, `dateToLocal(date)`, `getWeekStartLocal()`, `parseLocalDate(str)`, `toDateStr`, `todayStr` y `getMonthDays`.
  - Para hacer aritmética de fechas se usa `parseISO(date + 'T12:00:00')` (mediodía local, inmune a UTC/DST).
  - Nunca se usa `toISOString()` para fechas locales.
  - `utils/weeks.js` hace aritmética pura sobre strings (`addDays`, `mondayOf`, …).
- **Semanas**: van de lunes a domingo.
- **Orden de workouts** (`utils/workoutOrder.js`): `date` no tiene hora, así que a igual fecha se desempata por el momento de creación. `compareWorkoutsDesc` (más reciente primero) y `compareWorkoutsAsc` (cronológico, su inverso exacto).
  - Momento de creación (`workoutCreatedMs`): `createdAt` de Firestore (`toMillis()`), `createdAt` serializado por el caché de localStorage (`{ seconds, nanoseconds }`), `createdAt` numérico (ms, workouts recién guardados en esta sesión) o `_draftCreatedAt` de un borrador pendiente.
  - Al que le falta el dato queda como más viejo que el que lo tiene. Si les falta a los dos, el comparador da 0 y se conserva el orden de entrada (sort estable); los que ordenan una lista con índice desempatan por ese índice.
  - Los importados tienen `createdAt` a la medianoche local de su fecha: entre ellos el orden no cambia. No hubo migración.
  - Lo usan todos los lugares que eligen "la última sesión" o recorren el historial en orden: `composeWorkoutList` (la lista `workouts` de toda la app), `exerciseSessions` (precarga con `getLastWeightsForExercise`, doble progresión con las 2 primeras, modo regreso con `getExerciseSessions`), `getReturnState`, `getLearnedWeights`, `getLastFatigueForExercise`, `detectImprovements`, el orden del día en `WeekCalendar`, Historial (`findPRWorkouts`, `computeSessionList`), Progreso (`groupExercises`, `strengthSessions`, `strengthHistory`) y running (`validRuns`). `detectPRs` usa el máximo de todo el historial y no depende del orden.
- **Tipos reales**: `REAL_WORKOUT_TYPES = ['fuerza','cardio','clase','tabata']` (`utils/streak.js`).
  - `pausa` y `descanso` (legacy) se ignoran en todos lados.
  - `tabata` solo existe en datos viejos; la app ya no lo crea.
- **Sin dato = `null`, nunca 0**:
  - Fatiga: `fatigueToSave` deja 1–10, el resto es `null`.
  - Duración de clase: `classMinutesToSave` deja valores > 0, el resto es `null` (`utils/optionalFields.js`).
  - Esfuerzo de la sesión: `rpeToSave` deja enteros 1–10, el resto es `null`. Tipo de salida: `runTypeToSave` deja un valor de `RUN_TYPES` solo en Running, el resto es `null`.
  - Ningún promedio cuenta un valor faltante.
  - Los workouts anteriores al 30-11-2026 pueden traer `fatigue: 5` o `duracion: 60` por defecto. No se distinguen ni se migraron.
- **Fechas futuras**: se ignoran en racha, progreso, running y la baja automática de pesos. Excepciones en la sección 24.
- **Números visibles**: todos pasan por `utils/format.js` (sección 22).
- **Layout (sin desbordes horizontales)**:
  - Ancho máximo 430 px (`max-w-mobile`), centrado. Lo respetan `Layout`, `BottomNav`, `Modal` y las barras fijas superiores (sin conexión y entrenamiento en curso: `left-0 right-0 mx-auto max-w-mobile`).
  - Márgenes laterales simétricos: el contenido va con `px-4` (o `px-6` en onboarding y login) y los campos usan `w-full` dentro de ese padding. `box-sizing: border-box` es global (`index.css`).
  - Avisos flotantes: `fixed inset-x-0 mx-auto w-fit max-w-[calc(100%-2rem)]`, con texto que puede partirse en varias líneas (nunca `left-1/2 -translate-x-1/2` con `nowrap`).
  - Filas flex con texto que escribe la persona (nombres propios, actividades, notas): el texto lleva `min-w-0 break-words` para que una palabra larga no estire la fila.
  - Inputs nativos en iOS (`index.css`): `date` y `time` con `appearance: none`, `display: block`, `min-width: 0`, `max-width: 100%` y `box-sizing: border-box`; texto interno centrado con `::-webkit-date-and-time-value`. Además necesitan alto explícito (`h-9`, `h-[3.25rem]`), porque iOS colapsa el campo vacío. `number` y `select` llevan `min-width: 0` y `max-width: 100%`.
  - Fecha de nacimiento: `components/ui/DateInput.jsx`. Arranca vacío con "Elegí tu fecha" (iOS no muestra el placeholder nativo). Al enfocarlo vacío precarga hace 30 años (`dateYearsAgo`) para que el selector no abra en hoy; si se cierra sin cambios, vuelve a quedar vacío. Los cambios por precarga llegan con `{ prefill: true }` y los errores se muestran solo después de que la persona elige una fecha.
  - No se usa `overflow-x: hidden` en `body` ni en contenedores generales para tapar desbordes.
- **Pruebas**: `npm test` (vitest, entorno Node, `vitest.config.js`). Hay tests para casi todos los `utils/*`.

---

## 2. Datos en Firestore

Rutas en `users/{uid}/…` (ver `CONTEXTO.md`). Todo pasa por `services/db.js`.

- **Workouts** (`workouts/{id}`):
  - ID generado en el cliente (`newWorkoutId`) y escrito con `setDoc`. Sin `id` se usa `addDoc`, que solo usa la importación de `ConfigPage`.
  - `createdAt` es `Timestamp.fromMillis(createdAtMs)`, el mismo valor en todos los reintentos.
  - La importación usa la medianoche local de la fecha.
  - Lectura: `getWorkoutsSnapshot(uid, limitN = null)` con `orderBy('date','desc')`, sin límite. Devuelve `{ workouts, fromCache }` y propaga errores.
- **Campos por tipo**:
  - `fuerza`: `exercises[{ exerciseId, name, muscle, originalMuscle, originalExerciseId?, unit, sets[{ reps, weight, isExtra? }] }]`, `durationSeconds | null`, `cinta | null` (`{ tipo, min, kmh, inclinacion }`), `regreso?`, `regresoPct?`. `isExtra` solo aparece en sesiones viejas; ya no se escribe.
  - `cardio`: `activity`, `durationSeconds`, `tiempo`, `distancia`, `paceSecondsPerKm`, `ritmo`, `runType`, `rpe`.
  - `clase`: `clase`, `duracion`, `rpe`.
  - Los workouts anteriores al 14-12-2026 no tienen `runType` ni `rpe`; se leen como `null`.
  - Comunes a todos: `type`, `date`, `fatigue`, `notes`, `deload` (= `settings.deloadActive` al guardar), `muscleGroups` (vacío salvo en fuerza; en fuerza, `workoutMuscleGroups`: músculos de los ejercicios sin "Movilidad") y `createdAt`.
- **`customExercises/{id}`**: `{ id: 'custom_' + Date.now(), name, muscle, group = muscle, level: 'C', equip: '', alt: '', custom: true }`. No tiene `pattern`, `unilateral` ni `unit`.
- **`customRoutines/{id}`**: ordenadas por `createdAt` desc. Al leerlas se normalizan los alias (sección 21).
- **`data/achievements`**: sin uso desde el 2026-12-14 (se eliminó el sistema de logros). Los documentos quedan en Firestore; la app no los lee ni los escribe.
- **`data/plan`**: `{ version: 2, respuestas, actualizadoEl }` (cuestionario, sección 25, `savePlanAnswers` con setDoc y merge); `getPlan` lee el documento. Las respuestas v1 se convierten al leer, sin migrar. Además `bloque` y `semanas` de "Mi semana" (sección 30, `savePlanSemanas` con `mergeFields`) e `inicio` (fecha de inicio del plan, sección 30; `savePlanAnswers` la escribe solo la primera vez y `savePlanInicio` la de un plan viejo, con `mergeFields: ['inicio']`). Los campos del plan de carrera eliminado el 17/12 (`estado`, `motorVersion`, `generadoEl`, `factibilidad`) pueden seguir en documentos viejos: no se leen ni se borran; un `semanas` viejo (lista) se ignora al leer y se reemplaza al escribir.
- **`data/settings`**: `{ deloadActive, restTimerSeconds, coverUrl }` (+ `deloadsCompleted` legacy, que ya no se escribe ni se lee). Si no existe se usa `DEFAULT_SETTINGS` (`utils/profileLoad.js`): `{ deloadActive: false, restTimerSeconds: 90, coverUrl: '' }`.
- **`data/profile`**: lo escriben `updateProfile` (solo los campos recibidos, `setDoc` merge) y `completeOnboarding`. Campos y lectores en `CONTEXTO.md`.
  - `inactividad = { motivo: 'enfermedad'|'lesion'|'estres'|'descanso'|'sin_respuesta', lastWorkoutDate, days, answeredAt }`.
  - `semanasJustificadas = { [lunes]: 'viaje'|'enfermedad'|'lesion'|'otro' }`, solo lectura.
  - `ultimoCorteVisto = 'YYYY-MM-DD'`.
- **`data/favorites` y `data/never`**: `{ ids }`. `getNeverList` y `toggleNever` se usan (`toggleNever` desde "Ejercicios que no hacés" del cuestionario del plan); `getFavorites` y `toggleFavorite` no tienen llamadores.
- **Legacy sin uso**: `intentions/*`, `tabataRecords/*`, `tabataSettings/*`, documentos `type: 'pausa'` o `'descanso'` y `profile.pausa`. No se borraron.
- **Reglas de Firestore**: no están en el repo; se gestionan en la consola del proyecto `my-workout-ro`. Hacen falta `create` y `update` sobre `workouts/*` (un reintento es un update) y escritura en `data/{docId}`.

---

## 3. Auth y carga del perfil

- **Auth**: `browserLocalPersistence`.
  - `user === undefined` significa indeterminado: pantalla de carga. A los 15 s pasa a `authTimedOut` con "Reintentar" y nunca se fuerza `null`.
  - `null` significa sin sesión: `AuthScreen`.
- **`profileStatus`** (`AuthContext`): `idle` | `loading` | `error` | `missing` | `ready`.
  - Orden de `screenFor` (`utils/profileLoad.js`): `session-timeout` → `loading` → `auth` → `profile-error` → `onboarding` → `app`.
- **`loadProfileState`**: lee perfil y settings con tope de 15 s (`PROFILE_LOAD_TIMEOUT_MS`). Resultado según lo que vuelve:
  - Inexistente y `fromCache`: `error`.
  - Inexistente confirmado por el servidor: `missing`, que lleva al onboarding.
  - Desde caché con `onboardingDone !== true`: `error`.
  - Cualquier otro caso: `ready`. Un perfil completo desde caché permite arrancar offline.
- **Concurrencia**: un contador (`seqRef`) descarta lecturas viejas. Un usuario nuevo resetea el perfil y pasa a `loading` en el mismo render; así nunca aparece el onboarding por un perfil todavía sin leer.
- **`updateProfile(data)`**: optimista (`setProfile` funcional) y después `saveUserProfile(uid, data)` con merge. Sin `catch` ni rollback (ver deuda).
- **`completeOnboarding(data)`**: relee el perfil. Si ya está completo, no escribe y lo adopta. Si no, escribe `{ ...data, onboardingDone: true }`. El onboarding (5 pasos, `BasicDataWizard`) le pasa solo `{ name, genero, fechaNacimiento, pesoKg, alturaCm }`.
- **Datos básicos** (`utils/basicProfile.js`), validados igual en el onboarding, la pantalla de datos faltantes y "Mis datos" de Configuración:

  | Campo | Regla | Se guarda como |
  |---|---|---|
  | `name` | no vacío (sin contar espacios) | texto recortado |
  | `genero` | `'femenino'` o `'masculino'` (`GENERO_VALUES`) | igual |
  | `fechaNacimiento` | fecha real `'YYYY-MM-DD'`, edad 13–100 (`AGE_MIN`, `AGE_MAX`) | igual |
  | `pesoKg` | número 30–250, hasta 1 decimal; acepta coma | número redondeado a 1 decimal |
  | `alturaCm` | entero 120–230 | número |

  - `calcAge(fecha, today)`: años cumplidos; resta uno si todavía no llegó el día y mes de este año (el 29/2 cumple el 1/3 en años no bisiestos). Fecha inválida o futura → `null`.
  - `missingBasicFields(profile)`: los campos de `BASIC_FIELDS` que no pasan su validación (ausente, fuera de rango o `genero: 'otro'`).
- **Pantalla de datos faltantes**: en `App.jsx`, después de `screenFor` y solo cuando da `app`. Si `missingBasicFields(profile)` no está vacío, muestra `MissingDataScreen` con esos campos y guarda con `updateProfile`. Como `updateProfile` es optimista, al guardar desaparece y no vuelve. `screenFor` y `loadProfileState` no cambiaron.
- **Valores por defecto** (los usuarios nuevos no tienen `nivel`, `diasSemana`, `objetivo` ni `lesiones`; el cuestionario del plan escribe solo `diasSemana` y `objetivo`, sección 25): `getWeeklyGoal` y la sugerencia diaria usan 3 días; `isBeginner(undefined)` = false. (`objetivo` ya no lo lee nada: el descanso depende del ejercicio, sección 28.) Cubierto por `profileDefaults.test.js`.
- **`textoGenero(genero, masc, fem, neutro)`**: `'masculino'` → masc, `'femenino'` → fem; `'otro'` (perfiles viejos) o sin dato → neutro (o masc si no se pasa). HeroPortada: "¡Bienvenido/a, N!" y "¡Hola, N!" con `'otro'`.

---

## 4. Historial: guardado, sincronización y lectura

Archivos: `context/WorkoutsContext.jsx` (estado único), `utils/workoutSave.js`, `utils/draftQueue.js`, `utils/workoutCache.js`, `utils/withTimeout.js`.

- **Guardar** (`saveWorkoutWithFallback`):
  1. Genera el ID y `createdAtMs`.
  2. Con `navigator.onLine`, intenta `setDoc` con tope de 8 s (`SAVE_TIMEOUT_MS`).
  3. Si no confirma o no hay red: `saveDraft` con el mismo ID (`_draftId`, `_pendingSync: true`, `_draftCreatedAt`) y devuelve `{ pending: true }`. El resumen dice "Guardado en tu dispositivo…".
  4. Si había conexión pero no confirmó, reintenta a los 20 s.
  5. Si ni el borrador local se puede escribir, se lanza `draft-storage-failed`: el wizard no se cierra y muestra "Reintentar".
- **Sincronizar** (`syncDrafts`): sube cada borrador con `setDoc` y su `_draftId` (tope de 15 s cada uno, `SYNC_WRITE_TIMEOUT_MS`) y lo saca de la cola solo si se confirmó.
  - Candado: una promesa por usuario (`inFlight`).
  - Se dispara al abrir, con `online`, con `visibilitychange`, después de cada guardado y a los 20 s de un guardado no confirmado.
- **Leer** (`loadWorkoutsSafely`): no toca caché ni estado si la lectura falla, tarda más de 30 s (`LOAD_TIMEOUT_MS`) o vuelve vacía desde el caché de Firestore cuando ya hay historial. Marca `loadError`.
  - El contador `loadSeq` descarta respuestas viejas.
  - `refresh()` lee como máximo una vez por minuto (`REFRESH_MIN_INTERVAL_MS = 60000`). Inicio lo llama al volver a primer plano y al cambiar el día (chequeo cada 60 s).
  - `forceReload()` relee al instante (importación en Configuración).
- **Componer la lista** (`composeWorkoutList`): borradores pendientes + `recent` (subidos en esta sesión que el servidor todavía no devolvió) + servidor, deduplicado por ID y ordenado con `compareWorkoutsDesc` (sección 1). Los workouts de `recent` llevan `createdAt` en ms (el mismo `createdAtMs` que se escribió, también al sincronizar un borrador) para ordenarse contra los del servidor del mismo día. `reconcileWithServer` limpia `recent`.
- **Caché** (`workouts_cache_{uid}`): servidor + recientes, sin borradores. `writeWorkoutCache` nunca lanza: si no entra, recorta a 300, luego a 100 y si no, borra la clave (`FALLBACK_SIZES`).
- **Cambio de usuario**: invalida las lecturas en vuelo y limpia `recent`.
- **Alias**: `WorkoutsContext` entrega `workouts` ya normalizados (sección 21).
- **Indicador "pendiente"**: `CloudUpload` gris en las vistas que listan workouts, si `_pendingSync`.

---

## 5. Entrenamiento en curso

`context/WorkoutDraftContext.jsx` + `utils/draftResolution.js`.

- **Local**: `workout_in_progress_{uid}` (`localStorage`).
  - `startedAt` y `startedDate` se fijan al crear el borrador y no cambian después; `updatedAt` cambia en cada `setDraft`.
  - Guarda `step`, `type`, `detail` (con flags de UI), `fatigue`, `notes`, `date`, `durationMin` y `durationTouched`.
- **Nube**: `data/workoutInProgress`, con debounce de 5 s (`CLOUD_DEBOUNCE_MS`). Se guarda de inmediato con `visibilitychange: hidden` y `pagehide`. Los errores de red se tragan.
- **Al abrir Inicio** (`resolveDraft`):
  - `pickNewerDraft(local, cloud)` elige por `updatedAt`.
  - `isDraftExpired`: borra sin preguntar si `updatedAt` tiene 7 días o más (`MAX_DRAFT_AGE_MS`).
  - `draftHasRealContent`: fuerza con al menos 1 ejercicio, o cardio/clase con algún dato. Si lo tiene, muestra el aviso "¿Continuás donde lo dejaste?" debajo del saludo del Inicio (ya no es un modal ni pasa por la cola de avisos), con Continuar y Descartar.
- **`clearDraft()`** (borra local y nube) se llama:
  - al guardar;
  - al cancelar;
  - al volver al paso 0;
  - al cerrar sesión;
  - al tocar "Descartar".
- **No confundir** con `workout_draft_{uid}` (cola offline de workouts ya terminados, sección 4).

---

## 6. Registro de fuerza: precarga y serie de progreso

`components/registro/FuerzaFlow.jsx`, `utils/progressSet.js`, `utils/exerciseUnit.js`.

- **`buildEntry(ex)`**: es el único punto que arma un ejercicio con series. Lo usan `addExercise`, `loadRoutine`, `useGeneratedRoutine`, `swapToAlt`, `replaceWithExercise` y `pendingGeneratedIds`.
  - **Sin historial**: 3 series de 10 reps (nivel A/B) o 12 (C/D), o de 30 s (`DEFAULT_SECS`) si `unit === 'secs'`. Peso vacío.
  - **Con historial**: la última sesión real TAL CUAL —mismas series, pesos y reps— (`getLastWeightsForExercise` → `exerciseSessions`: fecha y, a igual fecha, momento de creación), pasada por `selectPreloadSets`.
- **`selectPreloadSets`**: devuelve todas las series de la última sesión. Las sesiones viejas con series `isExtra` (la fila de progreso que se agregaba antes) se precargan completas: la marca se ignora y se quita. Ejemplo: 17×12 / 23×10 / 23×10 / 25×8 (extra) → las 4 series.
- **Nada modifica la precarga**: ni la descarga, ni el modo regreso, ni la fatiga. Única excepción: la baja automática después de un parate de 15+ días sin fuerza (sección 9).
- **Unidad** (`getExerciseUnit`): busca en este orden y no detecta por substring del nombre:
  1. `unit` del registro;
  2. catálogo por id;
  3. catálogo por nombre exacto, actual o anterior (sección 35);
  4. `'reps'`.
  - En `'secs'`: la columna dice "Seg", el peso es opcional y los segundos se guardan en `sets[].reps`.
  - Una alternativa `alt-…` que no está en el catálogo hereda la unidad del ejercicio original.
- **Serie de progreso (serie verde)**: la sugerencia se aplica SOBRE UNA SERIE QUE YA EXISTE; nunca se agrega una fila.
  - Cuando `getProgressionAdvice().suggest` trae `setIndex` (sección 7), `ExerciseCard` marca al montar esa serie de la precarga: `_progress = { weight, reps }` (las opciones, con `progressOptionsForSet` sobre los valores precargados) y `progressMarked: true` en el ejercicio. Una sola por ejercicio.
  - La serie se muestra en verde con los botones de las opciones que existan ("+ peso", "+ reps" o "+ seg").
  - **Tocar una opción** aplica sus valores a esa serie (`_opt` = la elegida; sigue en verde). **Editarla a mano** también vale.
  - **Sin tocarla**, la serie queda (y se guarda) con los valores precargados.
  - **Borrarla** la borra como a cualquier otra. `progressMarked` evita que la sugerencia pase a otra serie en esa sesión.
  - **Opciones** (`buildProgressOptions` / `progressOptionsForSet`, en `utils/progression.js`, reexportadas por `utils/progressSet.js`), calculadas desde la serie que recibe la sugerencia:
    - **+ peso**: `getNextWeight(peso de la serie)`; en modo regreso con regla relajada, `min(preGapLevel, max(siguiente, floorWeight(peso×1.10)))`. Reps = `clamp(Epley, repsMin, reps de la serie)`. Solo si el peso es estrictamente mayor (> 0).
    - **Escalera**: "+ peso" = el peso de la serie siguiente (W') con las reps más bajas de las series con W'.
    - **+ reps**: el mismo peso exacto y reps + 2 (`REPS_STEP`). No se ofrece si pasa de `REPS_CAP = 25`.
    - **En `'secs'`**: "+ seg" = mismo peso y +5 s (`SECS_STEP`); "+ peso" = peso mayor con `min(30, segundos)`.
    - **Peso corporal**: solo "+ reps".
  - **Regla no negociable**: nunca se sugiere un peso menor al de la serie que se progresa (en series fijas y escaleras, tampoco menor al de la serie anterior).
  - **Opción por defecto** (`defaultKey`): "+ peso" si `suggestType` es `'weight'` o `'weight_secs'`; si no, "+ reps"; si la elegida no es válida, la otra.
  - **"+ Serie"** (`addCommonSet`): agrega una serie común, copia de la última (mismo peso y reps), sin verde y sin `isExtra`.
- **Flags**:
  - Ya no se escribe `isExtra` (`cleanSetsForSave` lo quita). Las sesiones viejas que lo tienen se leen igual y se precargan completas.
  - `_progress`, `_opt`, `_suggested` y `_pending` (legacy) por serie, y `progressMarked` y `suggestionDismissed` (legacy) por ejercicio, son de UI: viven en el borrador y `stripSuggestedFlags` (`WorkoutWizard`) los quita al guardar; también garantiza `unit`. Las filas `_pending` de borradores viejos se descartan al guardar.
- **Líneas informativas** de `ExerciseCard`:
  - Sin historial: "💡 Primera vez…".
  - Modo regreso: "🔁 Volviendo a tu nivel (X kg)".
  - Sin sugerencia: "Objetivo: N reps por serie" (doble progresión) o "Objetivo: 6 reps en las series de 25 kg" (escalera: `repsMin` y `ladderWeight`).
  - Sugerencia sin opciones válidas: "✓ Mantené el peso, vas bien."
  - No hay aviso de lesión: `lesiones` / `lesionesYes` quedan en perfiles viejos y no los lee ni los escribe nada (`utils/lesiones.js` se eliminó el 17/12).
- **Descanso** y **pares**: sección 28 (`utils/superseries.js`). Duración `exData.restSecs ?? descansoPorDefecto(...)`.

- **Modos de carga**:
  - Pre-armada: builtin o propia.
  - Libre: `intercalateExercises` alterna inferior/superior por nivel y deja el core al final.
  - Generador inline: sección 14.
- **Alternativa**: toggle original ↔ alt con `originalExerciseId`; se busca el alt por nombre en el catálogo.
- **Cambiar**: filtra por `originalMuscle ?? muscle`.
- **Ejercicio propio**: `custom_${Date.now()}`, nivel C. Al montarse, FuerzaFlow solo **lee** los propios (`getCustomExercises`, con `.catch`: sin conexión sigue con la lista vacía) y nunca borra ninguno (`FuerzaFlow.test.js`).
- **Cronómetro de sesión**: `workout_start_ts` arranca con el primer ejercicio o con "Continuar". Header `sticky`; `Layout` usa `overflow-clip` en `/registro`.

---

## 7. Pesos y doble progresión

`utils/weights.js`, `utils/progression.js`.

- **Sin progresión en pliometría y movilidad**: `getProgressionAdvice` devuelve `{ hasHistory, suggest: false, noProgression: true }` si `hasProgression({ exerciseId, name })` es false (`resolveExerciseTipo`: campo propio, catálogo por id o por nombre exacto; por defecto 'fuerza'). FuerzaFlow no marca ninguna serie verde ni muestra "Objetivo…", "Mantené el peso…" ni el aviso de primera vez; "+ Serie" copia la última serie como en cualquier ejercicio. La precarga desde el historial (`buildEntry`) es la misma.
- **`STANDARD_WEIGHTS`** = `[1, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 9, 10, 12, 12.5, 14, 15, 16, 17.5, 18, 20, 22, 24, 25]`.
- **`getEquipCategory(equip)`**: devuelve `'bodyweight' | 'barra' | 'maquina' | 'libre'`. Usa una tabla de valores reales y, si no encuentra, un fallback por palabra clave (máquina/polea → maquina, "sin equipamiento" → bodyweight, `=== 'barra'` → barra, resto → libre).
- **`getLearnedWeights(exerciseId)`** (useWorkouts): pesos distintos > 0 usados en todo el historial, ordenados ascendente.
- **`getNextWeight(current, learned, cat)`**:
  1. Pool = aprendidos ∪ `STANDARD_WEIGHTS` (los estándar solo si `current ≤ 25`).
  2. Devuelve el menor candidato `> current` y `≤ max(current×1.25, current+2.5)`.
  3. Si no hay, usa `current + getTypicalStep(...)`: moda de las diferencias entre aprendidos consecutivos ≥ 50 % del actual, con ≥ 3 valores; en empate, la menor.
  4. Si tampoco, +5 para `maquina` y +2.5 para el resto.
- **`floorWeight(target, learned)`**: pool = aprendidos ∪ estándar. Devuelve el mayor `≤ target` si es `≥ target×0.85`; si no, `floor(target/2.5)×2.5`, con mínimo 1.
- **`applyDeloadMultiplier(w, learned)`** = `floorWeight(w×0.65, learned)`.
- **`REP_RANGES`**: A/B 6–10, C/D 10–15. `repsThreshold = max`, `repsMin = min`.
- **Epley**: `estimateRepsAtWeight(pw, pr, nw) = floor(30×(pw×(1+pr/30)/nw − 1) + 1e-9)`.
- **`getProgressionAdvice(...)`** mira las 2 últimas sesiones reales del ejercicio (las 2 primeras de `getLastWeightsForExercise`; con dos sesiones el mismo día, la creada después es la última). La sugerencia se aplica sobre una serie de la última sesión, que es la precarga (sección 6): nunca agrega una serie.
  1. **Series de aproximación** (`workingSetsStart`): en cada sesión, las series del PRINCIPIO con peso ≤ 80 % (`APPROACH_RATIO`) del más alto de esa sesión. No cuentan para el progreso ni reciben sugerencia; el resto son las **series de trabajo**. Ej.: 17·23·23 → aproximación 17, trabajo 23·23. Sin peso cargado no hay aproximación.
  2. **Forma de las series de trabajo** (`workingPattern`): `'fixed'` (todas con el mismo peso), `'ladder'` (de menor a mayor y la más pesada no está en todas) o `'mixed'` (cualquier otra, p. ej. 25·23·21).
  3. **Escalera en curso** (`'ladder'`, W' = el peso más alto): si en la última sesión TODAS las series con W' llegaron al mínimo del rango (`repsMin`: 6 en A/B, 10 en C/D), se sugiere subir a W' la ÚLTIMA serie de trabajo que todavía tiene menos peso, con las reps más bajas de las series con W'. Alcanza 1 sesión (también fuera del modo regreso). Si no llegaron, no hay sugerencia (`ladderWeight` y `repsMin` arman el "Objetivo"). Ej.: 23·23·25 con 25×6 → la 2ª pasa a 25×6; 23·25·25 → la 1ª; con 25×5 → nada.
  4. **Doble progresión** (`'fixed'` y `'mixed'`): `currentWeight` = peso promedio de las series de trabajo de la última sesión; `nextWeight = getNextWeight(currentWeight)`.
     - **`getJumpRepBonus(cur, next)`**: salto ≤ 15 % → +0; ≤ 25 % → +2; mayor → +4. Devuelve 0 si algún peso es 0.
     - `effectiveThreshold = repsThreshold + jumpBonus`. Sugiere si en las **2** últimas sesiones el promedio de reps de las series de trabajo llegó a `effectiveThreshold` con el mismo peso (diferencia < 0,5 kg). Modo regreso: alcanza la última sesión, sin bono (sección 8).
     - La sugerencia va en la ÚLTIMA serie de trabajo. Cuando una escalera completa W' en todas las series, vuelve esta regla (hacen falta 2 sesiones con todas en W').
     - **Peso corporal** (`bodyweight` y peso 0): `suggestType: 'reps'` ("+ reps" sobre la última serie).
  5. **`'secs'`**: sin `REP_RANGES`, bono ni Epley; promedios sobre las series de trabajo; la sugerencia va en la última serie.
     - Por defecto `suggestType: 'secs'`, `addSecs: 5`.
     - Con peso y promedio ≥ 60 s (`SECS_WEIGHT_TARGET`) en las 2 últimas sesiones al mismo peso: `'weight_secs'`, siguiente peso y `resetSecs: 30` (`SECS_RESET`).
     - Sin peso, nunca sugiere subir peso.
     - Con una sola sesión ya sugiere +5 s; si la última tuvo 0 s, no sugiere nada.
  6. **Series sin orden** (`'mixed'`, p. ej. 25·23·21): en `progressOptionsForSet`, "+ peso" sube la serie al menos hasta el peso de la serie de trabajo anterior (21 → 23, aunque `getNextWeight(21)` dé menos), con reps por Epley entre `repsMin` y las de la serie. Nunca por debajo de la anterior.
  7. **Freno por esfuerzo**: noveno parámetro `opciones = { ultimoEsfuerzo }`, con `esfuerzoUltimaFuerza(workouts, today)` (la última sesión de fuerza real hasta hoy, cualquier ejercicio: `readEsfuerzo` = `rpe` y, si no hay, `fatigue`). Si es ≥ 9 (`FRENO_ESFUERZO`, `hayFreno`): sin "+ peso" (`options.weight = null`, `defaultKey` 'reps' o null), `suggestType` 'weight' → 'reps' y 'weight_secs' → 'secs' (`addSecs: 5`), sin `newWeight`; `freno: true` y `frenado: true` si había "+ peso" para ofrecer. `progressOptionsForSet` respeta `advice.freno` (la serie verde del registro tampoco ofrece "+ peso"). `ExerciseCard` muestra `TEXTO_FRENO` ("Tu última sesión fue muy exigente: hoy sumá repeticiones") cuando `frenado`. Con 8 o sin dato no frena. FuerzaFlow calcula `ultimoEsfuerzo` una vez por render.
  - Expone `hasHistory`, `suggest`, `suggestType`, `pattern`, `workingStart`, `newWeight`, `effectiveThreshold`, `jumpBonus`, `nextWeight`, `repsMin`, `repsThreshold`, `ladderWeight`, `returnActive`, `preGapLevel`, `useReturnRule`, y además **`setIndex`** (a qué serie de la precarga se aplica; null si no hay opción válida) y **`options`** (`{ weight, reps, defaultKey }`, los valores de cada opción).
  - **Listos para subir** (`utils/listosParaSubir.js`, `listosParaSubir({ ids, workouts, today, profile })` → `{ [exerciseId]: kg }`): para cada id, `getProgressionAdvice` con las últimas 5 sesiones hasta hoy, los pesos aprendidos, el modo regreso (`getReturnState` + `profile.inactividad`) y el freno; entra si `suggest` y `suggestType` es 'weight' / 'weight_secs' con `options.weight`, con ese peso. Vacío si `bajaPorParate` está activa. Se calcula al mostrar: Mi semana (ids de los días de gimnasio de la semana guardada → `SemanaLista subir`, "Podés subir a X kg" al lado del ejercicio, no en un día hecho) y `estadoHoy({ ..., profile })` (`subirPeso` en 'gimnasio' y 'pendiente' → `HoyCard`: `textoSubirHoy(n)` = "Hoy podés subir peso en N ejercicios"). No se guarda en `data/plan`: depende del historial.
  - Tests: `utils/esfuerzoFuerza.test.js` (esfuerzo en fuerza, fatigue vieja, freno con 9 y 10 y sin freno con 8, 25·23·21, listos para subir), `utils/progression.test.js` (aproximación, escalera, doble progresión, bono, regreso, peso corporal, segundos, "+ Serie" y la regla de no bajar el peso), `utils/progressSet.test.js` y `components/registro/FuerzaFlow.test.js` (serie verde sin filas nuevas).

---

## 8. Modo regreso (por ejercicio)

`utils/reentry.js` → `getReturnState(exerciseSessions, today, inactividad)`. Es un detector y no toca la precarga. Ordena las sesiones con `compareWorkoutsDesc` (sección 1).

- **Detección**:
  1. Ordena las sesiones por fecha desc y busca el gap más reciente de **14 días o más** entre sesiones consecutivas.
  2. Hace falta al menos una sesión posterior al gap.
  3. `preGapLevel` = el mayor peso de la última serie en la sesión justo antes del gap y hasta 2 sesiones anteriores.
- **Activo**: si `preGapLevel > 0` y el peso máximo de la última sesión es `< preGapLevel`. Se desactiva solo al alcanzarlo.
- **`motivo`**: el de `profile.inactividad`, solo si su fecha cae dentro del parate.
- **Efecto en `getProgressionAdvice`**, si el motivo **no** es enfermedad o lesión:
  - alcanza con **1** sesión en el umbral;
  - `jumpBonus = 0`;
  - `newWeight = min(preGapLevel, max(getNextWeight(cur), floorWeight(cur×1.10)))`.
- **Con enfermedad o lesión**: rige la regla normal de 2 sesiones (con bono). Igual muestra la línea "Volviendo a tu nivel".
- **`'secs'`**: no usa la regla de 1 sesión; solo topa el peso en `preGapLevel`.

---

## 9. Baja automática de pesos después de un parate

`utils/returnRoutine.js` (`bajaPorParate`, `textoBaja`, `reduceWeight`), aplicada en `FuerzaFlow.buildEntry`. Reemplaza a la Rutina de regreso (full body sugerido en el Inicio), eliminada el 17/12 junto con su tarjeta, "Hoy no" y `detail.regreso`.

- **Disparo** (`getReturnTrigger`): pasaron `RETURN_MIN_DAYS = 15` días o más desde el último workout `type === 'fuerza'` (de cualquier ejercicio), ignorando fechas futuras. Cardio, clase y tabata no cuentan. Sin ningún workout de fuerza, no se dispara.
  - Un ejercicio que no se hace hace un mes NO baja si hubo otra sesión de fuerza en los últimos 14 días: el parate es de la fuerza, no del ejercicio.
- **Porcentaje** (`getReturnReductionPct`, el mismo de la rutina de regreso):

  | Días desde el último fuerza | Base |
  |---|---|
  | 15–28 | 10 % |
  | 29–56 | 15 % |
  | 57 o más | 20 % |

  - +5 si `nivel` empieza con "principiante" (`isBeginner`).
  - +5 si `inactividad.motivo` es enfermedad o lesión y `inactividad.lastWorkoutDate >= lastStrengthDate`.
  - Máximo 30 %.
- **Aplicación**: `bajaPorParate({ workouts, today, profile })` → `{ days, pct, lastStrengthDate }` o `null`. `buildEntry` = `buildEntryBase` (la precarga de siempre) y, con baja, cada serie pasa por `reduceWeight` = `min(w, floorWeight(w×(1−pct/100)))`. Series y reps no cambian; peso vacío o 0 queda igual. Vale para todo lo que se arma con `buildEntry`: sesión del plan, generador (`pendingGeneratedIds`), pre-armadas, "Agregar ejercicio" y "Cambiar".
- **Cartel** arriba del registro (`role="status"`): "🔁 Volvés después de N días: bajamos los pesos un X %". Los pesos se editan como siempre.
- **Solo la primera sesión**: al guardarla, el último fuerza pasa a ser de hoy y la siguiente ya no baja.
- **Independiente** del modo regreso de la progresión (sección 8, `getReturnState`) y del aviso de inactividad (sección 10), que no cambian.
- Los workouts viejos pueden tener `regreso: true, regresoPct` (ya no se escriben).

---

## 10. Aviso de inactividad

`computeInactivityInfo` en `Inicio.jsx`, `utils/inactivity.js`.

- **Cuándo aparece**: hay workouts reales y `daysSince(lastRealDate) ≥ 14` (`INACTIVITY_THRESHOLD_DAYS`).
  - `lastRealDate` = la fecha máxima, calculada con `reduce`.
  - No se repite si `profile.inactividad.lastWorkoutDate === lastRealDate`: una vez por parate.
- **Modal**: "Hace N días que no entrenás. ¿Qué pasó?" con 🤒 Enfermedad, 🤕 Lesión, 😮‍💨 Estrés, 🏖️ Descanso.
  - Lesión muestra antes un aviso de consultar a un profesional.
  - Cerrar sin elegir guarda `'sin_respuesta'`.
  - Guarda `{ motivo, lastWorkoutDate, days, answeredAt }` con `updateProfile`.
- **Alcance**: solo informativo. No toca la racha. El motivo lo leen el modo regreso y la baja automática de pesos.

---

## 11. Semana de descarga

- **Activación**: 100 % manual, en Configuración (`settings.deloadActive`). Activarla o desactivarla solo cambia ese campo.
- **Cuándo se sugiere**: `getFatigueStatus(workouts).high` (sección 18), mostrado en Configuración, Progreso (BodyBlock) y `useDeload.shouldSuggestDeload`.
- **Efecto**: no cambia precargas. Muestra un banner en Inicio y, en cada `ExerciseCard`, "Semana de descarga: probá con ~X kg" = `applyDeloadMultiplier(peso máximo precargado)`. Clase muestra un aviso (Cardio no).
- **Workouts guardados**: llevan `deload: true` y la tarjeta Fuerza de Progreso no los compara.

---

## 12. Duración de la sesión de fuerza

`utils/sessionDuration.js` y el paso de guardado de `WorkoutWizard`.

- **Precarga** (`getDurationPreload`): el campo "Duración (min)" se precarga con `round(segundos/60)` del cronómetro solo si se cumple todo esto:
  - el cronómetro marca entre 5 min y 4 h, ambos incluidos (`MIN_PRELOAD_SECONDS`, `MAX_PRELOAD_SECONDS`);
  - el inicio no es futuro;
  - la fecha del workout es hoy.

  No se vuelve a pisar si el usuario ya tocó el campo (`durationTouched`).
- **Guardado** (`durationSecondsFromMinutes`): `round(min×60)`. Da `null` si el campo está vacío, no es numérico, es ≤ 0 o supera 1440 min (`MAX_DURATION_MIN`). La clave se escribe siempre.
- **Lectura** (`getSessionDurationSeconds`): devuelve > 0 o `null`. Sin duración el workout no suma tiempo. No hubo migración.

---

## 13. Cardio y clase

`components/registro/CardioFlow.jsx`, `ClaseFlow.jsx`, `RpeInput.jsx`, `utils/cardio.js`, `utils/optionalFields.js`.

- **Cardio, carga de datos**:
  - Actividades (`ACTIVITIES`): Running, Caminata, Rollers, Trekking, Bici, Tenis, o "otra" con texto libre.
  - Tiempo en h : m : s; minutos y segundos limitados a 0–59. Distancia en km.
  - Ritmo en vivo (`formatPace(computePace(...))`). Para Bici, velocidad `computeSpeedKmh`.
- **Cardio, al guardar**:
  - `durationSeconds = toSeconds(h,m,s)` o `null`.
  - `tiempo = round(seg/60)`.
  - `paceSecondsPerKm` y `ritmo` ('m:ss') solo si el ritmo es ≤ 3600 s/km; si no, `null`.
- **Compatibilidad**: los cardios viejos se leen con `getEffectiveDurationSeconds` (`durationSeconds` o `tiempo×60`) y `getEffectivePaceSecondsPerKm`.
- **Tipo de salida** (`runType`, solo Running, opcional): chips con el estilo del selector de actividades, en el paso de detalle. Tocar el elegido lo quita.

  | Valor | Etiqueta |
  |---|---|
  | `suave` | Rodaje suave |
  | `larga` | Salida larga |
  | `regenerativo` | Regenerativo |
  | `tempo` | Tempo / umbral |
  | `intervalos` | Intervalos |
  | `ritmo_carrera` | Ritmo de carrera |
  | `competencia` | Carrera / competencia |

  Al guardar, `runTypeToSave(detail.runType, detail.activity)`: si la actividad no es Running (aunque el borrador haya quedado con un valor), `null`.
- **Esfuerzo de la sesión** (`rpe`, opcional): en cardio y clase, `RpeInput` en el paso de detalle; en fuerza, en el paso final en lugar de `FatigueInput` (`detail.rpe`, así viaja en el borrador). Mismo componente y textos, mismo estilo que `FatigueInput` (botones 1–10, "Sin marcar", "Quitar marca"). Guía según el valor (`rpeGuide`): 1-2 Muy fácil · 3-4 Fácil: podés hablar en frases completas · 5-7 Moderado a exigente: hablás con frases cortas · 8-9 Muy duro: solo palabras sueltas · 10 Máximo. Al guardar, `rpeToSave` (entero 1–10 o `null`).
- **`rpe` y `fatigue`**: `fatigue` ("Cansancio general", `FatigueInput`, paso final) se sigue pidiendo en cardio y clase; en fuerza ya no (se guarda `null`, salvo un borrador viejo que lo traiga). Para los cálculos, `readEsfuerzo(w)` (optionalFields) / `esfuerzoDe(w)` (progressStats) = `rpe` y, si no hay, `fatigue`: así los workouts viejos se siguen leyendo. Lo usan `getFatigueStatus`, el esfuerzo de `progressView` (promedios, informe del mes), el resumen semanal del Inicio ("Esfuerzo promedio"), `getLastFatigueForExercise` y el freno de la progresión. Los textos de Configuración e Inicio dicen "esfuerzo" en lugar de "cansancio".
- **Guardado**: `sessionExtrasToSave(type, detail)` → cardio `{ runType, rpe }`, clase y fuerza `{ rpe }`. Los dos viven en `detail`, así que el borrador en curso (`WorkoutDraftContext`) los guarda y restaura con el resto del detalle.
- **Lectura**: `readRunType(w)` y `readRpe(w)` devuelven `null` en workouts viejos o con valores inválidos. Se muestran solo si existen: Historial (`MonthCalendar`), detalle del día en Inicio (`WeekCalendar`) y resumen post-guardado (`WorkoutSummary`): el tipo de salida junto al cardio y "Esfuerzo N/10". No hay edición de workouts guardados (sección 23).
- **Clase**: `CLASES` = Strong, HIIT, Funcional, Hyrox, Crossfit, u "otra" con texto libre. `duracion` en minutos o `null`.
- **Helpers**:
  - `formatDuration`: "h:mm:ss" o "mm:ss".
  - `formatPace`: "m:ss /km"; "—" si no hay dato o supera 60 min/km.
  - `computeSpeedKmh`: "xx,x".

---

## 14. Generador de rutinas

`utils/routineGenerator.js`. Lo usan `GeneradorTab`, el modo Generador de `FuerzaFlow` y las rutinas del plan.

`generateRoutine({ muscles, blocks?, count, equip, workouts, regenerate, neverIds?, patternsByMuscle?, referenceDate?, evitarEspalda? })`. `generateRoutineDetailed` agrega `{ requested, entries }` y `routineNotices(result, equip)` arma los avisos.

- **Solo fuerza**: el pool del generador, de los bloques y de ✨ Sugerencia es `exercises.filter(isStrengthExercise)` (`getExerciseTipo(ex) === 'fuerza'`, `utils/exerciseTipo.js`). Pliometría y movilidad nunca salen. `generateRoutineDetailed` y `suggestNextExercise` descartan el músculo "Movilidad" (`isTrainedMuscle`); el selector del Generador usa `STRENGTH_MUSCLE_GROUPS`. Tests: `exerciseTipoRoutines.test.js`.
- **Etiquetas del catálogo**: `pattern` (25 valores: 23 de fuerza más `salto` y `movilidad`), `unilateral` y `level` (A compuesto pesado, B compuesto secundario, C aislado, D core).
  - `PATTERN_REGION`: inferior, superior o core; `salto` → inferior, `movilidad` → movilidad.
  - `PATTERN_ZONE`: rodilla, posterior, abductores, aductores, gemelos, empuje, tracción o core; `salto` → pliometria, `movilidad` → movilidad. Los dos patrones nuevos solo existen para que todo patrón tenga región y zona: no los usa ningún generador.
- **Filtro de espalda** (`evitarEspalda`, `excludedIds`): con `true`, los ejercicios con `cargaLumbar` (`CARGA_LUMBAR_IDS`: los 6 de la sección 36) se suman a los excluidos, junto con `neverIds`. `GeneradorTab` y `FuerzaFlow` (generador inline y ✨ Sugerencia) lo toman de `normalizeRespuestas(plan.respuestas).evitar.espalda` (`usePlan`; acepta respuestas v1). La lista `never` se respeta como antes: la pasan la rutina de regreso y la sugerencia diaria; estas dos pantallas no la pasan.
- **`historyScore`**: sesiones de fuerza con ese ejercicio en los 56 días anteriores a `referenceDate` (por defecto, hoy).
- **Reparto de `count`**: `floor(count/bloques)` a cada bloque y el resto, de a 1, a los primeros. Los grupos van antes que los músculos sueltos. Un pool agotado deja la cuota incompleta y no se redistribuye.
- **Músculo suelto**:
  - **Principal**: nivel A (si no hay, B) con `pattern` nuevo, el de mayor `historyScore`. Sigue el historial incluso al regenerar.
  - **Accesorios**: B → C → A → D con `pattern` nuevo; con `regenerate`, al azar.
  - Si no queda un patrón nuevo, se permite repetir. Nunca se repite un `id`.
  - Sin A/B (Core & Estabilidad, o "Solo básico"), se arma solo con accesorios.
- **Grupos** (`MUSCLE_BLOCKS`), plantillas de 6 huecos en orden:

  | Grupo | Huecos |
  |---|---|
  | Piernas | sentadilla (Cuádriceps) → bisagra (Isquios/Glúteos) → empuje_cadera (Glúteos) → zancada → curl_femoral/extension_rodilla → abduccion/aduccion/gemelos |
  | Tracción | traccion_vertical → traccion_horizontal → biceps → traccion_horizontal → deltoides_posterior → biceps |
  | Empuje | empuje_horizontal → empuje_vertical → triceps → aperturas → elevacion_lateral → triceps |
  | Brazos | empuje_vertical → biceps → triceps → elevacion_lateral → biceps → triceps |

  - `pickForBlock`: los primeros *k* huecos que se puedan cubrir, con el mejor nivel A → B → C → D y luego mayor `historyScore`. Un hueco sin candidatos se salta; si se piden más ejercicios que huecos, recorre la plantilla otra vez.
  - Al regenerar, los huecos 1 y 2 siguen el historial y el resto se sortea.
  - `repairBlockPicks`: si el conjunto no admite un orden válido, cambia un accesorio del mismo hueco.
- **Orden** (`orderRoutine`):
  - Tiers: A = 0, B = 1, C/D = 2, core = 3 (siempre al final, como segmento aparte).
  - Reglas duras (`hardRulesOk`, también las usa ✨ Sugerencia): distinto `pattern` entre ejercicios consecutivos, nunca dos con `cargaEspaldaBaja` seguidos y nunca dos unilaterales de región inferior seguidos. `repairBlockPicks` y el backtracking las tienen en cuenta.
  - Reglas blandas, en este orden, solo a igual tier: alternar `PATTERN_ZONE`; después, el mismo equipamiento que el ejercicio anterior (`sameEquip`: `equip` sin mayúsculas, acentos ni espacios de más; vacío nunca coincide), para no cambiar de lugar en el gimnasio; después, el orden de músculos elegido.
  - Usa backtracking. Si no existe un orden válido (músculos con un solo patrón: Abductores, Gemelos, Tríceps, Bíceps), ordena por prioridad sin garantía.
- **Equipamiento**:
  - `Gym completo` (en pantalla "Máquinas"; `EQUIP_OPTIONS` mapea valor ↔ etiqueta): todo el catálogo.
  - `Solo básico` (`isBasicEquip`): `equip` normalizado (minúsculas, sin acentos), comparado por palabra en singular y plural. Palabras básicas: `sin` (cualquier "Sin ..."), `mancuerna`, `banda`, `tobillera`, `banco`, `step`, `escalón`, `cajón`, `kettlebell`, `fitball` y `pared`. "Banco romano" no es básico.
    - Opciones separadas por "/" o ",": pasa si al menos una es básica ("Barra/Mancuerna").
    - Partes unidas con "+" dentro de una opción: la opción es básica solo si todas sus partes lo son. "Banco + Mancuernas" y "Cajón / Cajón + Mancuernas" sí; "Banco + Barra" y "Barra + soporte landmine" no.
    - Pasan 70 de los 92 de fuerza. Quedan fuera Press de Banca, Hiperextensiones, Landmine RDL y todo lo de barra, polea y máquina (y Disco, Soga, Rueda abdominal).
  - No se usa `profile.equipamiento`.
- **UI** (las dos pantallas iguales):
  - Valores por defecto: cantidad 4 y "Máquinas" (`'Gym completo'`).
  - Grupos multi-selección; un grupo deshabilita los chips de sus músculos.
  - Cantidad 3–6 sin grupos (`GENERATOR_MAX_COUNT`) y 3–8 con grupos; al quitar el último grupo, 7 u 8 pasa a 6.
  - Nombre: `nombreSesion(ejercicios generados)` (sección 20). Reemplaza a "Generada: " + los 2 primeros bloques (`generatorRoutineName`, borrado). Pre-armadas y rutinas guardadas con nombre no cambian.
  - **Avisos**: "Con Solo básico no hay ejercicios para X.", "Con N ejercicios no entra X…" o "Se generaron N de M…".
  - Punto ámbar de músculo reciente: 72 h en GeneradorTab y 48 h en FuerzaFlow.
- **Pool**: solo el catálogo base. Los ejercicios propios no entran porque no tienen `pattern`.
- **Uso de lo generado**: guarda `pendingGeneratedIds` en el borrador; `FuerzaFlow` los arma con `buildEntry`.
- **✨ Sugerencia** (`suggestNextExercise({ muscles, currentExercises, workouts, excludeIds })`, modo libre). Devuelve `{ exercise, reason }` o `null`:
  1. Músculo objetivo = el elegible con menos ejercicios en la sesión. Core solo entra si los no-core ya tienen 2 o más.
  2. Sin un A/B de ese músculo, sugiere el principal (A, si no hay, B). Si ya lo tiene, un accesorio con patrón nuevo (B → C → A → D).
  3. Prioridad entre candidatos: cumple las reglas duras con el último ejercicio > patrón nuevo > otra zona > `historyScore` > mismo equipamiento que el último (desempate) > azar. Con `evitarEspalda`, los `cargaLumbar` no se sugieren.
  4. "Otra" acumula `excludeIds`.

---

## 15. Inicio: orden, Plan semanal, tarjeta Hoy y anillo

`utils/weekPlan/inicioPlan.js` (puro), `components/inicio/HoyCard.jsx`, `PlanSemanal.jsx`, `DiaDetalle.jsx`, `AnilloSemana.jsx`; `pages/Inicio.jsx` los arma con `usePlan`, `getWeekStartLocal()` y `getTodayLocal()`. Reemplaza a la sugerencia diaria (`dailySuggestion.js`), PlanCard y WeekCalendar, eliminados el 17/12.

- **Orden** (`InicioBloques`, cada bloque con `data-bloque`): saludo (+ aviso del borrador justo debajo, + banner de descarga) → anillo y racha → frase del día → plan semanal → Hoy → último entrenamiento. El resumen de los lunes sigue siendo un modal.
- **Aviso del borrador**: `resolveDraft()` al montar; si hay borrador con contenido, `AvisoBorrador` debajo del saludo (Continuar → `/registro`; Descartar → `clearDraft()`). En la cola de `homeNotices` el candidato `draft` queda siempre en `false`.
- **Días del plan** (`diasPlan`): `diasDeLaSemana` de la semana guardada; si todavía no se armó, la de `armarSemana(respuestas)` sin rutinas. "Hecho" es `diaHecho` (sección 30).
- **`estadoHoy({ plan, lunes, hoy, workouts })`**, en este orden:
  1. Sin respuestas (`hasSavedAnswers`) → `sin_plan`.
  2. Sin día de hoy → `armando`.
  3. Día hecho (o Descanso con algún entrenamiento real) → `listo` con `proxima = { dia, diaNombre, texto }`: el próximo día planificado (sin Descanso ni Extra) sin hacer de esta semana; si no queda, el primero de la semana siguiente. `texto` es la rutina (gimnasio) o el tipo ("Clase · Strong").
  4. Descanso o Extra con un gimnasio ANTERIOR de la semana sin hacer → `pendiente` (el más reciente): rutina, día y acciones de ese día (`hoy` dice si es descanso o extra).
  5. Por tipo:
     - `gimnasio`: `{ nombre, ejercicios: idsDeSesion(rutina).length, caminata, empezar, corta }` (`armando` si la rutina no está). La tarjeta muestra solo "Empezar" (`corta` ya no se usa en el Inicio).
     - `running` / `running_largo`: `{ titulo, meta: null, registrar }` → `/registro` con `{ type: 'cardio', detail: { activity: 'Running' } }` (largo: `runType: 'larga'`). `meta` queda para la futura línea de objetivo.
     - `clase`: `{ titulo: 'Clase · X', registrar }` → `{ type: 'clase', detail: { clase } }` (si no es de la lista, `clase: 'otra'` con el texto).
     - `extra`: `gimnasioCorto` = versión corta del próximo gimnasio sin hacer o, si no hay, del último de la semana, con `plan.extra: true`; `runningSuave` = cardio Running con `runType: 'suave'`.
     - `descanso`.
- **Acciones**: `{ path, state }`; `onIr` hace `navigate(path, { state })`. La sesión del plan es `{ type: 'fuerza', plan: { lunes, dia, corta } }` (sección 30). `WorkoutWizard` toma `location.state.detail` como datos iniciales del registro (sin borrador).
- **Gimnasio corto de un Extra**: `planSesion.extra = true` → `planDiaDe` no guarda `planDia`, así que no marca hecho el día de la rutina usada (sí el Extra, que cuenta cualquier entrenamiento). Se abre con el interruptor "Versión corta" prendido.
- **Días antes del inicio del plan** (`diasPlan` pasa `inicio = inicioDelPlan(plan)` a `armarSemana` y `diasDeLaSemana`): `antesDelPlan: true`, `tipo: null`, sin rutina, `hecho` = algún entrenamiento real ese día. `esPlanificado(d)` los deja afuera (y a Descanso y Extra): `proxima`, el pendiente de Hoy (nunca uno de esos días) y el anillo (hechas / planificadas desde el inicio). `planificadasSemana(plan, lunes)` da las planificadas de una semana (las mismas del anillo y la racha; queda para el resumen del lunes cuando use el plan: hoy `computeWeeklyStats` no usa planificadas).
- **`tiraSemana`**: 7 días `{ dia, letra, fecha, esHoy, futuro, pasado, antesDelPlan, editable, tipo, hecho, entrenamientos, plan }`. `pasado` = anterior a hoy y no antes del inicio del plan; un día `antesDelPlan` no es pasado (sin apagado) ni editable, va sin ícono (solo la letra) y con ✓ si se entrenó; en `DiaTarjeta` y `SemanaDesplegada` dice "Antes de empezar tu plan" (`ANTES_DEL_PLAN`) y, en la tarjeta, el detalle de lo que se hizo; en `EditarSemana`, deshabilitado con "antes de empezar tu plan". `editable` = no pasado y sin entrenamientos; `plan` = el día de `diasDeLaSemana` (rutina, caminata, claseTipo, editado). Sin plan, `tipo` y `plan` son `null` y `hecho` = hubo algún entrenamiento real. Íconos: gimnasio 🏋️, running 🏃, running largo 🛣️, clase 🧘, extra ➕, descanso 💤.
- **Plan semanal** (`PlanSemanal`; estado `abierto` = `null` | `'semana'` | fecha, con `alternar(abierto, clave)`: una sola cosa abierta y tocar lo mismo cierra):
  - Título "Plan semanal" + ✏️ (solo con plan) → menú (`role="menu"`): "Solo esta semana" abre un `Modal` con `EditarSemana` (los 7 días con `TIPOS_DIA`; el de clase muestra su tipo si el día lo tiene; días no `editable` deshabilitados con "ya pasó" / "ya entrenaste"); cada toque llama a `guardarEdicionDia` (misma lógica que "Cambiar este día" de Mi semana: `editarDia`, ediciones de la semana, rutina nueva si pasa a Gimnasio, plan base intacto). "Todas las semanas" → `/plan/cuestionario` con `state: { from: '/', step: 'semana' }` (`PlanCuestionario` pasa `step` como `startStep` si no se continúa un borrador).
  - Días pasados: ícono con `grayscale opacity-40`; el ✓ no se apaga.
  - Flecha ⌄ en la 7.ª columna, debajo de la D (`col-start-7`), gira 180° abierta. `SemanaDesplegada`: una fila por día con día, ícono, `textoTipo` + rutina, "+ Caminata" (`caminata` y no editado), ✓; filas pasadas con `opacity-45`.
  - `DiaTarjeta`: `pasado` o con entrenamientos → `WorkoutDetailBlock` de cada uno (`entrenamientosDelDia`, orden cronológico) o "No registraste entrenamiento" + `Planificado` apagado; si no, `Planificado`: gimnasio con rutina, foco de las piernas (`etiquetaFoco`: Cadera · Rodilla · Liviano · Solo tren superior), "+ Caminata" y `idsDeSesion(rutina)` agrupados con `armarGruposPlan` (pares como en el registro) y "· N series" (`seriesDeRutina`; 3 en las rutinas viejas); los demás tipos con una línea corta. Sin plan solo se tocan los días entrenados.
- **`WorkoutDetailBlock`** (`DiaDetalle.jsx`): en fuerza suma "Músculos: …" (`musculosDe`: `muscleGroups` o `workoutMuscleGroups`, sin Movilidad).
- **Último entrenamiento** (`UltimoEntrenamiento`): la tarjeta es un botón (`aria-expanded`); abierta muestra `WorkoutDetailBlock` de cada entrenamiento de la fecha más reciente (los dos si hubo dos). El link "ver nota" se quitó: la nota aparece en el detalle.
- **`anilloSemana`**: con plan, `{ conPlan, valor, total, completo, extra }` = sesiones planificadas (sin Descanso ni Extra) hechas / planificadas; completo → dorado `#F5C842` con 🏅 y "¡Semana completa!"; `extra` (⭐) solo si está completo y el Extra está hecho. Sin plan, `{ valor: días entrenados, total: diasSemana }` con los colores y mensajes de antes.
- **Tests**: `utils/weekPlan/inicioPlan.test.js` (cada estado de Hoy, listo y próxima, pendiente, `planDia`, tira y anillo), `components/inicio/InicioPlan.test.js` (Hoy sin "Versión corta" ni "Ver mi semana", anillo dorado / ⭐ / sin plan), `components/inicio/PlanSemanal.test.js` (✏️ y menú, "Solo esta semana" sin días pasados ni con entrenamiento, pasados apagados con ✓, semana desplegada, tarjeta del día futuro / hoy / pasado con y sin entrenamiento, una sola abierta, sin plan) y `pages/Inicio.test.js` (orden de los bloques, aviso del borrador, último entrenamiento desplegable con fuerza, running, clase y dos el mismo día).

---

## 16. Racha y avisos de Inicio

- **`computeStreak(workouts, semanasJustificadas = {}, today, minimos = {})`** (`utils/streak.js`, vía `hooks/useStreak.js`). Recorre las semanas desde la del primer workout real hasta la en curso, con los días distintos de entrenamiento real de cada una (`diasPorSemana`):
  - **Mínimo de la semana** (`minimoSemana(minimos, lunes)`): `min(3, planificadas)` si `minimos[lunes]` existe; si no, 3 (`STREAK_MIN_DAYS`). `minimos` = `minimosRacha(plan)` (`inicioPlan.js`): las planificadas (sin Descanso ni Extra, con las ediciones; en la semana del inicio, solo desde el inicio) de cada semana guardada en `data/plan.semanas`, más la del inicio si no está guardada. `useStreak` lo arma con `usePlan`. Sin ese dato, mínimo 3 en todas.
  - **Mínimo 0** (semana del plan sin planificadas): neutra, no suma ni corta.
  - **Días ≥ mínimo**: +1 y reinicia la cuenta de justificadas.
  - **Días < mínimo** (0, 1 o 2): corta (`current = 0`; la racha pasa a `history` si era ≥ 1). Ya no hay semanas neutras de 1 o 2 días.
  - **Justificada** (`viaje`, `enfermedad` o `lesion` en `semanasJustificadas`, solo las guardadas antes: la app ya no pide motivos): no corta, hasta 3 seguidas; la 4.ª corta (`motivo: 'cuarta_justificada'`); `otro` no justifica.
  - **Semana en curso**: nunca corta; suma recién al llegar a su mínimo. Las fechas futuras se ignoran.
  - Todo el historial se recalcula con la regla (no hay nada guardado): el récord puede bajar, porque una racha vieja que pasaba por semanas de 1 o 2 días (antes neutras) ahora se corta ahí.
  - Devuelve `{ current, record, history[{ inicio, fin, semanas, corte, motivo }], currentInicio, currentFin }`.
- **`semanaEnCurso(workouts, today, minimos)`**: `{ lunes, dias, minimo, cumplida }`. `useStreak` devuelve `fuegoEncendido = current > 0 && cumplida` (y `cumplidas` = `computeSemanasCumplidas`).
- **`listStreaks(streak, today)`** (`utils/streakView.js`): las cortadas + la en curso (si `current ≥ 1`), por semanas desc; en empate, la más reciente. Lo usan el dorso de Inicio (top 3) y el podio de Progreso.
- **`getStreakMessage`**:
  - `current === record`: "Estás en tu mejor racha…".
  - `0 < current < record`: "Tu récord es de X semanas. Estás a N de igualarlo."
  - `current === 0`: "Ya lograste X semanas seguidas…".
- **Tarjeta "Racha semanal"** (`WeeklyStreakCard`, 140 px = `STREAK_CARD_HEIGHT`):
  - Frente (igual en Inicio y Progreso): "Racha semanal" + `🔥 current`, centrados, sin texto debajo. **Fuego apagado** (`encendido={fuegoEncendido}`): mientras la semana en curso no llegó a su mínimo, o con racha 0, el 🔥 lleva `grayscale opacity-40` (`data-fuego="apagado"`); el número es el mismo. El récord se ve en el dorso de Inicio ("Tus mejores rachas") y, en Progreso, en el historial de rachas.
  - Dorso en Inicio (`BestStreaksBack`): las 3 mejores rachas + "{total} semanas cumplidas en total".
  - Dorso en Progreso (`MonthSummaryBack`): `computeMonthSummary`.
- **`computeSemanasCumplidas(workouts, today, minimos)`** (`progressStats`; antes `computeWeeklyStreak3Plus`, en `useWorkouts`; ahora lo calcula `useStreak`): total histórico de semanas que llegaron a su mínimo (`minimoSemana`, el mismo de la racha; mínimo 0 no cuenta). No es consecutivo, nunca baja por un parate y la semana en curso suma al llegar a su mínimo. Devuelve también `minDays`, `currentWeekDays` y `currentWeekCounts` de la semana en curso.
- **`computeMonthSummary`**:
  - Días por semana = días distintos del mes / (día del mes / 7), con 1 decimal.
  - % por tipo sobre workouts, repartido por resto mayor para que sume 100.
  - "Otros" aparece solo si existe.
  - Mes vacío → `empty`.
- **Aviso de racha cortada** (`getCutNotice`): sobre la racha cortada más reciente, si su `corte` es la semana pasada (`CUT_NOTICE_LOOKBACK = 1`; la en curso nunca corta) y `fin !== profile.ultimoCorteVisto`. Una semana de 1 o 2 días también corta y avisa; un corte más viejo, que aparece solo por recalcular el historial con la regla nueva, no avisa. Al cerrarlo se guarda `ultimoCorteVisto = fin`.
- **Cola de avisos** (`utils/homeNotices.js`):
  - Prioridad: racha cortada > inactividad > resumen semanal (el borrador en curso ya no es modal: va como aviso debajo del saludo; `draft` queda en el orden de `NOTICE_ORDER` pero el Inicio lo pasa siempre en `false`) (lunes, `weekly_summary_{lunes}` al mostrarse).
  - Uno por vez; cada uno como máximo una vez por carga de la app.
  - Pausa de 350 ms entre avisos (`NOTICE_GAP_MS`).
- **Resumen semanal** (`computeWeeklyStats`, semana pasada): días, cantidad por tipo, músculos (5), PRs contra el máximo anterior a la semana y fatiga promedio.
- **Rotación semanal determinista** (`utils/weekRotation.js`, sin llamadores todavía; reservada para el plan semanal):
  - `weekNumber(lunes)` = `floor(Date('lunes T12:00') / (7×86400000))`: semanas desde epoch, cambia cada lunes.
  - `pickForWeek(pool, weekNum)` = `pool[weekNum % pool.length]` (`null` si el pool está vacío): el mismo elemento toda la semana y otro la siguiente, sin guardar nada.
  - Es la regla que usaban las medallas semanales (eliminadas).

---

## 17. PRs y mejoras

`utils/prUtils.js`.

- **`detectPRs(workout, history)`**: PR de un ejercicio si el peso máximo de la sesión supera el máximo histórico (todas las sesiones de fuerza anteriores) y ese máximo previo es > 0. Devuelve `[{ name, weight }]`.
- **`detectImprovements(workout, history)`**: contra la sesión anterior del ejercicio (la primera según `compareWorkoutsDesc`).
  - Peso máximo mayor → `{ type: 'weight', deltaW }`.
  - Mismo peso con más reps a ese peso → `{ type: 'reps', deltaR, unit }`.
- **Usos**:
  - `WorkoutSummary` usa los dos y saca de las mejoras los ejercicios que ya son PR ("¡Aguantaste N seg más…!" si `secs`).
  - `historyView.findPRWorkouts` aplica la misma regla en una sola pasada.
- **Récords de Progreso**: usan otra fuente, `computeRecords` (sección 18).

---

## 18. Pantalla Progreso

Cálculos puros: `utils/progressStats.js`, `progressView.js`, `progressOverview.js`, `viewPeriod.js`, `delta.js`, `strengthProgress.js`. Orden de la pantalla en `CONTEXTO.md`.

- **`progressStats.js`**:
  - `workoutVolume(w)` = Σ peso×reps de los ejercicios en `reps` con peso > 0.
  - `durationMinutes(w)`: fuerza y cardio por `durationSeconds` (cardio viejo, por `tiempo`); clase por `duracion`; sin dato, `null`.
  - `getWeeklyGoal(profile)` = `diasSemana ?? 3` (`DEFAULT_WEEKLY_GOAL`).
  - `groupExercises`: agrupa por id del catálogo, o por nombre normalizado (las alternativas `alt-…` y los `custom_…` no fragmentan).
  - `computeRecords`: la métrica por ejercicio es kg si alguna vez tuvo peso; si no, segundos si es `secs`; si no, reps. Récord = supera estrictamente al mejor previo; la primera sesión con valor es la base y no cuenta. Devuelve `events`, `total`, `last`, `mostRecords`, `distinctExercises` y `byExercise`.
- **`getFatigueStatus(workouts, today)`** (fuente única de la descarga):
  - Ventana: las 2 últimas semanas completas.
  - `high` si el promedio (1 decimal) es ≥ 7 con ≥ 3 registros.
  - `status`: `'alto'` | `'normal'` | `'sin-datos'`.
- **Períodos** (`resolveViewPeriod`): una clave desconocida pasa a `month`.

  | Clave | Ventana | Se compara contra |
  |---|---|---|
  | `lastWeek` | Última semana completa | La anterior |
  | `15d` | Hoy y 14 días atrás | Los 15 días previos |
  | `month` | Día 1 → hoy (`monthStretch`) | El mismo tramo del mes anterior |
  | `lastMonth` | Mes anterior completo | El mes previo |
  | `13w` / `26w` / `52w` | Semanas hasta la actual | La misma cantidad de días antes |
  | `all` | Desde el lunes del primer workout | Sin comparación |

  `completeWeeksOf`: semanas enteras y cerradas dentro de la ventana.
- **`computeDelta(actual, anterior, { lowerIsBetter, decimals })`**:
  - Colores: verde `#4ade80` mejora, coral `#E57373` empeora, `#9090A8` "= igual".
  - "sin datos previos" si el anterior no tiene datos; "nuevo" si el anterior es 0.
  - `lowerIsBetter` en ritmo y esfuerzo.
  - Diferencias redondeadas a la precisión que se muestra.
- **Tus números**: racha actual y mejor (`computeStreak`), entrenamientos del período y tiempo (Σ `durationMinutes`).
- **Constancia**:
  - `weekDots` y "N/M" contra `diasSemana`.
  - `computeConstanciaBars`: alto = días distintos.
    - Agrupación: en `month`, semanas del mes anterior y el actual (hasta 12; cada semana va al mes de su jueves); en `52w`/`all`, por mes; en el resto, por semana.
    - Color por día según `DAY_TYPE_PRIORITY` (fuerza > clase > tabata > cardio).
    - Línea de objetivo en las vistas semanales.
- **Fuerza** (`computeStrengthProgress`):
  - Excluye las sesiones `deload`.
  - Métrica por ejercicio: `secs` (segundos máximos); `kg` con 1RM de Epley `peso×(1+reps/30)`; `reps` si no tuvo peso.
  - Referencia: la última sesión antes del período; en `all`, la primera.
  - Resultado: mejora, igual, baja o "nuevo".
  - "Récord" si supera todo lo anterior al período (las descargas cuentan como marca previa; en `all`, no hay).
  - Orden: más sesiones → más reciente → nombre. Se muestran 5 (`STRENGTH_TOP`).
  - Titular: "Mejoraste en X de Y ejercicios", "Mantuviste tu nivel en Y ejercicios" o "N ejercicios nuevos…".
  - Volumen por sesión comparado contra el período anterior.
- **Cardio**: carreras válidas (sección 19). Ritmo comparado solo con ≥ 3 carreras de ritmo válido por lado.
- **Bienestar** (`computeBodySummary`):
  - Promedio del esfuerzo (`esfuerzoDe`: `rpe` y, si no hay, `fatigue`) con ≥ 3 registros (`BODY_MIN_RECORDS`).
  - Niveles: < 5 Liviano, 5 a < 7 Moderado, ≥ 7 Alto.
  - Tendencia contra el período anterior.
  - "Podría ser buen momento para una semana más liviana" solo si es Alto, `getFatigueStatus().high` y no hay descarga activa.
  - `FatigueChart`: promedio semanal.
- **Desde el inicio** (`computeSinceStart`):
  - Mejora promedio de fuerza: ejercicios con ≥ 2 sesiones con peso, `(mejor − primero) / primero`.
  - Racha actual contra el promedio de las pasadas.
  - Ritmo: últimas 3 carreras contra las primeras 3 (con ≥ 6).
- **Resumen "Este mes"** (`computeMonthReport`): contra el mismo tramo del mes anterior.
  - Filas: días entrenados; km corridos (carreras válidas); récords de peso (ejercicios cuyo mejor peso del tramo supera su máximo anterior al tramo, si era > 0); esfuerzo promedio (`lowerIsBetter`).
  - Una fila se oculta si es 0 o falta en los dos meses.
  - Línea "Octubre completo: N días · X km" (`fullPrev`).
- **Resumen de cierre** (`computePeriodSummary`, resto de períodos):
  - Constancia en semanas completas: `avgDays`, `met` y `activeWeeks`.
  - % por tipo (`percentagesSummingTo100`).
  - "Mejoraste en N ejercicios" = `computeStrengthProgress(...).improved`, el mismo número que la tarjeta Fuerza.
  - Running con ≥ 2 carreras válidas; en "Todo", el mejor mes.
  - **Titular** (`pickPeriodHeadline`), la primera que se cumpla:
    1. `avgDays ≥ objetivo` → "Sostuviste tu objetivo…".
    2. Mejoró en 3 o más ejercicios.
    3. El ritmo mejoró.
    4. "Mantuviste el hábito: N semanas activas", o "Estás arrancando…" si no hay ninguna.
  - Período vacío → `empty`.
- **Encabezado** (`computeHistorySummary`): total de workouts y meses desde el primero.

---

## 19. Running

`utils/running.js`.

- **Carrera válida** (`isValidRun`): `type: 'cardio'`, `activity` "Running" (sin distinguir mayúsculas), sin `cinta`, `distancia > 0` y duración efectiva > 0. Nunca fechas futuras.
- **Ritmo de un conjunto** (`paceOf`) = tiempo total ÷ km totales.
  - Rango válido: 3:00–12:00 /km (`PACE_MIN_SECONDS`, `PACE_MAX_SECONDS`). Fuera de rango la carrera suma km pero no entra al ritmo.
- **`comparePace`**: necesita ≥ 3 carreras de ritmo válido por lado. `improvement = from − to` (positivo = más rápido). Verde si mejora y gris si no; nunca rojo.
- **`firstLastPace`**: primeras 3 contra últimas 3 (`FIRST_LAST_RUNS`), con ≥ 6.
- **`movingAverage`**: ventana de 3 (`MOVING_AVERAGE_WINDOW`), solo ritmos válidos.
- **`computePaceAxis`**: marcas cada 30 s (60 s si serían más de 6), eje invertido.
- **`computeRunningSummary`**: vacío con menos de 2 carreras. Barras de km por semana, o por mes en Año/Todo (`computeKmBars`).
- **`computeRunningDetail`**:
  - `series` compartida por los gráficos de ritmo y esfuerzo.
  - Total del período y carrera más larga.
  - **Conclusión** (`computeConclusion`, ≥ 6 carreras, `CONCLUSION_MIN_RUNS`): compara el primer y el último tercio.
    - `paceDiff > 5` s = más rápido; `|paceDiff| ≤ 5` = parecido (`PACE_SAME_SECONDS`).
    - `effortDiff < −0,5` = menos esfuerzo; `|effortDiff| ≤ 0,5` = parecido (`EFFORT_SAME`).
    - Frase: rápido + menos esfuerzo → rápido + esfuerzo parecido → mismo ritmo + menos esfuerzo → frase neutral con el dato más positivo.
  - **Récords de todo el historial**: carrera más larga; mejor ritmo (solo carreras ≥ 3 km, `RECORD_MIN_KM`, y ritmo válido); semana con más km. En empate, la más reciente.
- **Navegación**: `/progreso/running` recibe y devuelve `state: { period }`.

---

## 20. Historial

`utils/historyView.js`.

- **`computeSessionList(workouts)`**: workouts reales con fecha, del más reciente al más viejo → `[{ workout, hasPR }]`. No filtra fechas futuras.
- **`groupSessionsByMonth`**: grupos por `YYYY-MM` desc, con `{ key, label: 'Noviembre 2026', count, sessions }`.
- **`findPRWorkouts`**: la regla de `detectPRs` contra sesiones de fecha estrictamente anterior, en una pasada cronológica.
- **`SessionList`**: notas en 2 líneas y nivel de esfuerzo por sesión (`getFatigueLevel`: < 5, 5 a < 7, ≥ 7). Título de fuerza = `nombreSesion(w.exercises)`; el subtítulo sigue siendo `muscleGroups`.
- **`nombreSesion(exercises)`** (`utils/sessionName.js`): nombre de un entrenamiento de fuerza por sus ejercicios principales (Fase 3). Se calcula al mostrar; no se guarda.
  - Principal = fuerza, nivel A o B y multiarticular. En cada bloque (abajo, arriba, core) manda el músculo de los principales; si no hay ninguno, el de más series directas. Los saltos, isométricos, aislamientos y niveles C y D no definen el nombre. Músculo: el original si se reemplazó por otro grupo; si no, el del catálogo. Movilidad no cuenta.
  - Abajo = Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos · Arriba = Espalda, Pecho, Hombros, Tríceps, Bíceps · Core = Abdominales, Core & Estabilidad.
  - Con abajo y arriba: "[abajo top] y [arriba top]". Solo abajo o solo arriba: los dos primeros de ese grupo (o uno). Core solo si no hay ningún otro músculo (hasta dos).
  - En empate, el que aparece primero en la lista. Sin ejercicios válidos: "Fuerza".
  - Se usa en `SessionCard` (historial y "Últimas sesiones" de Progreso), "Último entrenamiento" y detalle del día (`DiaDetalle`: tarjeta del día del Plan semanal y último entrenamiento desplegado) de Inicio, el aviso de entrenamiento en curso, `WorkoutSummary` y el nombre de la rutina del generador (GeneradorTab y FuerzaFlow). No se usa donde "Fuerza" es una categoría (gráficos, porcentajes, colores, filtros, `PeriodResume`, `StrengthCard`).
  - Tests: `utils/sessionName.test.js`.
- **`MonthCalendar`**: color por tipo; el detalle del día se abre en un modal.

---

## 21. Alias de ejercicios

`EXERCISE_ALIASES` y `canonicalExerciseId` en `data/exercises.js`. Funciones puras en `utils/exerciseAliases.js`.

- **Alias**: `glut_11→glut_02`, `glut_12→glut_05`, `hom_07→hom_03`, `bic_05→bic_02`, `isq_07→isq_06`, `hom_04→esp_07`.
- **Se traduce al leer y nunca se escribe**:

  | Dato | Dónde | Función |
  |---|---|---|
  | Historial | `WorkoutsContext` | `normalizeWorkouts` → `normalizeWorkoutExercises` → `normalizeExerciseEntry` (`exerciseId`, `originalExerciseId` y `name`; no toca `muscle` ni las series) |
  | Favoritos / never | `db.js` | `normalizeIdList` |
  | Rutinas propias | `db.js` | `normalizeRoutine` |
  | En curso | `db.js` y `WorkoutDraftContext` | `normalizeInProgress` |
  | `pendingGeneratedIds` | FuerzaFlow | `normalizeIdList` |

- **Para sumar un alias**:
  1. Borrar el duplicado del catálogo.
  2. Agregar `viejo: 'canónico'` a `EXERCISE_ALIASES`. El canónico tiene que existir y no puede ser alias de otro (hay test).
  3. Actualizar `routines.js` y los `alt` que lo nombren.
  4. Al renombrar un ejercicio, agregar el nombre viejo a `EXERCISE_NOMBRES_ANTERIORES` (sección 35): hay búsquedas por nombre.
- **Rutinas pre-armadas**: los `muscles` de `routines.js` no se actualizaron tras pasar ejercicios a Abductores. La sugerencia diaria que los comparaba exacto se eliminó el 17/12.

---

## 22. Formato de números

`utils/format.js`: `Intl.NumberFormat('es-AR')` con espacio no separable (U+00A0) antes de la unidad. Los valores nulos devuelven "—".

| Función | Formato |
|---|---|
| `formatKg` | Hasta 2 decimales: "22,25 kg" |
| `formatDeltaKg` | Con signo `+`/`−`; `null` si redondea a 0 |
| `formatPct` | Entero con signo |
| `formatPercent` | Entero sin signo |
| `formatScore` | 1 decimal fijo |
| `formatNumber` | Hasta 1 decimal |
| `formatKm` | Hasta 1 decimal: "58,1 km" |
| `diffKg(a, b)` | Resta redondeada a 2 decimales (número) |

---

## 23. Pendiente / no implementado

- **Reglas de frecuencia por músculo u objetivo** (volumen semanal objetivo, fatiga acumulada, tiempo desde el último récord): no implementadas.
- **Uso de `fechaNacimiento`, `pesoKg` y `alturaCm`** en cualquier cálculo: se piden y se guardan, pero todavía nadie los lee fuera de "Mis datos".
- **Series y reps por objetivo**: no existen (`OBJETIVO_PARAMS` se borró el 17/12).
- **UI para favoritos**: no existe. La lista "never" se edita solo desde el cuestionario del plan.
- **`settings.restTimerSeconds` como descanso por defecto**: se edita pero no se usa.
- **Esfuerzo por ejercicio** en fuerza: solo hay un esfuerzo (`rpe`) por sesión.
- **Uso de `runType` y `rpe`**: se guardan y se muestran, pero ningún cálculo los lee todavía (quedan para el plan).
- **Ejercicios propios en el generador**: no tienen `pattern`.
- **Editar un workout ya guardado**: no existe; solo se retoma el borrador en curso.
- **Técnica de carrera** (drills de running) en la biblioteca.
- **Pliometría, movilidad y corredores en un plan**: los ejercicios existen, pero ninguna rutina automática los usa.

---

## 24. Deuda técnica detectada

Solo el listado; nada de esto se corrigió. Las líneas corresponden al commit de la primera línea.

**Inconsistencias entre pantallas**
- `nivel`: ya nada lo escribe (el cuestionario del plan dejó de hacerlo el 17/12); el cuestionario anterior y el onboarding viejo escribían `principiante|intermedio|avanzado`, pero los perfiles que lo eligieron en el "Mi perfil" que ya no existe tienen `'Principiante (<1 año)'|'Intermedio (1-3 años)'|'Avanzado (>3 años)'`, con otros rangos de tiempo. `isBeginner` acepta los dos (`src/utils/returnRoutine.js:39`); ya no se unifican.
- `'Gym completo'` está fijo como valor inicial en `GeneradorTab.jsx:23` y `FuerzaFlow.jsx:451`. En pantalla se muestra como "Máquinas" (`EQUIP_OPTIONS`).
- Configuración describe la descarga como "Fuerza: 65% del peso habitual, 2 series" (`ConfigPage.jsx:270`), pero ya no se reducen series; solo hay una línea de referencia de peso.
- "Entrenado recientemente": 72 h en `GeneradorTab.jsx:32` y 48 h en `FuerzaFlow.jsx:491`.
- Umbrales de cansancio distintos: ≤ 4 / 5–7 / ≥ 8 en `src/components/registro/FatigueInput.jsx:6`, `src/components/registro/WorkoutSummary.jsx:204` y `src/components/historial/MonthCalendar.jsx:168`; < 5 / 5–<7 / ≥ 7 en `src/utils/progressView.js:25-26`.
- Lista local `REAL = [...]` en el banner de sábado (`src/pages/Inicio.jsx:938`) en lugar de `REAL_WORKOUT_TYPES`.

**Campos de Firestore que se escriben y no se leen**
- `profile.fechaNacimiento`, `profile.pesoKg` y `profile.alturaCm`: solo los muestra "Mis datos" (reservados para el plan).
- `profile.tipoRutina` (campo viejo del perfil): ya no se escribe; lo lee solo `getTrainedMusclesRecovery` (`src/hooks/useWorkouts.js:69`), que nadie llama.
- `settings.restTimerSeconds`: se edita en `ConfigPage.jsx:282`, pero el timer usa `descansoPorDefecto` (sección 28).
- `settings.coverUrl`: solo valor por defecto (`src/services/db.js:28`, `src/utils/profileLoad.js:9`).
- `workout.muscleGroups` en cardio y clase: siempre `[]`.
- **Legacy**:
  - `profile.objectives`, `profile.tiposPreferidos`, `profile.sesionesFuerzaObjetivo` y `profile.equipamiento`: quedan en perfiles viejos; la app ya no los lee ni los escribe.
  - `profile.pausa`, colecciones `intentions`, `tabataRecords` y `tabataSettings`, y documentos `type: 'pausa'|'descanso'`.
  - `profile.semanasJustificadas`: solo lectura, ya no se escribe.
  - `data/achievements` y `settings.deloadsCompleted`: quedaron sin uso al eliminar los logros.
  - `DescansIcon` (`src/components/icons/WorkoutIcons.jsx:59`) existe solo por el tipo legacy `descanso`.

**Funciones exportadas sin uso (fuera de tests)**
- `getWorkouts`, `getFavorites`, `toggleFavorite`, `toggleNever`: `src/services/db.js:79,83,88,103`.
- `getLastFatigueForExercise`, `getTrainedMusclesRecovery`, `getWeekWorkouts`: `src/hooks/useWorkouts.js:60,68,82`. Las devuelve el hook y nadie las usa.
- `weekKey`, `isToday`: `src/utils/dates.js:33,36`. `weekStart` (`:30`) solo la usa `weekKey`.
- Solo usados en tests: `pctChange`, `computeMayorProgreso`, `computeMasTrabajado`, `computeTotals` (`src/utils/progressStats.js:37,184,210,228`).

**Código muerto o riesgoso**
- Assets sin referencia: `src/assets/valencia-portada.jpg`, `public/logo-full.png.png`, `public/logo-icon.png.png` (doble extensión).
- `getTrainedMusclesRecovery` mide horas (48/72) comparando solo días (`useWorkouts.js:72-75`).
- Ejercicios propios sin `pattern`, `unilateral` ni `unit` (`FuerzaFlow.jsx:512`): el generador los ignora y `suggestNextExercise` se salta las reglas si el último ejercicio es propio.
- "hace 1 días" y desfase de un día antes del mediodía (`Inicio.jsx:104`, `differenceInDays` sobre las 12:00).
- UTC en lugar de hora local en el nombre del archivo exportado (`ConfigPage.jsx:125`).
- `updateProfile` sin `catch` ni rollback (`src/context/AuthContext.jsx:94-99`). `saveInactividad` no espera ni captura (`Inicio.jsx:787`).
- Fechas futuras: el wizard permite cualquier fecha y `computeInactivityInfo` toma la máxima sin descartar futuras (`Inicio.jsx:218-227`).

**Biblioteca de ejercicios (`src/data/exercises.js`)**
- Ids, prefijos y los pares abd_04/glut_08 y abd_02/glut_patada_lateral **no son deuda**: son decisiones de producto (ver `CONTEXTO.md` → Biblioteca de ejercicios).
- `cargaLumbar` (campo opcional, se lee como false si falta): `cua_01`, `isq_01`, `glut_03`, `esp_02`, `cor_05` y `cor_06`; lo usan el plan y el filtro de espalda del generador (sección 14). `cargaEspaldaBaja` (opcional): las 5 bisagras y `esp_02` Remo con barra; lo usan `hardRulesOk` y los pares (sección 28).
- Comparten músculo, patrón y equipo, sin una decisión tomada: `glut_01`/`glut_02`, `cua_02`/`cua_09`, `cua_04`/`cua_05`, `bic_02`/`bic_03`.
- Los `muscles` de las rutinas pre-armadas (`src/data/routines.js`) no reflejan que esos ejercicios pasaron a Abductores (se dejó así a propósito por la sugerencia diaria).

---

## 25. Cuestionario del plan

`utils/planAnswers.js` (lógica pura), `utils/weekPlan/propuesta.js` (semana sugerida), `components/plan/PlanWizard.jsx`, `pages/PlanCuestionario.jsx` (ruta `/plan/cuestionario`, fuera de `Layout`), `hooks/usePlan.js`, `components/inicio/PlanCard.jsx`, `services/db.js` (`getPlan`, `savePlanAnswers`, `getNeverList`, `toggleNever`), `services/planSync.js`. Guarda respuestas, sincroniza el perfil y rehace la semana actual desde hoy (sección 30).

- **6 preguntas** (`planSteps()`, una por pantalla, en este orden, sin términos técnicos):

  | Paso | Campo | Valores | Validación (`validateStep`) |
  |---|---|---|---|
  | objetivo — "¿Qué querés lograr?" | `objetivo` | grasa "Perder grasa", fuerza "Ganar fuerza sin dejar el cardio", musculo "Ganar músculo", resistencia "Correr más / tener más aire", salud "Estar saludable" | obligatorio |
  | dias — "¿Cuántos días por semana podés entrenar?" (ayuda "Cuentan gimnasio, running y clases") | `dias` | 1 a 7 (`CANTIDADES_DIAS`). Por defecto `diasDe(r)`: `dias` si es válido; si no, `diasDeSemana(semana)` (días que no son Descanso ni Extra); si no hay, 4 (`CANTIDAD_DEFAULT`) | entero de 1 a 7 |
  | semana — "¿Qué querés hacer cada día?" | `semana: { lun…dom }`, `clases: { dia: tipo }`, `caminata: { dia: true }` | por día: gimnasio, running, running_largo, clase, extra, descanso. Clase: tipo de `CLASES` (`data/clases.js`) u "Otra" con texto (hasta 30 caracteres). Gimnasio: toggle "+ Caminata" | los 7 días con una opción válida; al menos uno que no sea Descanso; cada Clase con su tipo |
  | minutos — "¿Cuánto dura tu sesión de gimnasio?" | `minutos` | 30, 45, 60, 75, 90 | obligatorio |
  | prioridades — "¿Querés enfocarte en alguna parte del cuerpo?" | `prioridades` | hasta 2 claves de `ZONAS` (`utils/weekPlan/musculos.js`: gluteos = Glúteos + Abductores, piernas = Cuádriceps + Isquios + Aductores + Gemelos, espalda, pecho, hombros, brazos = Bíceps + Tríceps, abdomen = Abdominales + Core & Estabilidad; sección 31) o `[]` = "Todo el cuerpo por igual" (excluyente). `elegirZona` (agrega o saca; con 2 elegidas no agrega), `elegirTodoElCuerpo` (`[]`), `normalizePrioridades` (claves válidas, sin repetir, hasta 2) | opcional (sin responder, `[]`) |
  | evitar — "¿Algo que quieras evitar?" | `evitar: { espalda }` | toggle "Peso en la espalda baja" (saca los 6 ejercicios con `cargaLumbar`, sección 36) | opcional |

- **Sin pregunta de equipamiento**: las rutinas del plan se van a armar siempre con "Solo básico" (lo hace un paso posterior).
- **"Ejercicios que no hacés"** (paso evitar): buscador (desde 2 letras, sin tildes, hasta 8 resultados) sobre los ejercicios de `tipo: 'fuerza'` de la biblioteca. Tocar uno lo agrega a `users/{uid}/data/never` con `toggleNever`; los elegidos se muestran como chips con ✕ (lo quitan). Se guarda al tocar, no con "Guardar respuestas"; la pantalla espera la escritura y conserva las respuestas y ofrece reintentar el cambio si falla. `PlanCuestionario` lee la lista con `getNeverList`. No va en `respuestas`.
- **Semana sugerida en el asistente**:
  - Al elegir el objetivo (`elegirObjetivo`) o la cantidad de días (`elegirDias`): si no hay semana o la semana es exactamente la sugerida para el objetivo y la cantidad anteriores (`esSemanaSugerida(r, objetivo, dias)`: mismos días, misma caminata y sin clases), se vuelve a sugerir (`semanaSugerida(objetivo, dias)`). Si se tocó a mano, se mantiene.
  - "Zona" está en `TERMINOS_PROHIBIDOS` (`utils/correr/textos.js`): la pregunta dice "parte del cuerpo" y la revisión, "Enfoque".
  - Revisión (`stepSummary`): `dias` → "N días por semana" ("1 día por semana"); `prioridades` → las etiquetas separadas por " · " o "Todo el cuerpo por igual".
  - Si la semana no es la sugerida, aparece el botón "Usar la semana sugerida" (`usarSemanaSugerida`: semana y caminata sugeridas, sin clases).
  - `elegirActividad`: al cambiar un día, se borra su clase si deja de ser Clase y su caminata si deja de ser Gimnasio.
  - Aviso que no bloquea (`avisoGimnasiosSeguidos`): con exactamente 2 días de Gimnasio y seguidos, contando Dom → Lun: "Tus piernas descansan mejor con un día en el medio".
- **`propuestaSemana(objetivo, cantidad = 4, diasPosibles = todos)`** → `{ semana, caminata }` (función pura, `utils/weekPlan/propuesta.js`). La cantidad es `respuestas.dias`. Reparto de gimnasio (G) y cardio (C) según objetivo y cantidad de días (`REPARTO`, filas 1 a 6; `repartoSesiones`):

  | cant | musculo | resistencia | fuerza | grasa | salud |
  |---|---|---|---|---|---|
  | 1 | 1G | 1C | 1G | 1G | 1G |
  | 2 | 2G | 1G+1C | 1G+1C | 2G | 2G |
  | 3 | 3G | 1G+2C | 2G+1C | 2G+1C | 2G+1C |
  | 4 | 3G+1C | 2G+2C | 2G+2C | 3G+1C | 2G+2C |
  | 5 | 4G+1C | 2G+3C | 3G+2C | 3G+2C | 3G+2C |
  | 6 | 4G+2C | 2G+4C | 4G+2C | 4G+2C | 3G+3C |
  | 7 | la fila de 6 + 1 día Extra | | | | |

  - Cardio: con C ≥ 2, uno es Running largo y el resto Running; con C = 1, Running.
  - Extra: solo si después de ubicar todo quedan 2 o más días posibles libres (así siempre queda al menos 1 Descanso con 1 a 6 días), salvo con 7 días (`CANTIDAD_MAX`): ahí va en el día que queda.
  - Solo usa los días de `diasPosibles` (el resto, Descanso). Si la cantidad supera esos días, se usa la fila de esa cantidad de días. Con más de 7, la de 7.
  - Ubicación, en este orden:
    a) Running largo: sábado; si no se puede, domingo; si no, el último día posible.
    b) Gimnasio: entre todas las combinaciones de días libres gana, en este orden: no usar el día antes del largo (si se puede); la mayor separación mínima entre gimnasios (circular, Dom → Lun; con 2 días, nunca seguidos si se puede); no dejar 3 días seguidos de entrenamiento (si se puede); y en empate, los más tempranos.
    c) Running restantes, de a uno: sin 3 días seguidos de entrenamiento (si se puede), no el día antes del largo, mejor el día después de un gimnasio; en empate, el más temprano.
    d) Extra (con 2+ días libres o con 7 días): un día libre que no sea el anterior al largo (si se puede); en empate, el último de la semana.
    e) "Días seguidos de entrenamiento" cuenta Gimnasio, Running y Running largo (no Extra), también Dom → Lun.
    f) `caminata: true` en cada Gimnasio si la semana no tiene Running ni Running largo.
  - Ejemplo (fuerza, 4): Lun Gimnasio · Mar Running · Jue Gimnasio · Sáb Running largo · Dom Extra; el resto Descanso.
- **Documento**: `{ version: 2, respuestas: { objetivo, dias, semana, clases, caminata, minutos, prioridades, evitar: { espalda } }, actualizadoEl }` en `users/{uid}/data/plan` (`planDoc`, `PLAN_VERSION = 2`). `normalizeRespuestas` devuelve siempre esas claves: `semana` con los 7 días (un valor que no es válido queda Descanso), `clases` solo en días de Clase (texto sin espacios sobrantes), `caminata` solo en días de Gimnasio, `dias` = `diasDe` y `prioridades` = `normalizePrioridades`. Respuestas viejas sin `dias` ni `prioridades` (antes del 18-12-2026): se completan al leer (`initialRespuestas`, `normalizeRespuestas`), sin migrar Firestore. Se guarda con merge; como el merge de Firestore también mezcla mapas, `savePlanAnswers` manda `deleteField()` en los días de `clases` y `caminata` que no van. Los campos viejos (respuestas v1, plan de carrera: `estado`, `motorVersion`, `generadoEl`, `factibilidad`, `semanas`) quedan en Firestore sin leerse.
- **Conversión de respuestas v1** (`esRespuestaV1`, `convertirV1`; la usan `initialRespuestas`, `normalizeRespuestas` y `profileSyncFor`; no se migra Firestore):
  - `objetivoPrincipal` (`OBJETIVO_V1`): reducir_grasa → grasa; fuerza y carrera → fuerza; masa → musculo; resistencia y hiit → resistencia; salud, movilidad y volver → salud.
  - `diasDisponibles` → `semana = propuestaSemana(objetivo, cantidad de esos días, esos días)` (sin días: la sugerida por defecto); `dias` = los días de esa semana que no son Descanso ni Extra; `prioridades: []`.
  - `carrera.diaLarga` → ese día es Running largo (se intercambia con el día que la sugerida había elegido).
  - `actividadesFijas` de tipo clase → Clase ese día con su tipo (los deportes no se convierten).
  - `minutosPorSesion` → `minutos`.
  - `lesiones.detalle` que menciona espalda, lumbar, columna o escoliosis (sin importar mayúsculas ni tildes) → `evitar.espalda = true`.
  - Los demás campos (objetivos secundarios, plazo, tipo de rutina, nivel, equipamiento, cardio preferido, rama de carrera) no se leen.
- **`hasSavedAnswers(plan)`**: hay `respuestas.objetivo` (v2) o `respuestas.objetivoPrincipal` (v1).
- **Asistente**: mismo diseño, barra de progreso y botón volver que `BasicDataWizard`. "Continuar" queda deshabilitado con error; el error se muestra después de tocar la pregunta. Al final, "Revisá tus respuestas" (`stepSummary`, por ejemplo "Lun: Gimnasio + caminata · Mié: Clase (Strong)") con "Editar" por respuesta y los errores de `validateRespuestas`; "Guardar respuestas" se habilita sin errores. Un paso que no existe (borrador del cuestionario viejo) vuelve al primero.
- **Arranque**: con las respuestas guardadas (`usePlan`: caché `plan_cache_{uid}` y después Firestore, con tope de 6 s), convertidas si son v1; con objetivo y sin semana, la sugerida. Si existe `plan_draft_{uid}` (`{ step, respuestas, savedAt }`, se escribe desde el primer cambio), ofrece "Continuar" (mismo paso) o "Empezar de nuevo" (lo borra). Al guardar se borra el borrador.
- **Guardado** (`guardarRespuestas`, `services/planSync.js`): `savePlanAnswers` y `updateProfile(profileSyncFor(...))`, cada escritura con tope de 8 s (`escrituraTolerante`). Pasado el tope (sin conexión) se da por guardado: Firestore deja las escrituras encoladas en su caché persistente. Otro error muestra "No pudimos guardar…" y no sale. Después rehace la semana del plan desde hoy (`rehacerSemana`, sección 30) y vuelve a donde estaba. El documento combinado queda en `plan_cache_{uid}` y se avisa a las pantallas abiertas (`publicarPlan`).
- **Sincronización con el perfil** (`profileSyncFor`, una sola fuente de verdad: Configuración no edita estos campos):
  - `diasSemana` = días de la semana que no son Descanso ni Extra.
  - `objetivo` (etiqueta del objetivo en el perfil, `OBJETIVO_PERFIL`; hoy no la lee ningún cálculo): fuerza → 'Ganar fuerza'; musculo → 'Ganar masa muscular'; grasa → 'Tonificar'; resistencia → 'Mejorar resistencia'; salud → 'Bienestar general'.
  - Ya no escribe `nivel`, `lesiones` ni `lesionesYes` (quedan los valores viejos). `utils/lesiones.js` (`lesionesYesFor`) se eliminó.
  - Sin respuestas, la app sigue con los valores por defecto (sección 3).
- **Preguntas eliminadas el 17/12**: objetivos secundarios, plazo/horizonte, días disponibles, tipo de rutina, nivel, equipamiento, lesiones, actividades fijas y cardio preferido, con sus constantes y validaciones. Antes (también el 17/12) se había eliminado la rama de carrera.
- **Tarjeta del Inicio**: la tarjeta "Hoy" (sección 15). Sin respuestas: "Iniciar plan" · "Contanos tu objetivo y armamos tu semana" · botón "Empezar" → `/plan/cuestionario`.
- **Rutas**: `/plan` es "Mi semana" (sin respuestas lleva al cuestionario); `/plan/plazo` redirige a `/plan/cuestionario` (`App.jsx`).
- **Configuración**: la sección "Plan" tiene "Editar mi plan".
- **Tests**: `weekPlan/propuesta.test.js` (cada objetivo de 2 a 6, días posibles reducidos, caminata), `planAnswers.test.js` (validaciones, semana sugerida, aviso, conversión v1, perfil), `components/plan/PlanRender.test.js` (`PlanCard` y el cuestionario, con el control de `TERMINOS_PROHIBIDOS` sobre los textos en pantalla), `components/configuracion/ConfigPage.test.js` y `services/planDb.test.js`.

---

## 26. Reglas de running: `utils/correr/`

**Motor del plan de carrera: eliminado el 17/12, reemplazado por el plan semanal** (`utils/planEngine/`, `/plan`, `/plan/plazo`, carreras intermedias, `progresoSemana`, la regeneración del Inicio y `savePlanGenerado`). De ese motor se conservaron, sin nada que dependa de una carrera, las reglas de running que va a reutilizar el plan semanal. Todavía no las usa ninguna pantalla. Funciones puras: `today` es parámetro.

- **`constantes.js`** (cada constante con su fuente: [A] meta-análisis o guía · [B] estudio grande · [C] práctica de entrenadores):

  | Constante | Valor | Fuente |
  |---|---|---|
  | Regla del 10 % (`PROGRESION_MAX`) | ninguna salida planificada supera 1,10 × la más larga de los 30 días anteriores | [B: Frandsen 2025] |
  | `VENTANA_DIAS` | 30 | |
  | `REF_SEMANAS` (promedio semanal) | 4 (28 días) | |
  | `RITMO_DIAS` | 60 | [C] |
  | `RITMO_CORTA` | base − 10 a + 10 s/km | [C] |
  | `RITMO_LARGA` | base + 15 a + 45 s/km | [C] |
  | `RITMO_REDONDEO` | 5 s | |
  | `RITMO_TEXTO_SIN_DATOS` | "a ritmo cómodo, que puedas hablar" | |

- **`historial.js`**:
  - `corridasReales(workouts, today)`: cardio "Running" (sin distinguir mayúsculas, cinta incluida) con distancia > 0 y fecha ≤ hoy → `[{ date, km }]`, de la más antigua a la más reciente.
  - `referencias(workouts, today)` → `{ largaRef, kmSemanaRef }`: `largaRef` = salida más larga de hoy−29 a hoy; `kmSemanaRef` = km de hoy−27 a hoy ÷ 4. Sin corridas en el período, 0. (Ya no tiene el respaldo de `carrera.largaActualKm` / `kmSemanaActual` ni los flags `largaDeHistorial` / `kmDeHistorial`.)
  - `round1` (a 0,1) y `floor1` (hacia abajo a 0,1, para que redondear nunca pase el tope del 10 %).
- **`ritmos.js`**:
  - `calcularRitmoBase(workouts, today)` → `{ segundos, fuente }`: mediana del ritmo (`getEffectivePaceSecondsPerKm`) de las corridas de Running de hoy−59 a hoy, sin `runType: 'competencia'` y solo ritmos válidos (3:00–12:00 /km). Sin historial de ritmo, `{ segundos: null, fuente: null }` (se borró el respaldo con un tiempo reciente de carrera y `KM_RECIENTE`).
  - `rangoRitmo(base, tipo)`: 'corta' o 'larga' → `{ ritmoMin, ritmoMax }` redondeados a 5 s; sin base u otro tipo, nulls.
  - `formatRitmo(s)` → "m:ss"; `ritmoTexto(c)` → "6:30–6:50 /km" o el texto sin datos.
- **`textos.js`**: `TERMINOS_PROHIBIDOS` (base, construcción, pico, taper, fase, descarga, tempo, intervalos, zona, calidad, factibilidad, referencia: no pueden aparecer en los textos visibles del plan) y `EJERCICIOS_POR_MINUTOS` (30 → 4, 45 → 5, 60 → 6, 75 → 6, 90 → 7; la tabla de los focos, sección 29).
- **Tests**: `utils/correr/correr.test.js` (constantes, corridas reales, referencias con y sin historial, redondeos, ritmo base, rangos y textos).

---

## 27. Semana del plan: armarSemana (tipos de día)

`utils/weekPlan/semana.js` → `armarSemana(respuestas, lunes, { inicio })` (`lunes` = 'YYYY-MM-DD'). Función pura; la usa `construirSemana` (sección 30), que guarda su salida en `semanas[lunes].dias`. Solo decide **qué tipo de día** es cada uno: qué trabaja cada día de gimnasio lo deciden los focos (`asignarFocos`, sección 32) dentro de `construirSemana`. Desde el 18/12 no hay plantillas fijas ni piernas fuertes / suaves.

- **Entrada**: las respuestas del cuestionario (sección 25), v2 o v1: pasan por `normalizeRespuestas`. Sin respuestas o sin `semana` → `null`.
- **Salida**: `{ lunes, dias, planificadas, extra }`.
  - `dias`: 7 objetos, de lun a dom: `{ dia: 'lun', fecha: 'YYYY-MM-DD', tipo }`, con `tipo` = el de `respuestas.semana` (gimnasio · running · running_largo · clase · extra · descanso). La fecha es `addDays(lunes, i)` (`utils/weeks.js`).
  - Clase: además `claseTipo` (de `respuestas.clases`; `null` si falta).
  - Gimnasio: además `caminata` (true/false, de `respuestas.caminata`).
  - Días anteriores a `inicio` (`plan.inicio`): `{ dia, fecha, tipo, antesDelPlan: true }`.
  - `planificadas` = días que no son Descanso ni Extra (sin los anteriores al inicio). `extra` = el día marcado Extra o `null`.
- **Eliminado el 18/12**: `PLANTILLA_*`, `PLANTILLAS_FUERTES` / `PLANTILLAS_SUAVES`, `diasFuertes`, `FOCO`, `asignarPlantillas`, el campo `sesion` de los días, `sesiones`, la elección de suaves según el día de al lado y sus desempates. Las semanas guardadas antes pueden tener `sesion` en sus días: no se lee.
- **Tests**: `utils/weekPlan/semana.test.js` (propuesta de fuerza con 4, fechas que cruzan de año, clase, días antes del inicio, respuestas v1 y vacías).

---

## 28. Pares y descanso en el registro

`utils/superseries.js` (funciones puras) y `components/registro/FuerzaFlow.jsx`. En pantalla no se usa la palabra "superserie".

- **`cargaEspaldaBaja`** (`data/exercises.js`, opcional, por defecto false): carga sostenida sobre la espalda baja. Lo llevan todos los de patrón `bisagra` (`glut_03` Kettlebell swing, `isq_01` Peso muerto convencional, `isq_02` Peso muerto B-stance, `hiperextensiones` Hiperextensiones, `landmine-rdl` Landmine RDL) y los remos inclinados sin apoyo del pecho ni del brazo (`esp_02` Remo con barra). No lo llevan `esp_04` Remo polea baja, `esp_05` Remo con Mancuerna (una mano apoyada en el banco), `esp_06` Remo en prono (pecho apoyado) ni los jalones.
- **Pares** (`armarGrupos(entradas)`): con los ejercicios en el orden cargado, se prueban las posiciones 1+2, 3+4, 5+6… Cada par es `{ tipo: 'par', numero, indices: [i, i + 1] }` si sus dos ejercicios son compatibles (`parCompatible`); si no, los dos quedan sueltos (`{ tipo: 'suelto', indices: [i] }`) y se sigue con el par siguiente (no se corre la ventana). Con cantidad impar, el último va suelto.
  - Compatibles: uno de tren inferior y otro de superior (`PATTERN_REGION`), o uno de empuje y otro de tracción (`PATTERN_ZONE`); sin el mismo patrón y sin dos con `cargaEspaldaBaja`.
  - Nunca forman par (`puedeFormarPar`): core (región core), pliometría (patrón `salto`), movilidad y los ejercicios sin patrón (propios, alternativas fuera del catálogo).
  - Vale para cualquier rutina cargada (generador, pre-armadas, rutinas guardadas, modo libre y las rutinas viejas del plan).
  - **Sesión del plan armada con focos** (`armarGruposPlan(entradas, rutina)`, con `rutina.pares`): los pares son los que eligió el motor, no por posición, así los saltos del principio no corren los pares. Cada entrada se ubica por su hueco (`rutina.huecos` o `rutina.maquinas.huecos`; si se cambió con "Cambiar", por `originalExerciseId`); dos seguidas de la lista forman par si sus huecos son un par de la rutina (`pares`, `maquinas.pares` o `paresCorta`) y siguen siendo compatibles. Sin `pares` (rutinas viejas), `armarGrupos`. Lo usan `FuerzaFlow` y la tarjeta del día. Se calcula en cada render con la lista actual, así que agregar, quitar, cambiar o reordenar ejercicios lo recalcula.
  - Pantalla: los dos ejercicios del par van en un recuadro (`data-par`) con el título "Par N · Hacé una serie de cada uno y después descansá" (`TEXTO_PAR`).
- **Descanso** (`descansoPorDefecto(index, grupos, entradas)`, reemplaza a `getRestTimer(objetivo)`; `OBJETIVO_PARAMS` y `getRestTimer` se borraron porque nada más los usaba):
  - Suelto: 120 s (`DESCANSO_PESADO`) si es nivel A o B; 75 s (`DESCANSO_LIVIANO`) si es C o D.
  - Par: el primer ejercicio no tiene timer (devuelve null; la tarjeta muestra "Pasá al siguiente" en lugar de ⏱); el segundo lleva 120 s si alguno de los dos es A o B y 75 s si no.
  - Nivel: el del catálogo; fuera del catálogo, el de la entrada o, si no tiene, cuenta como C.
  - Si la persona eligió un descanso a mano con ✏️ (`exData.restSecs`), se respeta, también en el primero de un par.
- **Tests**: `utils/superseries.test.js` (compatibilidad, armado de pares, recálculo, descanso), `utils/routineRules.test.js` (`cargaEspaldaBaja` en la biblioteca, filtro de espalda, regla dura y desempate por equipamiento) y `components/registro/FuerzaFlow.test.js` (pares en pantalla, "Pasá al siguiente", 2:00 / 1:15 y descanso a mano).

---

## 29. Rutinas del plan: el motor de focos

Desde el 18/12 las rutinas del plan las arma el motor de focos: `asignarFocos` (sección 32) decide el foco de cada día de gimnasio y `elegirEjerciciosSemana` / `elegirEjerciciosFoco` (sección 33) eligen los ejercicios, auditados (sección 31). `armarRutinaPlan`, `PLANTILLAS_PLAN`, `huecosPlantilla`, `cantidadPorMinutos` y `rutinas.test.js` / `sinRepetir.test.js` de las plantillas se eliminaron. `utils/weekPlan/rutinas.js` queda solo con el bloque y el estancamiento: `SEMANAS_BLOQUE` (6), `SESIONES_SIN_MEJORA` (3) y `sinMejora(workouts, id, desde, hasta)` (en sus 3 últimas sesiones desde `desde`, ninguna superó a la anterior ni en peso máximo de las series de trabajo ni en repeticiones totales; hacen falta 4). Tests: `utils/weekPlan/rutinas.test.js` (solo `sinMejora`).

- **Minutos** (`EJERCICIOS_POR_MINUTOS`, `utils/correr/textos.js`, la única tabla): 30 → 4 · 45 → 5 · 60 → 6 · 75 → 6 · 90 → 7. Los saltos van aparte (primero, en los focos de rodilla con running). `EJERCICIOS_FOCO` (la copia de la sección 33) se borró: `cantidadFoco` usa esta.
- **Series**: 3 por ejercicio; con 75 y 90 min, 4 en el principal de abajo y en los ejercicios de las zonas prioritarias (`SERIES_LARGA`); la tracción sube a 4 si hace falta para que tracción ≥ empuje.
- **Nombre** (`nombre`): el del foco en `focos.js` (`nombreFoco`: "Glúteos y Pecho", "Cuádriceps y Hombros", "Isquios y Espalda", "Abductores y Brazos", "Espalda y Pecho", "Hombros y Brazos"; FA y FB, el de su composición).
- **Rutina guardada** (`semanas[lunes].rutinas[dia]`, `rutinaGuardable` en `semanasPlan.js`):

  ```js
  { foco, principal, nombre, ids, series: { [id]: n }, huecos: { [hueco]: id }, principales, pares: [[id, id]],
    corta: [ids], paresCorta: [[id, id]],
    maquinas: { ids, series, huecos, pares } }
  ```

  - `ids`: saltos, después los pares en orden (abajo 1 + arriba 1, abajo 2 + arriba 2…) y los sueltos.
  - `maquinas`: la misma sesión con `conMaquinas` y **los mismos principales** (`principalesFijos`); se guarda aparte en el bloque (`claveFoco(…, maquinas = true)` → `'A·A·M'`).
  - `corta` (`armarCorta(rutina, prioridades)`): los dos primeros pares (y los saltos si van primero). Si con eso se pierde una zona prioritaria que la rutina tiene, un accesorio del segundo par (misma región, que no sea tracción ni el único ejercicio de un músculo mayor ni de otra prioridad, y con un par que sigue siendo compatible) se cambia por el de esa zona; si no se puede, el de la zona se suma al final, suelto. Así la versión corta también cumple las reglas duras del auditor.
  - **Rutinas viejas** (con `plantilla`, sin `foco`, `series` ni `pares`): se siguen leyendo. Corta = los dos primeros pares por posición (`idsCortos`); pares por posición (`armarGrupos`); 3 series; la etiqueta de la tarjeta sale de la plantilla (`cadera_traccion` → Cadera, `rodilla_empuje` → Rodilla, las suaves → Liviano).
- **Etiqueta de la tarjeta** (`etiquetaFoco(rutina)`): A, C, FA → "Cadera" · B, FB → "Rodilla" · D → "Liviano" · S1, S2 → "Solo tren superior". Reemplaza "Piernas fuertes" / "Piernas suaves" (`piernasDe` se borró).
- **Bloque** (`plan.bloque`, `bloqueDeLaSemana(bloque, lunes, inicio)`): la semana del plan se cuenta desde el lunes de `plan.inicio` (semana 1 = la del inicio; `semanaDelPlan`); semanas 1-6 = bloque 1, 7-12 = bloque 2… (sin `inicio`, desde el inicio del bloque guardado). La misma semana del plan elige FA o FB (`asignarFocos({ semanaNumero })`).
  - **Bloque viejo** (`{ inicio, inicios, principales: { [plantilla]: [id, id] } }`, sin `ejercicios`): se convierte en un bloque nuevo con el número de esta semana y `heredados` = sus principales. Al elegir un principal sin entrada guardada, se usa un heredado si encaja en el hueco (patrón, pesado, filtros, libre en la semana, no estancado); si no encaja ninguno, el bloque se arma desde esta semana.

---

## 30. Mi semana: semanas guardadas, armado automático y sesiones del plan

Archivos:
- `utils/weekPlan/semanasPlan.js`: lógica pura.
- `services/planSync.js`: armado y escritura.
- `services/db.js`: `savePlanSemanas`.
- `hooks/useSemanaPlan.js`: armado automático.
- `hooks/usePlan.js`: `publicarPlan`.
- `pages/MiSemana.jsx`: ruta `/plan`.
- `components/registro/FuerzaFlow.jsx` y `WorkoutWizard.jsx`.

### Datos (`users/{uid}/data/plan`)

```js
{ version: 2, respuestas, actualizadoEl,          // cuestionario (sección 25), sin cambios
  bloque: { numero, inicio, ejercicios: { [clave]: { ids, huecos, series, principales, desde } }, anterior },  // sección 33
  semanas: { 'YYYY-MM-DD' (lunes): {
    dias,                                         // salida de armarSemana (lista de 7, sección 27), descansoSugerido?
    rutinas: { [dia]: { foco, principal, nombre, ids, series, huecos, principales, pares, corta, paresCorta,
                        maquinas: { ids, series, huecos, pares } } },   // sección 29 (las viejas: plantilla)
    aviso,                                        // línea de Mi semana o null
    ediciones: { [dia]: tipo },                   // "Cambiar este día" (solo esa semana)
    origen: 'nueva' | 'editada',
    reglas: 4 } },                                // REGLAS_SEMANA: versión de las reglas de armado
  inicio: 'YYYY-MM-DD' }                          // inicio del plan (ver abajo)
```

- **Escritura**: `savePlanSemanas(uid, { semanas, bloque })` hace `setDoc` con `mergeFields: ['semanas', 'bloque']`.
  - Reemplaza esos dos campos enteros: así se borran las semanas podadas y un `semanas` viejo del plan de carrera (era una lista).
  - `respuestas` y el resto del documento nunca se tocan.
  - Usa el mismo tope de 8 s sin conexión (`escrituraTolerante`).
- **Poda**: `podarSemanas` deja las 8 semanas más recientes (`SEMANAS_GUARDADAS`).
- **Lectura**: `semanasValidas` ignora lo que no es `{ 'YYYY-MM-DD': { dias: [...] } }`.
- **Agregados**:
  - `rutinas[dia].huecos` y `rutinas[dia].maquinas` (la versión con máquinas, armada junto con la básica) los usa el interruptor; `pares`, los pares del registro; `series`, la precarga; `corta`, la versión corta.
  - `origen: 'editada'` marca una semana rehecha al editar el cuestionario.
- **Aviso entre pantallas**: `publicarPlan(uid, plan)` (`usePlan.js`) actualiza el caché `plan_cache_{uid}` y todas las instancias de `usePlan`. Por eso el Inicio, Mi semana y el registro se enteran sin volver a leer Firestore.

### Inicio del plan (`data/plan.inicio`)

- **Al guardar el cuestionario** (`guardarRespuestas`, `inicioAlGuardar(previo, hoy)`): sin plan previo, `inicio` = hoy; con `previo.inicio`, no se escribe (editar el plan después, por "Editar mi plan" o ✏️ "Todas las semanas", no lo cambia); un plan viejo con respuestas y sin inicio guarda el derivado.
- **Planes viejos** (`inicioDelPlan(plan)`, `semanasPlan.js`): `plan.inicio` si existe; si no, la fecha más vieja entre `creadoEl` y `actualizadoEl` (`fechaGuardada`: Timestamp con `toDate`, `{ seconds }` del caché, Date o texto), salvo que sea posterior al domingo de la primera semana guardada (entonces, el lunes de esa semana); sin fechas, el lunes de la primera semana guardada; sin nada, `null` (sin primera semana parcial). `useSemanaPlan` lo guarda una vez (`asegurarInicio` → `savePlanInicio`) antes de armar la semana, para que no cambie cuando `actualizadoEl` se actualice.
- **Uso**: `construirSemana` (y `armarSemana`) con `inicio`; `diasDeLaSemana(semana, lunes, workouts, { inicio })` marca los días anteriores aunque la semana se haya guardado antes de este cambio; `editarDia` no cambia un día anterior al inicio. El Inicio (sección 15) y la racha (sección 16) usan lo mismo.

### Armado automático

- **`construirSemana({ respuestas, lunes, hoy, inicio, guardada, ediciones, neverIds, workouts, bloque, origen })`** arma o rearma una semana (todas las vías pasan por acá):
  - **Días que quedan** (solo con `guardada`): anteriores a `hoy`, con algún entrenamiento esa fecha, o un gimnasio hecho con `planDia`. Quedan con su tipo, rutina (vieja o nueva) y edición.
  - **Tipos**: `armarSemana(respuestas, lunes, { inicio })` + las ediciones de los días que se rehacen.
  - **Focos** (`asignarFocos`, sección 32): los días de gimnasio que faltan (`pendiente`: desde `hoy` y desde `inicio`, sin entrenar), con `hechos` = las sesiones de fuerza ya registradas esta semana (desde el inicio), `diaAnterior` = la fuerza del domingo anterior, `prioridades` de las respuestas y `semanaNumero` = semana del plan (`semanaDelPlan(lunes, inicio)`; sin inicio, `weekNumber`).
  - **Ejercicios** (`elegirEjerciciosSemana`, sección 33, que audita y reintenta): primero la versión básica, con minutos, `evitar.espalda`, `never`, los workouts reales, el bloque y el inicio; los ejercicios ya hechos esta semana no se repiten. Después la versión con máquinas (`conMaquinas`) con el bloque que devolvió la básica y sus mismos principales (`principalesPorFecha`). Cada día compatible guarda la rutina de la sección 29 tras la validación de la sección 34.
  - **Aviso** (`semana.aviso`, `avisoSemana`): si `asignarFocos` sugirió descanso (`descansoSugerido`; el día queda con `descansoSugerido: true`) → "Esta semana: N sesiones para que tus piernas descansen" (N = sesiones de fuerza de la semana, hechas + planificadas); si solo cambió un foco por uno más liviano → "Esta semana: una sesión más liviana para que tus piernas descansen"; si no, `null`.
  - **Días anteriores a `inicio`**: `antesDelPlan: true`, sin rutina ni edición.
  - Guarda `reglas: REGLAS_SEMANA` (4: focos y bloque, sin plantillas; la 3 agregó los días antes del inicio; la 2, sin repetir ejercicios).
- **Al abrir la app**: `useSemanaPlan()` está montado en `Layout`.
  - Cuando ya cargaron el plan, los entrenamientos y la lista `never`, si hay respuestas y no existe la semana del lunes actual, `asegurarSemana` → `semanaNueva` → `armarSemanaPlan` (`construirSemana` sin guardada, con `hoy` e `inicio = inicioDelPlan(plan)`).
  - Si la semana ya existe no se rehace. Excepción: con reglas viejas (`reglas` < `REGLAS_SEMANA`), `asegurarReglas` → `actualizarReglas` la rearma una vez desde hoy (sin tocar días pasados ni entrenados, conservando las ediciones) y la guarda. Por eso, al subir `REGLAS_SEMANA` a 4, la semana guardada actual se rearma con el motor nuevo la próxima vez que se abre la app: solo los días que faltan.
- **Al guardar el cuestionario** (`rehacerSemana` → `rehacerDesdeHoy` = `construirSemana` con la guardada y sin ediciones para los días que se rehacen): los días anteriores a hoy y los entrenados quedan; hoy y los que faltan se rearman con las respuestas nuevas.

### Pantalla "Mi semana" (`/plan`, dentro de `Layout`)

- **Sin respuestas** lleva a `/plan/cuestionario`. La ruta `/plan` ya no redirige siempre; `/plan/plazo` sí.
- **Encabezado**: título "Mi semana" y el rango de fechas (`rangoSemana`: "lun 14 – dom 20 dic"; si cambia el mes, "lun 28 dic – dom 3 ene"). Mientras se arma: "Armando tu semana…".
- **Lista de los 7 días** (`SemanaLista`, `diasDeLaSemana`):
  - Cada día muestra su nombre, el tipo (Gimnasio · Running · Running largo · Clase · tipo · Extra · Descanso) y ✓ si está hecho. Hoy va resaltado ("· Hoy").
  - **Tipo efectivo** (`tipoDelDia`): `ediciones[dia] ?? dias[i].tipo`. Un día cambiado dice "(solo esta semana)".
  - **Hecho** (`diaHecho`):
    - Gimnasio: un entrenamiento de fuerza esa fecha, o uno con `planDia` de ese día.
    - Running y Running largo: cardio con actividad "Running".
    - Clase: una clase.
    - Extra: cualquier entrenamiento.
    - Descanso: nunca.
  - **Días de gimnasio**: el nombre de la rutina (el del foco), el foco de las piernas (`etiquetaFoco`: Cadera · Rodilla · Liviano · Solo tren superior) y "+ Caminata" si el día la tiene en el plan. Al abrirlo, cada ejercicio con sus series ("· 4 series") en las rutinas nuevas.
- **Aviso de la semana** (`AvisoSemana`, arriba de la lista): `semana.aviso` en una línea simple, si hay ("Esta semana: 3 sesiones para que tus piernas descansen").
- **Al tocar un día**:
  - En los de gimnasio se despliegan los ejercicios y los botones "Empezar" y "Versión corta".
  - En todos aparece "Cambiar este día", con los 6 tipos (`TIPOS_DIA`).
- **"Cambiar este día"** (`guardarEdicionDia` → `semanaConEdicion` → `editarDia`, con `hoy`; también "Solo esta semana" del Inicio):
  - Guarda `ediciones[dia]`; volver al tipo del plan borra la edición.
  - Hoy y los días que faltan se rearman con `construirSemana` (focos y ejercicios con el motor nuevo); un día que pasa a Gimnasio recibe su foco. Los anteriores y los entrenados no cambian.
  - El plan base (`respuestas` y `dias`) no cambia.
- **"Editar mi plan"** lleva a `/plan/cuestionario` y al guardar vuelve a `/plan`.
- **Textos**: sin términos técnicos (`TERMINOS_PROHIBIDOS`, controlado en `pages/MiSemana.test.js`). Probada a 320 px sin desborde.

### Empezar una sesión del plan

- **Desde Mi semana**: `navigate('/registro', { state: { type: 'fuerza', plan: { lunes, dia, corta } } })` → `WorkoutWizard` (`initialPlan`) → `FuerzaFlow`.
- **Carga** (efecto, una vez y sin pisar un borrador con ejercicios): espera a que el plan esté disponible. Después toma `semanas[lunes].rutinas[dia]` y arma cada id con `buildEntry`:
  - La precarga es la de siempre: la última sesión real, con la escalera y la serie verde.
  - El orden es el de la rutina; los pares (sección 28) son los de la rutina (`armarGruposPlan`) en las nuevas y por posición en las viejas.
  - **Series** (`seriesDeRutina(rutina, id)`): con rutina nueva, la precarga tiene la cantidad de series de la rutina (4 en el principal de abajo a 75/90 min): recorta la última sesión o repite su última serie; sin historial, esa cantidad de series vacías. Rutinas viejas: la última sesión tal cual (o 3). Vale también para lo que agregan los interruptores.
  - Deja el modo Pre-armada con el nombre de la rutina y guarda `data.planSesion = { lunes, dia, corta, conMaquinas: false, nombre }` en el borrador.
  - "Cambiar" vacía la lista y quita `planSesion`.
- **Versión corta** (`corta: true`, `idsDeSesion(rutina, { corta: true })`): `rutina.corta` (sección 29) o, en las viejas, `idsCortos` (los dos primeros pares, más los saltos si van primero).
- **Interruptor "Con máquinas"** (arriba de la lista, solo con `planSesion` y rutina con `maquinas`; apagado por defecto). `aplicarMaquinas(entries, rutina, conMaquinas, crear)`:
  - Cambia cada accesorio de la lista por el del mismo hueco de la otra versión (básica ↔ con máquinas), con `buildEntry`. Ida y vuelta.
  - No toca principales, saltos, ejercicios agregados a mano ni los que ya tienen series cargadas en esta sesión.
  - **Series cargadas** (`tocado`): `FuerzaFlow` marca la entrada cuando la tarjeta cambia sus series. Se borra al guardar.
- **Interruptor "Versión corta"** (debajo de "Con máquinas", mismo estilo; solo con `planSesion` y su rutina). Arranca con `planSesion.corta` (apagado, salvo que la sesión se abrió corta, por ejemplo "Gimnasio corto" de un Extra). `aplicarCorta(entries, rutina, { corta, conMaquinas }, crear)`:
  - Rearma la lista en el orden de la versión elegida (`idsDeSesion`); cada posición usa la entrada que ya está (el ejercicio, su par del otro equipo por hueco, o el que lo reemplazó con "Cambiar", `originalExerciseId`) y crea con `buildEntry` las que faltan (en su versión con máquinas si ese interruptor está prendido; nunca para principales ni saltos).
  - Prendido: quedan los de la versión corta; los demás se quitan salvo `tocado`. Apagado: vuelve la rutina completa. Los ejercicios agregados que no son de la rutina quedan al final.
- **`planDia`**: el entrenamiento guardado lleva `planDia: { lunes, dia, nombre }` si vino del plan (`planDiaDe(detail)` en `WorkoutWizard`). Con eso Mi semana lo marca hecho en su día aunque se entrene otro día, y el entrenamiento se titula con el nombre de esa sesión del plan (`tituloFuerza(w)` en `sessionName.js`: Historial, detalle del día, resumen y "último entrenamiento" del Inicio; sin `planDia.nombre`, `nombreSesion` de sus ejercicios).

### Tarjeta del Inicio

Desde el 17/12 es la tarjeta "Hoy" (sección 15); PlanCard y `progresoSemana` se eliminaron (el anillo usa `anilloSemana`).

### Tests

- `utils/weekPlan/semanasPlan.test.js`:
  - armado (foco, rutina y bloque nuevos), evitar y never, la semana siguiente repite el bloque;
  - poda a 8 y campo viejo;
  - rehacer desde hoy, días pasados y entrenados, la sesión ya hecha cuenta para los focos y no se repite;
  - reglas viejas (`actualizarReglas`);
  - ediciones (rearman los focos; con hoy, los días anteriores no cambian);
  - hechos;
  - versión corta, `planDia` e interruptor (solo accesorios, ida y vuelta, no toca series cargadas ni agregados); `aplicarCorta` con la corta guardada;
  - textos y etiqueta del foco.
- `utils/weekPlan/construirSemana.test.js` (criterio de aceptación del motor conectado):
  - 1 a 6 días de gimnasio (las 126 combinaciones) con 30, 60 y 90 min, prioridades y evitar espalda, desde el lunes y rearmada desde el jueves con lun-mié entrenados (no cambian ni se repiten), en versión básica, con máquinas y corta → 0 violaciones duras del auditor (378 semanas × 6 auditorías);
  - rutina nueva (nombre del foco, series, 4 series a 75 min, máquinas con los mismos principales, etiqueta);
  - rutinas viejas guardadas (se leen, corta y pares por posición, se rearman con reglas viejas sin tocar el día entrenado);
  - bloque: semana del plan desde `plan.inicio`, bloque 2 en la semana 7, conversión del bloque viejo (reusa sus principales);
  - pares con saltos al principio (por hueco, también con máquinas y con un ejercicio cambiado);
  - aviso de la semana y nombre del entrenamiento con `planDia`.
- `utils/weekPlan/semanaParcial.test.js`: plan que empieza un jueves (lun-mié fuera del plan, planificadas y extra, tira, anillo, sin pendientes de esos días, racha con el mínimo parcial contando lo entrenado lun-mié), un lunes (nada cambia), un domingo con 0 planificadas (semana neutra) y planes viejos sin inicio. `components/inicio/PlanSemanal.test.js` suma la tira, la tarjeta, la semana desplegada y "Solo esta semana" de esa semana.
- `services/planSemanas.test.js`: inicio al guardar el cuestionario (editar después no lo cambia), inicio derivado de un plan viejo, semana del inicio y "Solo esta semana" antes del inicio; no rehace si existe, bloque (la semana siguiente repite el foco), 8 semanas, escritura con `mergeFields`, rehacer al editar respuestas, edición de un día, semana con reglas viejas (se rearma una vez y se guarda) y armado automático con los focos desde hoy.
- `components/registro/FuerzaFlowPlan.test.js`: carga completa y corta con la precarga, no pisa un borrador, los interruptores solo en sesiones del plan ("Versión corta" debajo de "Con máquinas", prendido si se abrió corta).
- `utils/weekPlan/versionCorta.test.js`: `aplicarCorta` ida y vuelta, no quita ejercicios con series, respeta "Cambiar" y agregados, combinado con "Con máquinas".
- `pages/MiSemana.test.js`: días, hechos, hoy, rutina, foco de las piernas (sin "Piernas fuertes/suaves"), aviso de la semana, caminata, ejercicios y botones, "Cambiar este día", "solo esta semana" y sin términos técnicos.
- `components/registro/FuerzaFlowBaja.test.js` y `utils/returnRoutine.test.js`: baja automática (14 días no; 15, 30 y 60 sí; la segunda sesión no; un ejercicio sin hacer hace un mes no baja si hubo otra fuerza en 14 días; también lo agregado por el generador).

## 31. Reglas del entrenador y auditor

`utils/weekPlan/musculos.js` (modelo) y `utils/weekPlan/auditor.js` (`auditarSemana`), funciones puras. El auditor **solo informa**; lo usan `asignarFocos` y `elegirEjerciciosSemana` (que reintentan hasta que no queden violaciones duras) y, con eso, el armado del plan (`construirSemana`). Tests: `utils/weekPlan/auditor.test.js`.

### Modelo (`musculos.js`)

- **`ZONAS`** (claves de `respuestas.prioridades`): gluteos = Glúteos + Abductores · piernas = Cuádriceps + Isquios + Aductores + Gemelos · espalda · pecho · hombros · brazos = Bíceps + Tríceps · abdomen = Abdominales + Core & Estabilidad. Ningún grupo está en dos zonas.
- **`MAYORES`** = Glúteos, Cuádriceps, Isquios, Espalda, Pecho, Hombros. **`MENORES`** = Gemelos, Abductores, Aductores, Bíceps, Tríceps, Core (`grupoDe`: Abdominales y Core & Estabilidad son Core).
- **`ABAJO`** = Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos. **`ARRIBA`** = Espalda, Pecho, Hombros, Bíceps, Tríceps. Se mira el `muscle` del ejercicio; `secondary` no cuenta.
- **`patronPiernas(ex)`**, según el `pattern` del catálogo (`PATRON_PIERNAS`):
  - `'cadera'`: `empuje_cadera` (hip thrust, puentes), `bisagra` (peso muerto, B-stance, swing, hiperextensiones, landmine RDL), `extension_cadera` (patada de glúteo, reverse frog), `curl_femoral` (curl acostado, fitball, nordic).
  - `'rodilla'`: `sentadilla` (sentadillas, prensa, hack, goblet, isométrica, sumo), `zancada` (búlgaras, step-ups, zancadas, estocadas), `extension_rodilla` (extensión de cuádriceps).
  - `'liviano'`: `abduccion`, `aduccion`, `gemelos`.
  - Cualquier otro (`salto`, `carga`, core, movilidad, los de arriba): `null`.
- **`tipoArriba(ex)`**: `traccion_horizontal` (remos) → `'traccion_horizontal'`; `traccion_vertical` (jalón, dominadas) → `'traccion_vertical'`; `empuje_horizontal`, `empuje_vertical` y `aperturas` (press de pecho y de hombros, flexiones, aperturas, cruces) → `'empuje'`; los fondos (`pattern 'triceps'` con "Fondos" en el nombre) → `'empuje'`. El resto (`deltoides_posterior`: face pull y vuelo posterior; `elevacion_lateral`; bíceps; tríceps de aislamiento) → `null`.
- **`pesado(ex)`**: `level` A o B (el campo del catálogo se llama `level`).
- **`normalizarSesion(s)`** → `{ planificada, ejercicios: [{ id, series }] }`. Rutina del plan (`{ ids }` o un array de ids): planificada, 3 series por ejercicio (`SERIES_PLAN`). `{ ejercicios: [{ id, series? }] }`: como venga. Entrenamiento hecho (`{ exercises: [{ exerciseId, sets }] }`): no planificada, series reales (las que tienen reps o peso).
- **`resumirSesion(sesiones)`** (una sesión o las de un día): `musculos` (series directas por grupo; es principal con **2 o más**, `SERIES_PRINCIPAL`), `exposicion` (principal 1, secundario 0,5 por serie), `categorias` (series por la categoría de pantalla, para H2 de arriba y los focos), `trabajo`, `piernasPesado`, `traccion`, `empuje`, `bisagra`, `espaldaBaja`, `remoEspaldaBaja`, `tiposEspalda`, `idsEspalda`, `abajo` / `arriba`, `ids` y `fuerza`. `seriesZona` y `exposicionZona` suman por zona; `gruposDeEjercicio` (`exerciseModel.js`) da los grupos de cada ejercicio.

### Auditor (`auditarSemana({ dias, respuestas, prioridades, diaAnterior, diaSiguiente })`)

- `dias`: `[{ fecha, tipo, sesiones, soloArriba? }]` (tipo: gimnasio, running, running_largo, clase, extra o descanso; sesiones: la planificada o las hechas, en cualquier forma de `normalizarSesion`). `prioridades`: claves de `ZONAS` (si no viene, `respuestas.prioridades`).
- Devuelve `{ duras: [], blandas: [] }`. Cada violación: `{ codigo, gravedad, dias, ejercicios, detalle, sugerencia, dia }` (`dia`: la fecha, o null si es de la semana). `GRAVEDAD_BLANDA`: S1, S5, S6, H5 y H6 = 3; S3 y S4 = 2; S2 = 1.
- Todo cuenta lo planificado y lo hecho, también las sesiones libres. Un "día de gimnasio" es un día con algún ejercicio con series (`resumen.fuerza`), sea del plan o hecho. "Seguidos" = fechas consecutivas. `diaAnterior` / `diaSiguiente` (opcionales, `{ fecha, sesiones }`): el domingo de la semana anterior y el lunes de la siguiente, con sus sesiones de fuerza hechas o planificadas; entran solo en las reglas de días seguidos (H1, H2, H7, en `conflictosPar(a, b)`) y solo si su fecha es la del día de al lado. Las reglas de la semana (H3–H6, H8 y las blandas) no los cuentan.
- **Duras**:
  - **H1 piernas por patrón**: en días con fuerza seguidos, nunca `'cadera'` pesado + `'cadera'` pesado ni `'rodilla'` pesado + `'rodilla'` pesado.
  - **H2 arriba por músculo**: Pecho, Hombros, Bíceps y Tríceps no van como principales en días seguidos. Espalda puede ir 2 días seguidos si cada día tiene un solo tipo de tracción, alternan y no repite ejercicio; nunca 3 o más (`ESPALDA_MAX_SEGUIDOS` = 2, contando los días previos de `diaAnterior.anterior`).
  - **H3 abajo y arriba**: cada sesión planificada tiene al menos un ejercicio de `ABAJO` y uno de `ARRIBA`, salvo `soloArriba`.
  - **H4 cobertura**: con 2+ días de gimnasio, cada mayor aparece como principal al menos una vez.
  - **H5 prioridades**: cada zona prioritaria en al menos 2 días no seguidos, si la semana tiene 2+ días de gimnasio no seguidos. Si no hay forma de cumplirla sin romper otra dura, pasa a blanda (`prioridadesLimitadas`).
  - **H6 tracción**: series de tracción ≥ series de empuje en la semana, y tracción en al menos `ceil(N / 2)` de los N días de gimnasio. El saldo es blando si el empuje de más ya está entrenado y las sesiones planificadas tienen tracción ≥ empuje.
  - **H7 espalda baja**: nada con `cargaEspaldaBaja` o demanda lumbar alta en los metadatos (suma `cua_01`) en días seguidos; un día con bisagra no lleva un remo que cargue la espalda baja.
  - **H8 sin repetidos**: ningún ejercicio repetido entre las sesiones planificadas de la semana (las hechas no cuentan).
- **Blandas** (no bloquean):
  - **S1 largo**: el día antes y el día después de un running_largo, sin piernas pesadas.
  - **S2 menores**: con 3+ días de gimnasio, cada menor al menos una vez (como principal); Gemelos 2 veces si la semana tiene running o running_largo.
  - **S3 volumen**: exposición semanal por zona prioritaria (`VOLUMEN_PRIORIDAD`: glúteos, piernas y abdomen 12–17, espalda 9–12, pecho 10–14, hombros 18–24, brazos 17–23); Glúteos hasta 15 con running (`GLUTEOS_MAX_CON_RUNNING`); cada mayor al menos 4,5 (`MAYOR_MIN_EXPOSICION`).
  - **S4 frecuencia**: con 3+ días de gimnasio, cada mayor en 2 días.
  - **S5 carga seguida**: un mayor con exposición de 6 o más (`EXPOSICION_ALTA`) en dos días seguidos.
  - **S6 espalda seguida**: espalda como principal en 2 días seguidos.

## 32. Focos de la semana

`utils/weekPlan/focos.js`, funciones puras. Conectado a la app desde el 18/12: lo usa `construirSemana` (sección 30) para decidir el foco de cada día de gimnasio. Tests: `utils/weekPlan/focos.test.js`.

### Focos (`FOCOS`)

| Foco | Qué trabaja | Nombre de la sesión |
|---|---|---|
| A · Cadera (glúteos) | Abajo cadera pesado, principal de empuje de cadera; arriba pecho + remo | Glúteos y Pecho |
| B · Rodilla (cuádriceps) | Abajo rodilla pesado; arriba hombros + tracción vertical | Cuádriceps y Hombros |
| C · Cadera (isquios + glúteos) | Abajo cadera pesado, principal de bisagra o curl; arriba remo + bíceps/tríceps | Isquios y Espalda |
| D · Liviano | Abductores, gemelos y core (sin piernas pesadas); arriba brazos + hombros | Abductores y Brazos |
| S1 · Solo arriba | Espalda + pecho + core (`soloArriba`) | Espalda y Pecho |
| S2 · Solo arriba | Hombros + brazos + espalda + core (`soloArriba`) | Hombros y Brazos |
| FA · Cuerpo completo | Cadera pesado + rodilla liviano; arriba tracción + press de hombros | `nombreSesion` de sus ejercicios |
| FB · Cuerpo completo | Rodilla pesado + cadera liviano; arriba pecho + tracción vertical | `nombreSesion` de sus ejercicios |
| FAP · Cuerpo completo | FA con pecho + remo y hombros sin empuje. Solo con prioridad de pecho | Glúteos y Pecho |
| AN · A sin espalda | Core en lugar del remo | Glúteos y Pecho |
| BN · B sin espalda | Core en lugar de la tracción | Cuádriceps y Hombros |
| BP · B sin espalda, con pecho | Pecho en lugar de hombros, si el día anterior ya los llevó | Cuádriceps y Pecho |
| BL · B sin espalda, hombros sin empuje | Laterales o vuelo posterior. Solo con prioridad de pecho | Cuádriceps y Hombros |
| CN · C sin espalda | Bíceps + tríceps | Isquios y Brazos |

Cada foco tiene `composiciones`: ejercicios representativos (3 series cada uno) con los que el auditor evalúa una sesión planificada antes de que exista la rutina real. D y S1 tienen una segunda composición para cuando aparecen dos veces (reemplazos). Las primeras composiciones no comparten ejercicios entre focos que pueden caer en la misma semana; la segunda D y los extras los cuida H8 (una combinación que repite se descarta). FA lleva el press de hombros y FB el pecho (un empuje y una tracción cada uno): así cumplen H4 en semanas de 2 días, H6 (tracción ≥ empuje) y H2 si van seguidos; son las composiciones que arma `elegirEjerciciosFoco` (sección 33).

### Cuántos y cuáles (`focosDeLaSemana(total, semanaNumero)`)

Total de días de gimnasio de la semana (hechos + los que faltan): 1 → FA o FB (alterna por `semanaNumero`: par FA, impar FB; si el de la semana no entra, el otro) · 2 → FA y FB · 3 → A, B, C · 4 → + D · 5 → + S1 · 6 → + S2. Lo hecho descuenta los focos que cubre (`focosQueCubre`): cadera pesada → A, C o FA; rodilla pesada → B o FB; piernas sin pesado → D; solo arriba → S1 o S2. Se prueban todas las formas de descontar.

### Asignación (`asignarFocos({ dias, hechos, diaAnterior, diaSiguiente, prioridades, semanaNumero })`)

- `dias`: la semana completa `[{ fecha, tipo }]` (para ver running_largo y días seguidos). Los que faltan son los de gimnasio sin entrenamiento hecho (y sin `pendiente: false`). `hechos`: `[{ fecha, sesiones }]` o entrenamientos `{ date, exercises }`, resumidos con `musculos.js`. `diaAnterior` / `diaSiguiente`: como en el auditor (domingo anterior, lunes siguiente si se conoce).
- Prueba las permutaciones de los focos que faltan, y las versiones sin espalda (`SIN_ESPALDA`), sobre los días que faltan. Poda los choques de días seguidos (`conflictosPar`), las rachas de espalda y la falta de tracción, y evalúa con `auditarSemana` completo. Se queda con 0 duras nuevas (las que ya estaban en lo hecho no cuentan) y ordena por: saldo de H6 sin compensar, cantidad de blandas, gravedad, focos livianos al lado del running_largo, menos focos sin espalda, menos extras y el orden de `ORDEN_FOCOS`.
- **Prioridades**: para cada zona que no queda en 2 días no seguidos (H5), suma un ejercicio de la zona (`EXTRAS_ZONA`, el primero que no esté ya en la semana y no rompa ninguna dura) en uno o dos días. Esas zonas vuelven en `extras` del día (ej.: `['brazos']`).
- **Principal A / B**: en orden de fecha (contando lo hecho), la primera vez de un patrón pesado es `'A'` y la segunda `'B'` (A y C son los dos de cadera: uno usa el principal A y el otro el B). D, S1 y S2: `null`.
- **Sin asignación válida**: cambia uno o más focos por D o S1 (aviso "Cambiamos algún foco por uno más liviano…"); si aun así no entra, uno o más días quedan como `descansoSugerido` (foco `null`) con aviso. Nunca devuelve una semana con violaciones duras.
- Devuelve `{ asignacion: [{ fecha, foco, nombre, extras, principal, soloArriba, variante, extrasIds }], avisos }`.

### Plan desde hoy

Para una semana empezada (primera semana parcial o "Rehacer desde hoy"), `dias` es la semana completa; lo ya entrenado entra como `hechos` (planificado o libre) y los días sin entrenar antes de hoy no son de gimnasio (quedan fuera del plan). Los días de gimnasio desde hoy son los que faltan. La cantidad de focos sale del total (hechos + que faltan), así que lo hecho descuenta. Con el domingo anterior como `diaAnterior`, el lunes no choca con lo que se hizo el domingo.

### Ejemplos (running_largo el sábado, semana empezando el lunes)

| Gimnasio | Prioridades | Focos (principal) |
|---|---|---|
| Lun, Mié, Vie | — / Glúteos / Glúteos + Piernas | Lun A (A) · Mié B (A) · Vie C (B) |
| Lun, Mié, Vie | Espalda + Brazos | Lun A (A) + brazos · Mié B (A) · Vie C (B) |
| Lun, Mar, Jue, Vie | cualquiera de las anteriores | Lun B (A) · Mar CN (A) · Jue A (B) · Vie D |
| Lun, Mié, Jue, Dom | cualquiera de las anteriores | Lun A (A) · Mié B (A) · Jue CN (B) · Dom D |

Con 3 días los tres focos son pesados, así que no siempre se puede evitar piernas pesadas al lado del largo (blanda S1); con 4, D cae al lado del largo.

### Tests (criterio de aceptación)

Todas las combinaciones de 1 a 6 días de gimnasio, con y sin running_largo en cada día libre, empezando el lunes (con y sin un domingo anterior de cadera pesada, y con una sesión libre de Hip Thrust y Remo el lunes) y empezando el jueves (con y sin esa sesión libre el miércoles), con prioridades `[]`, `['gluteos']`, `['gluteos','piernas']`, `['espalda','brazos']` y `['hombros','pecho']` → 0 violaciones duras (1468 semanas por prioridad). Además: cantidades, nombres, composiciones, lo hecho descuenta, el otro cuerpo completo, reemplazo, descanso sugerido y el auditor con el domingo anterior.

## 33. Ejercicios del bloque

`utils/weekPlan/ejerciciosFoco.js`, funciones puras. Conectado a la app desde el 18/12: `construirSemana` (sección 30) arma con esto la versión básica y la de máquinas. Reusa de `rutinas.js` `sinMejora` y `SEMANAS_BLOQUE`; de `routineGenerator.js` `isBasicEquip`, `excludedIds` y `historyScore`; de `superseries.js` `parCompatible`; `nombreSesion`; y de `focos.js` / `musculos.js` / `auditor.js` los focos, el resumen y el auditor. `pickForWeek` ya no se usa acá: dentro de un bloque no hay rotación semanal. Tests: `utils/weekPlan/ejerciciosFoco.test.js`.

### `elegirEjerciciosFoco({ foco, extras, extrasIds, principal, variante, minutos, prioridades, evitarEspalda, neverIds, conMaquinas, semanaConRunning, workouts, bloque, lunes, usadosEnLaSemana })`

Devuelve `{ foco, clave, ids, series: { [id]: n }, principales, nombre, pares: [[id, id]], huecos: { [hueco]: id }, bloque, avisos }`. `extrasIds` (de `asignarFocos`) es la pista del músculo del extra que ya se auditó; `prioridades`, para las series; `lunes`, para el estancamiento; `variante`, para el foco repetido en la semana.

**Estructura (`HUECOS_FOCO`)**: 3 de abajo (`ab1` principal pesado primero, patrones distintos) + 2 de arriba (`ar1` principal compuesto primero) + 1 complemento (`co1`).

| Foco | Abajo | Arriba |
|---|---|---|
| A | empuje de cadera pesado (glúteos) · curl o extensión de cadera · abducción/aducción | pecho (principal) · remo |
| B | sentadilla o zancada pesada (cuádriceps) · el otro patrón de rodilla · aducción/abducción/extensión de rodilla | press de hombros (principal) · tracción vertical |
| C | bisagra o curl pesado (isquios) · empuje o extensión de cadera (glúteos) · curl/abducción/aducción | remo (principal) · bíceps o tríceps |
| D | abducción · gemelos · core | hombros (laterales o vuelo posterior) · bíceps o tríceps |
| AN | como A | pecho (principal) · core |
| BN / BP / BL | como B | press de hombros / pecho / laterales o vuelo posterior · core |
| CN | como C | bíceps · tríceps |
| FA | cadera pesada · rodilla liviana (o curl si faltan isquios) · curl/abducción/aducción | remo (principal) · press de hombros |
| FB | rodilla pesada · cadera liviana · abducción/aducción/gemelos | pecho (principal) · tracción vertical |
| S1 | — | tracción vertical · pecho · face pull · core… |
| S2 | — | press de hombros · remo · bíceps · tríceps · laterales · core… |

- **Lo que admite cada foco** (`admitidosFoco`) sale de su composición en `focos.js`: los mismos patrones pesados, los mismos músculos principales de arriba, el mismo tipo de tracción (uno solo por día) y carga en la espalda baja solo en C. Así la sesión real cumple, en días seguidos (H1, H2, H7) y en la tracción por día (H6), lo mismo que auditó `asignarFocos`. Por eso FA y FB cambiaron de composición: FA = cadera pesada + rodilla liviana + remo + press de hombros; FB = rodilla pesada + cadera liviana + pecho + tracción vertical (FA lleva los hombros de la semana y FB el pecho).
- **Complemento**: el menor con menos series en la semana (de `usadosEnLaSemana`) que no esté ya en la sesión; Gemelos primero si la semana tiene running y todavía no van 2 veces. Bíceps y Tríceps solo en los focos que los tienen (C, D, S2).
- **Extras de prioridad**: un ejercicio de la zona reemplaza al complemento; si no hay, a un accesorio (primero de arriba y de músculos menores, después de mayores). El reemplazo tiene que dejar abajo y arriba, tracción si el foco la lleva y tracción ≥ empuje. Si la zona ya está en la sesión, no se toca. Si en el reintento de la semana todo lo cambiable está protegido, se suma como un ejercicio más (aviso).
- **Saltos**: 1 de pliometría al inicio de B y FB con running; ocupa un lugar.

**Minutos** (`EJERCICIOS_POR_MINUTOS` de `utils/correr/textos.js`, `huecosSesion`): 30 → 4 (2 + 2) · 45 → 5 (3 + 2) · 60 → 6 · 75 → 6 · 90 → 7 (segundo complemento), 3 series cada uno. Con 75 y 90, 4 series en el principal de abajo y en los de zonas prioritarias. Se recorta en este orden: abajo 1, arriba 1, arriba 2, abajo 2, abajo 3, complementos (la tracción no se pierde con los saltos). Es la única tabla (la de las plantillas, 75 → 7 y 90 → 8, se reemplazó).

**Tracción ≥ empuje** se cumple en la semana. Las sesiones con tracción la igualan al empuje (si un empuje tiene 4 series, la tracción sube a 4). En los focos sin espalda el empuje queda en 3 series, y con un margen semanal menor que 3 no se eligen fondos (`sinFondos`). Los focos sin tracción ni empuje previsto (D, CN) no llevan press.

**Espalda baja**: carga en la espalda baja solo en los ejercicios de abajo de C y CN (la bisagra); ningún remo que cargue la espalda baja. `evitarEspalda` saca los de `cargaLumbar` (6 ejercicios, sección 36) y `neverIds` los de la lista "nunca".

**Equipo**: principales, saltos y accesorios, solo básico; con `conMaquinas`, los accesorios primero de máquina. **Tracción: básico primero y, si no alcanza, cualquiera** (polea, barra de dominadas): el catálogo tiene solo dos tracciones básicas (Remo con Mancuerna y Remo en prono, horizontales) y ninguna vertical, y sin esto no se pueden cumplir a la vez H2 (espalda alternando), H6 (tracción casi todos los días) y H8 (sin repetir) con 4 a 6 días.

**Orden**: principales por nivel (A, B…), historial y id; accesorios por menos series del músculo en la semana, historial, nivel (B, C, A, D) e id. Los accesorios de abajo prefieren los livianos (los pesados quedan libres para cambiar un principal).

**Pares (superseries)**: abajo 1 ↔ arriba 1 · abajo 2 ↔ arriba 2 · abajo 3 ↔ complemento (en S1/S2, de a dos); saltos sueltos al principio. `parPlanOk(a, b)` = `parCompatible` (registro: inferior + superior o empuje + tracción, sin el mismo patrón, nunca dos con `cargaEspaldaBaja`) y nunca una pierna unilateral (zancadas, búlgaras, step-ups) con un ejercicio de pie que pida mucha estabilidad de tronco (`PIDEN_ESTABILIDAD`: press de hombros unilateral, y los remos inclinados con `cargaEspaldaBaja`). Al elegir un accesorio se prefieren los que forman par con su compañero; si el par no es compatible se cruza (abajo 1 ↔ arriba 2, abajo 2 ↔ arriba 1) y si tampoco, quedan sueltos. `ids` va en ese orden: saltos, pares, sueltos. El registro arma los pares por posición (1 + 2, 3 + 4…): con saltos al principio, al conectar habrá que pasarle los pares (`pares`).

**Principal 'A' / 'B'**: es parte de la clave del bloque (`claveFoco`: `'A·A'`, `'C·B'`). A (empuje de cadera) y C (bisagra o curl) ya tienen principales distintos; un foco que se repite en la semana no repite ejercicios (`usadosEnLaSemana`).

### Bloque de 6 semanas

`bloque = { numero, inicio (lunes), ejercicios: { [clave]: { ids, huecos, series, principales, desde } }, anterior }`. `bloqueDeLaSemana(bloque, lunes, inicioPlan)` cuenta las semanas desde el lunes de `plan.inicio` (semanas 1-6 = bloque 1, 7-12 = bloque 2; sin inicio, desde el `inicio` del bloque guardado) y abre uno nuevo con `ejercicios: {}` y `anterior` = los del bloque que termina. Un bloque viejo (por plantilla) se convierte (sección 29, `heredados`). La versión con máquinas se guarda con clave propia (`·M`) y recibe los principales de la básica (`principalesFijos`).

- Dentro del bloque, cada foco lleva **siempre los mismos ejercicios**: se arman la primera vez y se guardan (también lo que pusieron los extras). Si el foco cambia de letra de principal, se reusa el guardado del mismo foco si no choca con la semana.
- Excepciones: un principal estancado (`sinMejora` desde que se eligió, `desde`) cambia por otro en cualquier semana (aviso; si no hay otro libre, sigue); un ejercicio que deja de pasar los filtros (nunca, `evitarEspalda`) se reemplaza.
- Bloque nuevo: los principales siguen si no están estancados; los accesorios (y el complemento) se eligen distintos de los del bloque anterior si hay opciones.

### `elegirEjerciciosSemana({ asignacion, dias, hechos, diaAnterior, prioridades, minutos, evitarEspalda, neverIds, conMaquinas, workouts, bloque, lunes, inicio, principalesPorFecha })`

Arma las sesiones de la `asignacion` de `asignarFocos` en orden de fecha, sin repetir ejercicios (ni los ya hechos esta semana, de `hechos`) (los guardados del bloque se reservan primero), y audita la semana real (`semanaParaAuditarReal`). Si queda alguna violación dura: si faltan mayores o zonas (H4, H5), en el reintento se prefieren (y después se protegen de los extras, acumulándolos); si no, prueba otros accesorios en los días con problemas. Devuelve `{ sesiones, bloque, auditoria, avisos }`.

### Ejemplo: 4 días, 60 min, prioridades Glúteos + Piernas, running_largo el sábado

| Día | Foco · nombre | Ejercicios (músculo · series) | Pares |
|---|---|---|---|
| Lun | B · Cuádriceps y Hombros | Pogos (saltos de tobillo) (Gemelos · 3) · Sentadilla goblet (Cuádriceps · 3) · Press hombros (Hombros · 3) · Estocada en el lugar (Cuádriceps · 3) · Dominadas (Espalda · 3) · Apertura y cierre de piernas con tobilleras (Aductores · 3) | Sentadilla goblet + Press hombros · Estocada en el lugar + Dominadas |
| Mar | CN · Isquios y Brazos | Peso muerto B-stance (Isquios · 3) · Curl mancuernas (Bíceps · 3) · Puente de Glúteo (Glúteos · 3) · Copa tríceps (Tríceps · 3) · Abducción en cuadrupedia (Abductores · 3) · Elevación de talones de pie (Gemelos · 3) | Peso muerto B-stance + Curl mancuernas · Puente de Glúteo + Copa tríceps |
| Jue | A · Glúteos y Pecho | Hip Thrust (Glúteos · 3) · Press inclinado mancuernas (Pecho · 3) · Patada de glúteo (Glúteos · 3) · Remo con Mancuerna (Espalda · 3) · Hip Abduction de pie con banda (Abductores · 3) · Mountain Climber (Abdominales · 3) | Hip Thrust + Press inclinado mancuernas · Patada de glúteo + Remo con Mancuerna |
| Vie | D · Abductores y Brazos | Abducción con banda (Abductores · 3) · Elevaciones laterales (Hombros · 3) · Elevación de talones sentada (Gemelos · 3) · Curl martillo (Bíceps · 3) · Reverse Crunch (Abdominales · 3) · Plancha Copenhague (Aductores · 3) | Abducción con banda + Elevaciones laterales · Elevación de talones sentada + Curl martillo |

Duras: ninguna. Blandas: S3 Glúteos (exposición 25,5 de la zona; 19,5 del músculo con running, máximo 15) y Piernas (30); S4 Cuádriceps, Isquios y Pecho en 1 día.

### Criterio de aceptación (tests)

`asignarFocos` + `elegirEjerciciosSemana` + auditor en todas las combinaciones de 1 a 6 días de gimnasio, 30/45/60/75/90 minutos, prioridades `[]`, `['gluteos','piernas']`, `['espalda','brazos']`, con y sin running (largo en el primer día libre) y con y sin `evitarEspalda` (7560 semanas): 0 violaciones duras, ningún ejercicio repetido, ningún par incompatible, tracción ≥ empuje en cada sesión con empuje. El único caso que suma un ejercicio de más es 2 días a 30 minutos con Espalda + Brazos (4 ejercicios no alcanzan para los 6 mayores, brazos en 2 días y tracción en cada sesión con empuje). Además: estructura por minutos, saltos, extras, complemento, filtros, pares, bloque (mismos ejercicios en las semanas 1 a 6, accesorios nuevos en la 7 con los mismos principales, principal estancado cambiado, "nunca" reemplazado).

## 34. Fase 1. Validación final y recuperación

La entrada común de semana nueva, edición, actualización de reglas y regeneración explícita es construirSemana. El selector devuelve candidatos internos y su auditoría. Solo construirSemana decide si se incorporan al documento. Se mantiene REGLAS_SEMANA = 4 para conservar semanas válidas. Registrar fuerza no regenera automáticamente el resto de la semana.

### F01. Qué se acepta

- variantesRegistro proyecta la rutina básica, la corta, las máquinas y las secuencias de activación y desactivación hasta agotar los estados alcanzables (máximo 32 por día, con rechazo si se excede) con las funciones del registro y sus series prescritas. normalizarSesion respeta también el mapa de series si recibe una rutina con ids. Las modificaciones manuales durante el registro quedan fuera de esta validación.
- validarVariantes compara las infracciones con las del historial sin candidatos, incluido el domingo anterior cuando corresponde. Solo exime coincidencias exactas de conflictos locales H1/H2/H7 entre hechos y el mismo conjunto de fechas históricas sin tracción de H6. H4, H5 y el balance semanal de series H6 siempre deben resolverse cuando se agregan sesiones. Si los intentos se agotan sin solución, se informa la incompatibilidad. Descarta listas vacías, ejercicios sin series, desconocidos, excluidos o repetidos. Al seleccionar máquinas se reservan también los ejercicios básicos de otros días.
- Para cubrir combinaciones mixtas, H8 usa la unión de opciones de cada fecha. H1, H2, H3 y H7 se verifican con cada opción y cada par vecino. H4 y H5 se comprueban minimizando por día la cobertura de cada músculo o zona. Para H6 se minimizan por separado el saldo tracción menos empuje y la presencia de tracción. Esto funciona por la forma actual de las reglas. Revisar esta reducción si cambian las reglas.
- Se evalúan hasta tres propuestas semanales. Primero ambas variantes de equipo, luego una selección común básica y finalmente una selección básica de 30 minutos si la duración original era mayor. Cada llamada al selector tiene hasta seis intentos. El último recurso conserva los focos y todas las restricciones. Si falla, los gimnasios nuevos afectados quedan con noDisponible, sin rutina ni cambios al bloque previo. Se conserva el historial y se ofrece revisar el plan. Las sesiones sin propuesta no computan como obligatorias.

### F02 y R04. Estados visibles

El tipo original y las ediciones se conservan. descansoSugerido se interpreta como descanso efectivo en Inicio y Mi semana. Hoy evita ofrecer un pendiente encima de ese descanso. descansoAplicado identifica los nuevos descansos exentos incluso cuando se cierre la semana. Los mínimos de semanas antiguas cerradas sin esa marca conservan el criterio previo. No hay migración del historial.

getNeverList devuelve ids normalizados y origen de caché de Firestore. Una ausencia confirmada por el servidor equivale a lista vacía. Una ausencia solo local, datos mal formados o lectura rechazada bloquean el armado. useNeverIds separa cargando, lista, cache y error por usuario y permite reintentar. El cuestionario serializa cambios de exclusiones antes de guardar. Los cuatro puntos de escritura de semanas de planSync exigen una lista explícita válida. Una lectura fallida no borra semanas existentes.

### Lectura v4 y duración efectiva

revisarSemanaActual genera una vista de la semana actual, separada del original usado para guardar. Valida las sesiones pendientes con las exclusiones, los entrenamientos reales y el domingo anterior. Los días pasados sin hacer no completan la cobertura de las sesiones futuras. Si la propuesta futura conjunta falla, se ocultan las rutinas afectadas y se permite “Actualizar rutinas pendientes” en Mi semana. El botón llama a rehacerSemana con conservarEdiciones. Se respetan los días pasados y entrenados. El guardado habitual del cuestionario mantiene su comportamiento anterior. Sin tocar el botón no se escribe la revisión ni se regenera por registrar. Las semanas cerradas no se revisan.

Cuando se usa la alternativa de 30 minutos, rutinaGuardable registra minutosSolicitados y minutosGenerados. textoAdaptacion explica la diferencia en Inicio, Hoy, Mi semana y el registro. El cuestionario conserva la duración solicitada. La duración real registrada y la elección manual de la versión corta siguen siendo independientes.

### Caso de regresión del 17 al 19 de diciembre de 2026

Simulación local en utils/weekPlan/estabilizacion.test.js. Plan de fuerza iniciado el jueves, gimnasio jueves a sábado, 60 minutos, sin prioridades ni exclusiones. Se usó abs_05 como aproximación abdominal al V-up con fitball, que no se identificó con ese nombre en el catálogo. Las cargas y repeticiones son ficticias. Se desconocen los ejercicios y las respuestas reales del viernes.

El jueves suma tres series de glúteos, espalda, hombros, gemelos, isquios y abdominales, cuatro de cuádriceps, patrón pesado de cadera, tres de tracción horizontal y tres de empuje. Al contrastar el viernes originalmente generado en esta simulación con el jueves realizado aparecen H2 por hombros consecutivos y H4 por falta de pecho. Es una comparación de diagnóstico, sin cambiar la semana guardada.

Al rehacer explícitamente desde el viernes se obtiene Espalda y Pecho con Dominadas, Press inclinado mancuernas, Face Pull, Mountain Climber, Reverse Crunch y Giros rusos. El modelo registra una dirección de tracción horizontal el jueves, vertical el viernes y horizontal el sábado, sin repetir el ejercicio de espalda entre vecinos. H2 lo permite y la auditoría del ejemplo queda sin infracciones duras. Eso no confirma la rutina real ni garantiza recuperación suficiente. Con dos sesiones ficticias previas del 8 y 11 de diciembre para esp_01 y pec_02, el esfuerzo 6 permite dos sugerencias de aumento y 9 las frena. Se usa historial por ejercicio y esfuerzo global reciente, sin modelar fatiga muscular localizada.

> Desde la Fase 3 el viernes de este caso es Cuádriceps y Pecho, sin espalda como principal (sección 36). Lo anterior y la propuesta que sigue quedan como antecedente.

### Propuesta para aprobar en otra fase

H6 exige tracción en al menos dos de tres días y tantas series de tracción como de empuje. H4 exige cubrir seis grupos mayores desde dos días. H5 exige dos estímulos no consecutivos si hay días separados, que aquí solo pueden ser jueves y sábado. H2 permite alternar dirección para espalda incluso tres días consecutivos. La combinación reduce el margen disponible sin obligar por sí sola a entrenar espalda los tres días.

Evaluar primero jueves y sábado como días de tracción, evitando espalda el viernes cuando sea viable. Comparar esa distribución con limitar la excepción H2 a dos días seguidos y ajustar H6 y la cobertura a la disponibilidad efectiva o a una ventana móvil de siete días. Acordar qué regla prevalece en conflictos y cuándo una sesión real divergente debe disparar una propuesta de revisión. Ningún cambio de H2, H6 ni replanificación automática se implementó aquí.

## 35. Biblioteca: modelo de clasificación (Fases 2 y 2b, cerradas; conectado en la Fase 3)

Los metadatos anatómicos y biomecánicos de los 110 ejercicios. Desde la Fase 3 los usan el auditor y los focos (series directas, exposición y demanda lumbar), el filtro de espalda y el nombre de las sesiones. La progresión, la duración y las alternativas en pantalla siguen leyendo solo `data/exercises.js`.

- **`data/exerciseMetadata.js`**: `MUSCULOS` (músculos del modelo y la categoría de `MUSCLE_GROUPS` que les corresponde; `[]` si la app no tiene una, como el tibial anterior) y `EXERCISE_METADATA` por id. Guarda solo lo que el catálogo no dice; no repite nombre, `muscle`, nivel, unidad ni marcas de espalda.
- **`data/exerciseSources.js`**: las fuentes, qué se leyó de cada una (`texto`, `resumen` o `extracto`) y qué respaldan.
- **`utils/exerciseModel.js`**: los vocabularios y `clasificarEjercicio(entrada)`, la única lectura. Devuelve `{ id, estado, origen, muscle, tipo, faltantes, listas, datos }` sin modificar la entrada. También `sePuedeHacerCon(entrada, elementos)` (`null` si no se conoce el equipo) y `mismaFamilia(entrada)`.

**Reglas del modelo**

- `patron` es anatómico; el `pattern` del catálogo es el agrupamiento del motor. Ejemplo: `curl_femoral` es flexión de rodilla en el primero y va con la cadera en el segundo.
- Principales, secundarios y estabilizadores son papeles, no porcentajes. La movilidad no tiene: dice qué estira.
- `columna` separa `cargaExterna`, `demandaLumbar` y `tronco`. `cargaLumbar` (filtro de espalda) = `cargaExterna` alta; H7 suma `demandaLumbar` alta a `cargaEspaldaBaja`. Ningún valor significa "seguro para una lesión".
- `equipo` es una lista de alternativas; cada una tiene los elementos que hacen falta a la vez.
- `ejecucion: 'variable'` + `opciones`: el ejercicio admite más de una forma (8 casos). Si cambia la posición, `apoyo` es `'variable'`. Estabilidad y columna son las de la forma más exigente, y la nota lo dice.
- `decision`: pregunta abierta sobre la clasificación. `aplazado`: cambio del catálogo ya acordado para después; no afecta el estado.

**Atributos para las fases siguientes (Fase 2b).** Son datos listos; hoy no cambian ningún cálculo, salvo los músculos por grupo.

| Atributo | Qué es | Lo va a usar |
|---|---|---|
| `region` | `inferior`, `superior`, `core`, `cuerpo_completo` o `movilidad`. Coincide con `ABAJO` y `ARRIBA` de `weekPlan/musculos.js`. `cor_05` es `cuerpo_completo`; el motor lo trata como core | Sin uso todavía |
| `porLado` | `true` si cada serie se hace una vez por lado. Unilaterales, asimétricos y variables, siempre; alternados y movilidad, según `unilateral` del catálogo. La duración de la sesión se sigue calculando como antes | Fase 5 |
| `progresion` | `{ vias, carga, base }`. `vias` va en orden de preferencia; en los de segundos la primera es `tiempo` y no hay `repeticiones`. `carga` es qué se incrementa. `base` es siempre `'heuristica'`. No es la escalera de `utils/progression.js` | Fase 7 |
| `alternativasIds` | Hasta 3 ids, del más cercano al menos. Mismo tipo, un principal en común y patrón compatible. `[]` si el catálogo no tiene uno. No reemplaza al `alt` del catálogo | Fase 5 y registro |

- `alternativasDe(entrada)` devuelve `[{ id, cambiaEquipo, equipo, estabilidad }]`. `equipo`: `igual`, `sin_equipo`, `sin_maquina`, `sin_barra` u `otro`. `estabilidad`: `mas`, `menos` o `igual` (`null` en movilidad). Se calculan de los metadatos; no se guardan.
- `problemasAlternativa(id, altId)` dice por qué una no sirve: `mismo`, `tipo`, `musculo` o `patron`. `patronesCompatibles` tiene los grupos de patrones, que son heurísticos. Para comparar músculos, la porción clavicular cuenta como pectoral mayor y el aductor mayor como aductores.
- Sin alternativa coherente: `gem_01`, `gem_06`, `cor_03`, `cor_05`, `mov_07`, `mov_10` y `mov_11`. Un test comprueba que ningún ejercicio del catálogo cumple las condiciones; si se agrega uno que sí, el test falla y hay que completarlo.
- Los `alt` del catálogo que no existen o no son coherentes están en el inventario, "Alternativas propuestas".

**Qué es heurística (criterio del motor, no un dato medido)**

- `tecnica`, `estabilidad`, `exigencia`, `progresion` y las alternativas, siempre. `columna`, salvo con `base: 'evidencia'`.
- `confianza: 'heuristica'`: toda la clasificación se aceptó sin fuente directa (`cor_04`, `mov_01`). Las otras confianzas son `alto` (al menos una fuente del mismo ejercicio), `medio` (variantes cercanas, o solo un extracto de ACE) y `pendiente` (hoy ninguno).
- La intensidad prescrita no se guarda: depende de series, reps, peso y esfuerzo.

**Estados**

- `completo`.
- `parcial`: lado, apoyo, validación o una lista sin definir; una `decision` abierta; o un ejercicio del que solo se conoce el músculo. Hoy no hay ninguno en el catálogo.
- `desconocido`: ni el músculo.
- Un id viejo usa los datos del actual (`EXERCISE_ALIASES`). Una alternativa `alt-…` se reconoce solo por nombre exacto, actual o anterior. Un ejercicio propio nunca se asocia por el nombre ni recibe músculos inventados.

**Listas vacías:** `[]` = se revisó y no hay ninguno relevante; `'sin_definir'` en lugar de la lista = no se sabe (hoy no hay ninguna). `clasificarEjercicio(...).listas` lo devuelve por papel: `'definido'`, `'ninguno'` o `'desconocido'` (`null` en movilidad). Una lista desconocida deja el ejercicio en `parcial`.

**Vocabularios oficiales** (`utils/exerciseModel.js`): `PATRONES_ANATOMICOS`, `ACCIONES`, `APOYOS`, `LADOS`, `FAMILIAS`, `ELEMENTOS_EQUIPO`, `CONFIANZAS`, `REGIONES`, `VIAS_PROGRESION` (carga, repeticiones, tiempo, rango, tempo, unilateral, palanca, inestabilidad, altura) y `CARGAS` (barra, mancuerna, kettlebell, maquina_polea, banda, tobillera, peso_corporal, sin_carga); los músculos, en `MUSCULOS`. Un valor nuevo se agrega primero ahí: los tests fallan ante uno fuera de lista.

**Nombres anteriores** (`EXERCISE_NOMBRES_ANTERIORES`, `data/exercises.js`). Diez ejercicios cambiaron de nombre con el mismo id:

| ID | Nombre anterior | Nombre actual |
|---|---|---|
| `isq_01` | Peso Muerto | Peso muerto convencional |
| `isq_03` | Sentadilla punta pies elevados | Sentadilla con puntas sobre disco |
| `cua_06` | Sentadilla talones elevados | Sentadilla con talones sobre disco |
| `glut_reverse_frog` | Reverse Frog | Reverse frog en banco |
| `glut_abd_pausa` | Abducción con pausa | Plancha lateral en banco con abducción |
| `tri_04` | Tríceps banda elástica | Extensión de tríceps con banda hacia abajo |
| `abs_02` | Plancha con flexión | Plancha arriba-abajo |
| `abd_02` | Abducción piernas tobilleras | Apertura y cierre de piernas con tobilleras |
| `glut_patada_lateral` | Patada lateral con tobillera | Patada lateral con tobillera (de pie o de costado) |
| `abi_04` | Scissors Abs | Tijeras (frontal o cruzada) |

- El catálogo sigue guardando el nombre viejo en el `alt` de `cua_09`, `tri_06`, `abs_01` y `abs_05`. Se resuelve con `indicePorNombre` y se muestra con `nombreActual`.
- `indicePorNombre` (un nombre actual gana sobre uno anterior) lo usan `getExerciseUnit`, `resolveExerciseTipo`, `groupExercises`, el cambio a la alternativa en `FuerzaFlow` y `clasificarEjercicio`.
- `coincideNombre` hace que los buscadores encuentren por los dos nombres: Biblioteca, armado de rutinas, reemplazo de un ejercicio, progresión por ejercicio y "Ejercicios que no hacés".
- `normalizeExerciseEntry` y `normalizeRoutine` muestran el nombre actual al leer el historial, el entrenamiento en curso y las rutinas. Firestore no se reescribe. Un ejercicio propio con un nombre viejo no se toca.

**Informes:** `docs/biblioteca/INVENTARIO.md` y `docs/biblioteca/REFERENCIAS.md`. Se rehacen con `node scripts/generar-biblioteca.mjs` después de editar los metadatos; no se editan a mano.

**Test de regresión** (`data/exerciseMetadata.test.js`): compara con `data/__fixtures__/fase1.json` el catálogo campo por campo y la progresión de cada ejercicio. Las semanas del plan ya no se comparan ahí: la Fase 3 las cambió a propósito y se miden con el simulador (sección 36).

**Quedó pendiente después de la Fase 3**

- Por decidir: reemplazar los `alt` incoherentes o inexistentes por las alternativas propuestas (cambia pantallas), incluido el texto secundario y el `alt` de `abd_02`.
- Redundancia por `familia`, que el motor todavía no mira.
- `abi_02` no tiene carga externa alta: no entró en el filtro.


**Paso aparte** (cambia las rutinas): pasar `gem_01` a pliometría y crear "Tijera cruzada" como ejercicio nuevo.

## 36. Fase 3: modelo muscular y recuperación

Cerrada el 18/12/2026, en 5 etapas. La referencia funcional es `docs/ESPECIFICACION_MOTOR.md` v1.1 (la sección 19 tiene el motivo de cada cambio). `REGLAS_SEMANA` sigue en 4: las semanas guardadas no se rehacen solas.

### Decisiones

1. **Prioridades de pecho y abdomen** (`c893fec`): con pecho, los cuerpos completos usan FAP. Ya no hay semanas sin plan.
2. **Auditor** (`35ee3ec`): formato nuevo. Una prioridad que no entra en 2 días separados sin romper otra dura queda en `prioridadesLimitadas`, con aviso.
3. **Catálogo y filtro de espalda** (`fd595a9`): `adu_04` pasa a Cuádriceps; `abd_02`, a Aductores; `gem_06` sigue en Gemelos con `pattern` dorsiflexion, no suma series ni se elige solo. `CARGA_LUMBAR_IDS`: `cua_01`, `isq_01`, `glut_03`, `esp_02`, `cor_05`, `cor_06`.
4. **Conteo en dos capas** (`a73b940`): series directas y exposición (sección 31). `GRUPO_DE_MUSCULO` traduce los músculos del modelo a los grupos de la app; psoas, rotadores externos de cadera, tibial, peroneos, serrato, flexores del antebrazo y trapecio superior no tienen grupo y no suman.
5. **Espalda y tracción** (`9b6d454`): H2 con tope de racha, S6, H6 por mitad de días y focos AN, BN, BP, BL y CN.

### Umbrales

El rango de S3 sale de 9–12 series directas multiplicadas por la relación mediana exposición/directas de cada zona: glúteos 1,42 · piernas 1,38 · espalda 1 · pecho 1,19 · hombros 2 · brazos 1,94 · abdomen 1,44. Glúteos con running: 12–14 directas daban 13,5–15 de exposición, por eso 15. Mayor no prioritario: 3 directas daban unos 4,5. S5: 6 de exposición equivale a dos ejercicios directos de 3 series. Son criterios del motor, no datos medidos.

### Rehacer lo pendiente

"Actualizar rutinas pendientes" (`ActualizarRutinas`, Mi semana) está siempre que `hayPendientes(dias, hoy, workouts)`: queda algún día de gimnasio sin entrenar desde hoy, y hoy cuenta mientras no haya fuerza registrada. Un cardio de hoy no lo impide. Llama a `rehacerSemana` con `conservarEdiciones`; los días entrenados no se tocan.

El gimnasio corto del día extra se ofrece solo si no choca con los días de al lado ni arma 3 días seguidos de espalda.

### Simulador

`node scripts/simular-semanas.mjs` arma con el motor real 7 escenarios (E1 es la semana real del 17/12) y las 119 combinaciones de 2 a 6 días, sin prioridades, con pecho y con abdomen. `--guardar foto.json` guarda la medición y `--comparar foto.json` muestra las diferencias. Fotos: `scripts/fotos/antes.json` (antes de la Fase 3) y `scripts/fotos/fase3.json` (al cerrarla). No usa Firebase.

| En 119 semanas | Sin prioridades | Pecho | Abdomen |
|---|---|---|---|
| Días perdidos | 0 → 0 | 15 → 0 | 0 → 0 |
| Semanas sin plan | 0 → 0 | 35 → 0 | 55 → 0 |
| Espalda 3+ días seguidos | 34 → 0 | 34 → 0 | 24 → 0 |
| Espalda 2+ días seguidos | 93 → 11 | 69 → 6 | 63 → 11 |
| Blandas | 301 → 353 | 305 → 437 | 270 → 481 |

Las blandas suben porque S5 y S6 son nuevas y porque hay semanas que antes no tenían plan.

### Límites conocidos

- Las semanas que siguen con espalda 2 días seguidos son las de 2 días de gimnasio pegados y algunas de 6 días.
- Hombros junto con glúteos, piernas o pecho, en 3 días seguidos: una de las dos prioridades queda una sola vez o en días pegados.
- Un press de más a mitad de semana todavía puede quitar un día en pocas combinaciones (de 1 a 3 de unas 100 por caso probado).
- 7 días de gimnasio con prioridad de pecho: no hay una semana completa válida.

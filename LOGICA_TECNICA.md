Última actualización: 2026-12-17 · commit 3ff79c2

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
9. Rutina de regreso
10. Aviso de inactividad
11. Semana de descarga
12. Duración de la sesión de fuerza
13. Cardio y clase
14. Generador de rutinas
15. Sugerencia diaria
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
26. Motor del plan: carrera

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
- **Fechas futuras**: se ignoran en racha, progreso, running y rutina de regreso. Excepciones en la sección 24.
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
- **`data/plan`**: `{ version: 1, respuestas, actualizadoEl }` (cuestionario, sección 25, `savePlanAnswers`) + `{ estado, motorVersion, generadoEl, factibilidad, semanas }` (motor, sección 26, `savePlanGenerado`). Las dos funciones usan setDoc con merge y escriben solo sus campos; `getPlan` lee el documento.
- **`data/settings`**: `{ deloadActive, restTimerSeconds, coverUrl }` (+ `deloadsCompleted` legacy, que ya no se escribe ni se lee). Si no existe se usa `DEFAULT_SETTINGS` (`utils/profileLoad.js`): `{ deloadActive: false, restTimerSeconds: 90, coverUrl: '' }`.
- **`data/profile`**: lo escriben `updateProfile` (solo los campos recibidos, `setDoc` merge) y `completeOnboarding`. Campos y lectores en `CONTEXTO.md`.
  - `inactividad = { motivo: 'enfermedad'|'lesion'|'estres'|'descanso'|'sin_respuesta', lastWorkoutDate, days, answeredAt }`.
  - `semanasJustificadas = { [lunes]: 'viaje'|'enfermedad'|'lesion'|'otro' }`, solo lectura.
  - `ultimoCorteVisto = 'YYYY-MM-DD'`.
- **`data/favorites` y `data/never`**: `{ ids }`. `getNeverList` se usa; `getFavorites`, `toggleFavorite` y `toggleNever` no tienen llamadores.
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
- **Valores por defecto** (los usuarios nuevos no tienen `nivel`, `diasSemana`, `objetivo` ni `lesiones` hasta que guardan el cuestionario del plan, sección 25): `getWeeklyGoal` y la sugerencia diaria usan 3 días; `getRestTimer(undefined)` = 90 s; `isBeginner(undefined)` = false. Cubierto por `profileDefaults.test.js`.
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
  - `draftHasRealContent`: fuerza con al menos 1 ejercicio, o cardio/clase con algún dato. Si lo tiene, muestra el modal "¿Continuás donde lo dejaste?" con Continuar y Descartar. Cerrarlo no descarta.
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
- **Nada modifica la precarga**: ni la descarga, ni el modo regreso, ni la fatiga. Única excepción: la Rutina de regreso, cuando se eligió "Empezar" (sección 9).
- **Unidad** (`getExerciseUnit`): busca en este orden y no detecta por substring del nombre:
  1. `unit` del registro;
  2. catálogo por id;
  3. catálogo por nombre exacto;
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
  - No hay aviso de lesión: `utils/lesiones.js` solo exporta `lesionesYesFor` (la usa el cuestionario del plan para guardar `lesionesYes`); `lesiones` / `lesionesYes` no los lee ningún cálculo.
- **Descanso**: `InlineRestTimer` por ejercicio. Duración `exData.restSecs ?? getRestTimer(profile.objetivo)`. `getRestTimer` = `OBJETIVO_PARAMS[objetivo].restSec ?? 90`:

  | Objetivo | Descanso |
  |---|---|
  | Tonificar | 75 s |
  | Masa | 105 s |
  | Fuerza | 210 s |
  | Resistencia | 52 s |
  | Bienestar | 75 s |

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
  - Expone `hasHistory`, `suggest`, `suggestType`, `pattern`, `workingStart`, `newWeight`, `effectiveThreshold`, `jumpBonus`, `nextWeight`, `repsMin`, `repsThreshold`, `ladderWeight`, `returnActive`, `preGapLevel`, `useReturnRule`, y además **`setIndex`** (a qué serie de la precarga se aplica; null si no hay opción válida) y **`options`** (`{ weight, reps, defaultKey }`, los valores de cada opción).
  - Tests: `utils/progression.test.js` (aproximación, escalera, doble progresión, bono, regreso, peso corporal, segundos, "+ Serie" y la regla de no bajar el peso), `utils/progressSet.test.js` y `components/registro/FuerzaFlow.test.js` (serie verde sin filas nuevas).
- **`OBJETIVO_PARAMS`**: solo se usa `restSec`. `sets`, `repsMin` y `repsMax` no los lee nadie (ver deuda).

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

## 9. Rutina de regreso

`utils/returnRoutine.js`, tarjeta en `Inicio.jsx`, reducción en `FuerzaFlow.applyReturnReduction`.

- **Disparo** (`getReturnTrigger`): pasaron `RETURN_MIN_DAYS = 15` días o más desde el último workout `type === 'fuerza'`, ignorando fechas futuras. Sin ningún workout de fuerza, no se dispara.
  - Se evalúa después de "ya entrenó hoy" y reemplaza al resto de la sugerencia diaria: `{ type: 'regreso', daysSince, lastStrengthDate, reductionPct, generatedIds, muscles }`.
  - Si no se pudo armar ningún ejercicio, devuelve `null` y sigue la sugerencia normal.
- **Ejercicios**: solo de tipo 'fuerza' (el pool de `pickSlotMuscles` y el del generador los filtran). `generateRoutine` con `equip: 'Gym completo'`, `neverIds`, `referenceDate = lastStrengthDate` y `patternsByMuscle`. Un ejercicio A/B por hueco:

  | Hueco | Músculo | Patrones |
  |---|---|---|
  | Rodilla | Cuádriceps | `sentadilla`, `zancada` |
  | Cadera posterior | Isquios o Glúteos | `bisagra`, `empuje_cadera` |
  | Empuje | Pecho u Hombros | `empuje_horizontal`/`empuje_vertical` (Pecho); `empuje_vertical` (Hombros) |
  | Tracción | Espalda | `traccion_vertical`, `traccion_horizontal` |
  | Core | Abdominales o Core & Estabilidad | `core_flexion`, `core_antiextension`, `core_rotacion`, `carga` |

  Entre dos músculos posibles gana el de mayor `historyScore`; en empate, el primero.
- **Reducción** (`getReturnReductionPct`):

  | Días desde el último fuerza | Base |
  |---|---|
  | 15–28 | 10 % |
  | 29–56 | 15 % |
  | 57 o más | 20 % |

  - +5 si `nivel` empieza con "principiante" (`isBeginner`).
  - +5 si `inactividad.motivo` es enfermedad o lesión y `inactividad.lastWorkoutDate >= lastStrengthDate`.
  - Máximo 30 %.
- **Aplicación**: solo al tocar "Empezar". `detail.regreso = { pct, days }`. Por serie se aplica `reduceWeight` = `min(w, floorWeight(w×(1−pct/100)))`. Series y reps no cambian; peso vacío o 0 queda igual.
  - Se muestra "🔁 Regreso: pesos −X %".
  - Se guarda `regreso: true, regresoPct`. Cuenta como una sesión normal.
- **"Hoy no"**: guarda `regreso_dismissed_{uid}` = hoy y recalcula con `skipReturn: true`.
- **Caché**: la sugerencia cacheada lleva `skipReturn` y un `profileKey` (`nivel|motivo|lastWorkoutDate`); si cambian, se recalcula.
- **`getNeverList`**: se pide con un tope de 3 s y, si falla, se usa `[]`.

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
- **Alcance**: solo informativo. No toca la racha. El motivo lo leen el modo regreso y la rutina de regreso.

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
- **Esfuerzo de la sesión** (`rpe`, cardio y clase, opcional): `RpeInput` en el paso de detalle, mismo estilo que `FatigueInput` (botones 1–10, "Sin marcar", "Quitar marca"). Guía según el valor (`rpeGuide`): 1-2 Muy fácil · 3-4 Fácil: podés hablar en frases completas · 5-7 Moderado a exigente: hablás con frases cortas · 8-9 Muy duro: solo palabras sueltas · 10 Máximo. Al guardar, `rpeToSave` (entero 1–10 o `null`). Fuerza no lo tiene.
- **`rpe` y `fatigue` son datos distintos**: `fatigue` ("Cansancio general", `FatigueInput`, paso final, en los tres tipos) es cómo llegó la persona; `rpe` es lo exigente que fue la sesión. `fatigue` no cambió.
- **Guardado**: `sessionExtrasToSave(type, detail)` → cardio `{ runType, rpe }`, clase `{ rpe }`, fuerza `{}`. Los dos viven en `detail`, así que el borrador en curso (`WorkoutDraftContext`) los guarda y restaura con el resto del detalle.
- **Lectura**: `readRunType(w)` y `readRpe(w)` devuelven `null` en workouts viejos o con valores inválidos. Se muestran solo si existen: Historial (`MonthCalendar`), detalle del día en Inicio (`WeekCalendar`) y resumen post-guardado (`WorkoutSummary`): el tipo de salida junto al cardio y "Esfuerzo N/10". No hay edición de workouts guardados (sección 23).
- **Clase**: `CLASES` = Strong, HIIT, Funcional, Hyrox, Crossfit, u "otra" con texto libre. `duracion` en minutos o `null`.
- **Helpers**:
  - `formatDuration`: "h:mm:ss" o "mm:ss".
  - `formatPace`: "m:ss /km"; "—" si no hay dato o supera 60 min/km.
  - `computeSpeedKmh`: "xx,x".

---

## 14. Generador de rutinas

`utils/routineGenerator.js`. Lo usan `GeneradorTab`, el modo Generador de `FuerzaFlow`, la sugerencia diaria y la rutina de regreso.

`generateRoutine({ muscles, blocks?, count, equip, workouts, regenerate, neverIds?, patternsByMuscle?, referenceDate? })`. `generateRoutineDetailed` agrega `{ requested, entries }` y `routineNotices(result, equip)` arma los avisos.

- **Solo fuerza**: el pool del generador, de los bloques y de ✨ Sugerencia es `exercises.filter(isStrengthExercise)` (`getExerciseTipo(ex) === 'fuerza'`, `utils/exerciseTipo.js`). Pliometría y movilidad nunca salen. `generateRoutineDetailed` y `suggestNextExercise` descartan el músculo "Movilidad" (`isTrainedMuscle`); el selector del Generador usa `STRENGTH_MUSCLE_GROUPS`. Tests: `exerciseTipoRoutines.test.js`.
- **Etiquetas del catálogo**: `pattern` (25 valores: 23 de fuerza más `salto` y `movilidad`), `unilateral` y `level` (A compuesto pesado, B compuesto secundario, C aislado, D core).
  - `PATTERN_REGION`: inferior, superior o core; `salto` → inferior, `movilidad` → movilidad.
  - `PATTERN_ZONE`: rodilla, posterior, abductores, aductores, gemelos, empuje, tracción o core; `salto` → pliometria, `movilidad` → movilidad. Los dos patrones nuevos solo existen para que todo patrón tenga región y zona: no los usa ningún generador.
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
  - Reglas duras (`hardRulesOk`): distinto `pattern` entre ejercicios consecutivos y nunca dos unilaterales de región inferior seguidos.
  - Regla blanda: alternar `PATTERN_ZONE`.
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
  3. Prioridad entre candidatos: cumple las reglas duras con el último ejercicio > patrón nuevo > otra zona > `historyScore` > azar.
  4. "Otra" acumula `excludeIds`.

---

## 15. Sugerencia diaria

`utils/dailySuggestion.js` → `computeDailySuggestion({ workouts, profile, today, neverIds, skipReturn })`. Es pura, trabaja sobre el historial en memoria y usa solo `REAL_WORKOUT_TYPES`.

1. Ya entrenó hoy → `{ type: 'trained_today' }`.
2. Rutina de regreso (sección 9), salvo `skipReturn`.
3. **Descanso** → `{ type: 'descanso', sub }`, si se cumple alguna de estas:
   - los días distintos entrenados de lunes a ayer ya llegan a `profile.diasSemana ?? 3`;
   - entrenó ayer, anteayer y hace 3 días.
4. **Cardio** → `{ type: 'cardio' }`, contando de lunes a ayer (clase cuenta como cardio), si se cumple alguna de estas:
   - `cardioCount === 0 && fuerzaCount >= 2`;
   - `cardioCount === 1 && 7 − getDay() ≤ 2` (`getDay()` con domingo = 0: vale viernes y sábado).
5. **Fuerza** (`pickStrengthSuggestion`):
   - Candidatos: `LOWER = [Glúteos, Isquios, Cuádriceps]` y `UPPER = [Espalda, Pecho, Hombros]`.
   - Excluye los músculos de sesiones de fuerza de ayer o anteayer (`musclesOfWorkout`: `originalMuscle ?? muscle` y `muscleGroups`, sin "Movilidad"; la pliometría cuenta con su músculo).
   - Orden: `weekCount` asc (días de esta semana con ese músculo) → `daysSince` desc (tope 14; nunca entrenado = 14) → orden fijo.
   - Elige el mejor LOWER y el mejor UPPER; si un lado está vacío, los 2 mejores del otro.
   - Con menos de 2 elegibles → descanso ("Tus músculos se están recuperando…").
   - Busca una rutina pre-armada cuyo `muscles` incluya los 2 y que no tenga ningún músculo reciente; gana la de menos músculos extra → `{ type: 'fuerza', routineId, routineName, muscles, reason }`.
   - Si no hay, genera con `generateRoutine({ muscles, count: max(5, minCount), equip: 'Gym completo' })` → `{ type: 'fuerza', generatedIds, title: 'M1 + M2', muscles, reason }`.
   - `reason`: por músculo, "M: 0 veces esta semana" o "M: N días sin entrenar", unidos con " · ".
   - Sin ningún entrenamiento: misma lógica (Glúteos + Espalda generada) más `sub: '¡Tu primer entrenamiento! 💜'`.

- **Caché**: `daily_suggestion_{uid}` = `{ date, realCount, skipReturn, profileKey, suggestion }`. Se reusa el mismo día si no cambió la cantidad de workouts reales. Con `loading` y sin datos no calcula y muestra "Buscando tu sugerencia del día…".
- **"Empezar"**:
  - con `routineId` → `/registro` con `state: { type: 'fuerza', routineId }`;
  - con `generatedIds` → borrador con `pendingGeneratedIds`;
  - con cardio → `state: { type: 'cardio' }`.
- **Alternativa de fuerza** (`computeStrengthAlternative`): solo si la sugerencia es cardio o descanso (`canOfferStrengthAlternative`).
  - Aplica el paso 5 sin los chequeos 3 y 4, con mínimo 5 ejercicios (`STRENGTH_MIN_EXERCISES`).
  - Con un solo músculo elegible, genera solo con ese. Con ninguno → `{ type: 'none' }` ("Entrenaste todos los grupos en los últimos 2 días…").
  - Caché propio: `daily_strength_alt_{uid}`.
  - En la tarjeta: botón outline "Rutina de Fuerza" y "← Volver a la sugerencia".
- **No hay plan semanal**: nada ubica sesiones en días concretos ni distribuye el cardio en la semana.

---

## 16. Racha y avisos de Inicio

- **`computeStreak(workouts, semanasJustificadas = {}, today)`** (`utils/streak.js`, vía `hooks/useStreak.js`). Recorre las semanas desde el primer workout real:
  - **3+ días distintos**: +1 (`STREAK_MIN_DAYS = 3`, fijo, independiente de `diasSemana`).
  - **1–2 días**: neutra; cierra el bloque de semanas vacías.
  - **0 días, justificada** (`viaje`, `enfermedad` o `lesion` en `semanasJustificadas`): neutra, hasta 3 por bloque de vacías consecutivas.
  - **0 días sin justificar, `otro` o la 4.ª justificada**: corta (`current = 0`; la racha pasa a `history` si era ≥ 1).
  - La semana en curso nunca cuenta como vacía. Las fechas futuras se ignoran.
  - Devuelve `{ current, record, history[{ inicio, fin, semanas, corte, motivo }], currentInicio, currentFin }`.
  - Los motivos ya no se piden: toda semana vacía nueva corta.
- **`listStreaks(streak, today)`** (`utils/streakView.js`): las cortadas + la en curso (si `current ≥ 1`), por semanas desc; en empate, la más reciente. Lo usan el dorso de Inicio (top 3) y el podio de Progreso.
- **`getStreakMessage`**:
  - `current === record`: "Estás en tu mejor racha…".
  - `0 < current < record`: "Tu récord es de X semanas. Estás a N de igualarlo."
  - `current === 0`: "Ya lograste X semanas seguidas…".
- **Tarjeta "Racha semanal"** (`WeeklyStreakCard`, 140 px = `STREAK_CARD_HEIGHT`):
  - Frente (igual en Inicio y Progreso): "Racha semanal" + `🔥 current`, centrados, sin texto debajo. El récord se ve en el dorso de Inicio ("Tus mejores rachas") y, en Progreso, en el historial de rachas.
  - Dorso en Inicio (`BestStreaksBack`): las 3 mejores rachas + "{total} semanas con 3+ días en total".
  - Dorso en Progreso (`MonthSummaryBack`): `computeMonthSummary`.
- **`computeWeeklyStreak3Plus(workouts, today)`** (`progressStats`): total histórico de semanas con 3+ días. No es consecutivo, nunca baja y la semana en curso suma al llegar a 3.
- **`computeMonthSummary`**:
  - Días por semana = días distintos del mes / (día del mes / 7), con 1 decimal.
  - % por tipo sobre workouts, repartido por resto mayor para que sume 100.
  - "Otros" aparece solo si existe.
  - Mes vacío → `empty`.
- **Aviso de racha cortada** (`getCutNotice`): sobre la racha cortada más reciente, si su `corte` cae dentro de las últimas 4 semanas completas (`CUT_NOTICE_LOOKBACK`) y `fin !== profile.ultimoCorteVisto`. Al cerrarlo se guarda `ultimoCorteVisto = fin`.
- **Cola de avisos** (`utils/homeNotices.js`):
  - Prioridad: borrador en curso > racha cortada > inactividad > resumen semanal (lunes, `weekly_summary_{lunes}` al mostrarse).
  - Uno por vez; cada uno como máximo una vez por carga de la app.
  - Pausa de 350 ms entre avisos (`NOTICE_GAP_MS`).
- **Resumen semanal** (`computeWeeklyStats`, semana pasada): días, cantidad por tipo, músculos (5), PRs contra el máximo anterior a la semana y fatiga promedio.
- **Rotación semanal determinista** (`utils/weekRotation.js`, sin llamadores todavía; reservada para el plan semanal):
  - `weekNumber(lunes)` = `floor(Date('lunes T12:00') / (7×86400000))`: semanas desde epoch, cambia cada lunes.
  - `pickForWeek(pool, weekNum)` = `pool[weekNum % pool.length]` (`null` si el pool está vacío): el mismo elemento toda la semana y otro la siguiente, sin guardar nada.
  - Es la regla que usaban las medallas semanales (eliminadas).
- **Banner de los lunes**: si hubo entrenamiento real el sábado, "Entrenaste el sábado. Hoy podés elegir descansar…", una vez por semana (`saturday_banner_{lunes}`).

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
  - Promedio de `fatigue` con ≥ 3 registros (`BODY_MIN_RECORDS`).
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
- **`nombreSesion(exercises)`** (`utils/sessionName.js`): nombre de un entrenamiento de fuerza por sus músculos. Se calcula al mostrar; no se guarda.
  - Series por músculo (`originalMuscle ?? muscle`): `sets.length`, o 1 si no hay series cargadas (rutina generada, donde `sets` es un número). Movilidad no cuenta.
  - Abajo = Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos · Arriba = Espalda, Pecho, Hombros, Tríceps, Bíceps · Core = Abdominales, Core & Estabilidad.
  - Con abajo y arriba: "[abajo top] y [arriba top]". Solo abajo o solo arriba: los dos primeros de ese grupo (o uno). Core solo si no hay ningún otro músculo (hasta dos).
  - Orden: más series; en empate, el primero en `MUSCLE_GROUPS`. Sin ejercicios válidos: "Fuerza".
  - Se usa en `SessionCard` (historial y "Últimas sesiones" de Progreso), "Último entrenamiento" y detalle del día (`WeekCalendar`) de Inicio, el aviso de entrenamiento en curso, `WorkoutSummary` y el nombre de la rutina del generador (GeneradorTab y FuerzaFlow). No se usa donde "Fuerza" es una categoría (gráficos, porcentajes, colores, filtros, `PeriodResume`, `StrengthCard`).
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
  | Caché de sugerencia y `pendingGeneratedIds` | Inicio y FuerzaFlow | `normalizeIdList` |

- **Para sumar un alias**:
  1. Borrar el duplicado del catálogo.
  2. Agregar `viejo: 'canónico'` a `EXERCISE_ALIASES`. El canónico tiene que existir y no puede ser alias de otro (hay test).
  3. Actualizar `routines.js` y los `alt` que lo nombren.
  4. No renombrar el canónico sin revisar `getExerciseUnit`, que busca por nombre.
- **Rutinas pre-armadas**: los `muscles` de `routines.js` no se actualizaron tras pasar ejercicios a Abductores. `dailySuggestion` compara exacto y `rutina-empuje-horizontal` tiene que seguir siendo sugerible (hay test).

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

- **Asignación de días y ejercicios**: el plan de carrera (sección 26) da por semana las corridas (corta y larga, con km y ritmo) y las sesiones de gimnasio, sin días concretos ni ejercicios. Las actividades fijas todavía no se cuentan. Cuando exista, va a usar `respuestas.tipoRutina` (cuerpo completo o dividido).
- **Sugerencia diaria desde el plan**: la sugerencia (sección 15) sigue recalculándose cada día solo desde el historial.
- **Otros objetivos**: solo el objetivo principal carrera tiene motor; para los demás no se genera nada. Los objetivos secundarios no modifican el plan de carrera.
- **Reglas de frecuencia por músculo u objetivo** (volumen semanal objetivo, fatiga acumulada, tiempo desde el último récord): no implementadas.
- **Filtro por equipamiento disponible**: `respuestas.equipamiento` se guarda, pero ningún generador ni sugerencia lo usa (todos usan 'Gym completo' o la elección en pantalla).
- **Uso de `fechaNacimiento`, `pesoKg` y `alturaCm`** en cualquier cálculo: se piden y se guardan, pero todavía nadie los lee fuera de "Mis datos".
- **Series y reps por objetivo** (`OBJETIVO_PARAMS.sets/repsMin/repsMax`): no se aplican.
- **UI para favoritos y lista "nunca"**: no existe; solo se lee la lista "never".
- **`settings.restTimerSeconds` como descanso por defecto**: se edita pero no se usa.
- **Esfuerzo por ejercicio** en fuerza: solo hay un cansancio general por sesión.
- **Uso de `runType` y `rpe`**: se guardan y se muestran, pero ningún cálculo los lee todavía (quedan para el plan).
- **Ejercicios propios en el generador**: no tienen `pattern`.
- **Editar un workout ya guardado**: no existe; solo se retoma el borrador en curso.
- **Técnica de carrera** (drills de running) en la biblioteca.
- **Pliometría, movilidad y corredores en un plan**: los ejercicios existen, pero ninguna rutina automática los usa.

---

## 24. Deuda técnica detectada

Solo el listado; nada de esto se corrigió. Las líneas corresponden al commit de la primera línea.

**Inconsistencias entre pantallas**
- `nivel`: el cuestionario del plan y el onboarding viejo escriben `principiante|intermedio|avanzado`, pero los perfiles que lo eligieron en el "Mi perfil" que ya no existe tienen `'Principiante (<1 año)'|'Intermedio (1-3 años)'|'Avanzado (>3 años)'`, con otros rangos de tiempo. `isBeginner` acepta los dos (`src/utils/returnRoutine.js:39`); se unifican cuando esa persona guarda el cuestionario.
- `'Gym completo'` está fijo en `src/utils/dailySuggestion.js:185` y `src/utils/returnRoutine.js:124`, y como valor inicial en `GeneradorTab.jsx:23` y `FuerzaFlow.jsx:451`. En pantalla se muestra como "Máquinas" (`EQUIP_OPTIONS`).
- Configuración describe la descarga como "Fuerza: 65% del peso habitual, 2 series" (`ConfigPage.jsx:270`), pero ya no se reducen series; solo hay una línea de referencia de peso.
- "Entrenado recientemente": 72 h en `GeneradorTab.jsx:32` y 48 h en `FuerzaFlow.jsx:491`.
- Umbrales de cansancio distintos: ≤ 4 / 5–7 / ≥ 8 en `src/components/registro/FatigueInput.jsx:6`, `src/components/registro/WorkoutSummary.jsx:204` y `src/components/historial/MonthCalendar.jsx:168`; < 5 / 5–<7 / ≥ 7 en `src/utils/progressView.js:25-26`.
- Lista local `REAL = [...]` en el banner de sábado (`src/pages/Inicio.jsx:938`) en lugar de `REAL_WORKOUT_TYPES`.

**Campos de Firestore que se escriben y no se leen**
- `profile.fechaNacimiento`, `profile.pesoKg` y `profile.alturaCm`: solo los muestra "Mis datos" (reservados para el plan).
- `profile.tipoRutina` (campo viejo del perfil, distinto de `respuestas.tipoRutina`): ya no se escribe; lo lee solo `getTrainedMusclesRecovery` (`src/hooks/useWorkouts.js:69`), que nadie llama.
- `settings.restTimerSeconds`: se edita en `ConfigPage.jsx:282`, pero el timer usa `getRestTimer(objetivo)` (`FuerzaFlow.jsx:484`).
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
- `OBJETIVO_PARAMS.sets/repsMin/repsMax`: definidos y nunca leídos (`src/utils/progression.js:5-11`).
- El parámetro `profile` de `computeStrengthAlternative` no se usa (`src/utils/dailySuggestion.js:202`).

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
- `cargaLumbar` (campo opcional, se lee como false si falta): solo `cua_01` e `isq_01`. Ningún cálculo lo usa todavía; queda para el plan semanal.
- Comparten músculo, patrón y equipo, sin una decisión tomada: `glut_01`/`glut_02`, `cua_02`/`cua_09`, `cua_04`/`cua_05`, `bic_02`/`bic_03`.
- Los `muscles` de las rutinas pre-armadas (`src/data/routines.js`) no reflejan que esos ejercicios pasaron a Abductores (se dejó así a propósito por la sugerencia diaria).

---

## 25. Cuestionario del plan

`utils/planAnswers.js` (lógica pura), `components/plan/PlanWizard.jsx`, `pages/PlanCuestionario.jsx` (ruta `/plan/cuestionario`, fuera de `Layout`), `hooks/usePlan.js`, `components/inicio/PlanCard.jsx`, `services/db.js` (`getPlan`, `savePlanAnswers`), `services/planSync.js`. Guarda respuestas, sincroniza el perfil y, con objetivo principal carrera, genera el plan (sección 26).

- **Documento**: el cuestionario escribe `{ version: 1, respuestas, actualizadoEl }` en `users/{uid}/data/plan` (`planDoc`; sin `estado`, `semanas` ni `factibilidad`, que son del motor). Se guarda con merge; `normalizeRespuestas` devuelve siempre todas las claves (las que no corresponden en `null`) para que el merge no conserve respuestas viejas (por ejemplo, la carrera si se quitó ese objetivo). Números como número (acepta coma), días en orden de la semana, textos sin espacios sobrantes.
- **Preguntas** (`planSteps(r)`, una por pantalla, en este orden):

  | Paso | Campo | Valores | Validación (`validateStep`) |
  |---|---|---|---|
  | objetivoPrincipal | `objetivoPrincipal` | carrera, reducir_grasa, masa, fuerza, resistencia, hiit, salud, movilidad, volver | obligatorio |
  | objetivosSecundarios | `objetivosSecundarios` | la misma lista sin el principal | hasta 2, sin repetir, nunca el principal |
  | plazo | `fechaObjetivo`, `horizonteSemanas` | fecha 'YYYY-MM-DD' / 8, 12, 16 | carrera principal: fecha obligatoria y futura (> hoy). Otros: fecha futura **o** "Sin fecha" con 8/12/16 semanas |
  | diasDisponibles | `diasDisponibles` | lun…dom | mínimo 2 |
  | minutosPorSesion | `minutosPorSesion` | 30, 45, 60, 75, 90 | obligatorio |
  | tipoRutina | `tipoRutina` | fullbody (cuerpo completo: tren inferior y superior en cada sesión), split (dividido: días de tren inferior y días de superior), indistinto (me da igual: el plan elige según los días) | obligatorio |
  | nivel | `nivel` | principiante (< 6 meses de fuerza regular), intermedio (6 meses a 2 años), avanzado (> 2 años) | obligatorio |
  | equipamiento | `equipamiento` | gym, basico, sin_equipo | obligatorio |
  | lesiones | `lesiones: { tiene, detalle }` | sí/no + texto | "Sí" necesita texto |
  | actividadesFijas | `actividadesFijas: [{ dia, tipo, nombre, minutos }]` | clase (`CLASES`, `data/clases.js`) o deporte (texto) | opcional; cada día dentro de `diasDisponibles`; minutos opcionales, enteros 1–300 |
  | carreraObjetivo | `carrera.distancia`, `meta`, `tiempoObjetivo` | 5K/10K/21K/42K; 'terminar' o 'tiempo' (h:mm:ss) | distancia y meta; con 'tiempo', h:mm:ss > 0 |
  | carreraVolumen | `carrera.kmSemanaActual`, `largaActualKm` | km | 0–200 y 0–50 |
  | carreraExperiencia | `carrera.yaCorrio21k`, `tiempoReciente` | sí/no; `{ distancia: 5K/10K/21K, tiempo }` opcional | sí/no obligatorio; el tiempo reciente, si está, completo |
  | diaLarga | `carrera.diaLarga` | un día | dentro de `diasDisponibles` |
  | cardioPreferido | `cardioPreferido` | correr, bici, clases, hiit | al menos uno |

- **`respuestas.otrasCarreras`** (paso opcional `otrasCarreras`, solo con objetivo principal carrera, último de los de carrera): carreras intermedias, con `OtraCarreraForm` (fecha con `DateInput` entre mañana y la principal − 21 días, chips 5K / 10K / 21K / Otra, nombre opcional) y "Quitar". En la revisión: "Nombre · 10K · DD/MM/AAAA" (`otraCarreraTexto`). Reglas y validaciones: sección 26.
- **`respuestas.tipoRutina`** (`TIPOS_RUTINA`): **todavía no la usa nada**; ni el motor del plan ni la sugerencia diaria la leen. Es para el paso de asignación de días y ejercicios. Quien guardó el cuestionario antes de esta pregunta no la tiene: `validateRespuestas` la marca como faltante y `initialRespuestas` la precarga en 'fullbody' (`TIPO_RUTINA_DEFAULT`) al abrir el asistente. No se migra nada en Firestore y la tarjeta del Inicio no cambia.
- **Condicionales**: las 4 de carrera aparecen si el principal **o** un secundario es carrera; `cardioPreferido`, si alguno es reducir_grasa (no se pregunta peso objetivo ni calorías). Si combinan carrera con masa o fuerza (en cualquier orden) se muestra "Tu objetivo principal manda; el secundario se suma sin competir con él" (`mostrarNotaCombinacion`). Elegir carrera como principal la saca de los secundarios y borra el horizonte.
- **Precarga de running** (`runningBaseline(workouts, today)`): Running (`type: 'cardio'`, actividad "running" sin distinguir mayúsculas) con distancia > 0 entre hoy−29 y hoy. `kmSemanaActual` = total × 7 / 30 y `largaActualKm` = la más larga, con un decimal y topes 200/50. Sin carreras → `null`. Se usa solo si esos campos están vacíos (`initialRespuestas`, `emptyCarrera`); la persona puede corregirlos.
- **Asistente**: mismo diseño, barra de progreso y botón volver que `BasicDataWizard`. "Continuar" queda deshabilitado con error; el error se muestra después de tocar la pregunta. Al final, "Revisá tus respuestas" (`stepSummary`) con "Editar" por respuesta y los errores de `validateRespuestas`; "Guardar respuestas" se habilita sin errores. Editando desde la revisión, "Volver al resumen" va primero a la próxima pregunta inválida (por ejemplo, las de carrera recién sumadas).
- **Arranque**: con las respuestas guardadas (`usePlan`: caché `plan_cache_{uid}` y después Firestore, con tope de 6 s). Si existe `plan_draft_{uid}` (`{ step, respuestas, savedAt }`, se escribe desde el primer cambio), ofrece "Continuar" (mismo paso) o "Empezar de nuevo" (lo borra). Al guardar se borra el borrador.
- **Guardado** (`guardarRespuestasYGenerar`, `services/planSync.js`): `savePlanAnswers`, `generarPlan` + `savePlanGenerado` y `updateProfile(profileSyncFor(...))`, cada escritura con tope de 8 s. Pasado el tope (sin conexión) se da por guardado: Firestore deja las escrituras encoladas en su caché persistente. Otro error muestra "No pudimos guardar…" y no sale. Si el plan queda en `plazo_insuficiente`, va a `/plan/plazo`; si no, vuelve a donde estaba. Si cambió la fecha o la distancia, `aceptaRiesgo` vuelve a `false` (`reiniciaRiesgo`).
- **Sincronización con el perfil** (`profileSyncFor`, una sola fuente de verdad: Configuración ya no edita estos campos):
  - `diasSemana` = cantidad de `diasDisponibles`.
  - `nivel` = 'principiante' | 'intermedio' | 'avanzado' (`isBeginner` sigue funcionando).
  - `lesiones` = el texto, o 'Ninguna' si respondió que no; `lesionesYes` = `lesionesYesFor(lesiones)`.
  - `objetivo` (etiqueta de `OBJETIVO_PARAMS`, solo para el descanso entre series). **Mapeo provisorio hasta el motor del plan** (`OBJETIVO_PERFIL`): fuerza y carrera → 'Ganar fuerza'; masa → 'Ganar masa muscular'; reducir_grasa → 'Tonificar'; resistencia y hiit → 'Mejorar resistencia'; salud, movilidad y volver → 'Bienestar general'.
  - Sin respuestas, la app sigue con los valores por defecto (sección 3).
- **Tarjeta del Inicio** (`PlanCard`, entre StatsCards y la frase del día, `mx-4` dentro de un `mb-2`, una fila). `estadoTarjetaPlan(plan, today)`:
  - `vacio` (sin respuestas): "Generar plan" + "Contanos tu objetivo y armamos tu semana" y "Empezar".
  - `pronto` (principal sin motor): "El plan para este objetivo llega pronto" + el objetivo y "Editar respuestas".
  - `semana`: "Tu plan · Esta semana" + "N de M hechas" (`progresoSemana`, sección 26) y la etiqueta chica si tiene; abajo, "Próxima: Corrida larga · 12 km" (`proximaSesion`, la primera sesión pendiente en el orden de la lista) o "Semana completa"; botón "Ver plan". Con `factibilidad.riesgo`, un punto coral (`aria-label` "Plan con poco tiempo").
  - `plazo`: "Revisá el plazo de tu plan", "Necesitás más semanas para tu maratón" y "Ver opciones". `preparacion` (carrera sin generar): "Tu plan está en preparación". `terminado` (la semana actual es posterior a la última): "Tu plan terminó".
  - Inicio genera una vez el plan cuando `necesitaRegenerar` (respuestas de carrera sin plan, o plan de otra `motorVersion`; `generarYGuardar`).
- **Configuración**: la sección "Plan" tiene "Editar respuestas del plan". La sección "Mi perfil" se eliminó.
- **Tests**: `planAnswers.test.js`, `components/plan/PlanRender.test.js` y `services/planDb.test.js`.

---

## 26. Motor del plan: carrera

`utils/planEngine/`: `constantes.js` (cada constante con su fuente; `MOTOR_VERSION = 2`), `historial.js` (referencias), `ritmos.js`, `factibilidad.js`, `carrera.js` (el plan) e `index.js` (`generarPlan`, `planGeneradoDoc`, `necesitaRegenerar`, tarjeta y textos). Funciones puras: sin Firestore ni fecha del sistema (`today` es parámetro); mismas entradas → mismo plan. No asigna días, no elige ejercicios y no cambia la sugerencia diaria. Solo corre con objetivo principal `carrera`, `carrera.distancia` y `fechaObjetivo`; si no, `{ estado: 'respuestas' }`. **Los objetivos secundarios y las actividades fijas todavía no modifican el plan.**

**El plan apunta a terminar la carrera, sin trabajo de velocidad**: centrado en el gimnasio y un running simple, con solo dos salidas (corta y larga), cada una con distancia y un rango de ritmo cómodo. No hay distribución de intensidades, sesiones de calidad ni zonas. Las reglas de seguridad (10 %, semanas livianas, taper, plazo mínimo) siguen por dentro.

Fuentes: **[A]** meta-análisis o guía · **[B]** estudio grande · **[C]** práctica de entrenadores.

- **Tipos de corrida** (`CORRIDA_LABEL`): `corta` "Corrida corta" · `larga` "Corrida larga" · `competencia` "Carrera" (semana de la carrera) · `practica_21k` "21K de práctica" (hito) · `caminar_trotar` "Caminar y trotar" (fase previa, en minutos).
- **Referencias** (`referencias`; carreras = cardio "Running" con distancia > 0 y fecha ≤ hoy, cinta incluida):
  - `largaRef` = salida más larga de hoy−29 a hoy; sin historial, `carrera.largaActualKm` (o 0).
  - `kmSemanaRef` = km de hoy−27 a hoy ÷ 4; sin historial, `carrera.kmSemanaActual` (o 0).
- **Ritmos** (`ritmos.js`):
  - `ritmoBase` = mediana del ritmo (`paceSecondsPerKm`, o duración ÷ distancia en workouts viejos; entre 180 y 720 s/km) de las corridas de Running de hoy−59 a hoy, sin las de `runType: 'competencia'`.
  - Sin historial de ritmo: con `carrera.tiempoReciente`, ritmo de ese tiempo (5 / 10 / 21,0975 km) + 60 s/km; si no, `null`.
  - Corta: ritmoBase − 10 a + 10 s/km. Larga y 21K de práctica: ritmoBase + 15 a + 45 s/km. Redondeado a 5 s.
  - Cada corrida guarda `{ km, ritmoMin, ritmoMax }` (s/km o `null`). Sin ritmo base se muestra "a ritmo cómodo, que puedas hablar". Texto: "6:30–6:50 /km" (`ritmoTexto`).
  - `factibilidad.ritmoBase` y `ritmoFuente` ('historial' | 'tiempo_reciente' | null).
- **Constantes**:

  | Constante | Valor | Fuente |
  |---|---|---|
  | Larga del pico (`LARGA_OBJETIVO_KM`) | 5K 7 · 10K 11 · 21K 18 · 42K 30 km | [C] |
  | Pico (`PICO_SEMANAS_ANTES`) | 3 semanas antes de la carrera | [C] |
  | Semanas de taper (`TAPER_SEMANAS`; la última es la de la carrera) | 5K y 10K 1 · 21K 2 · 42K 3 | [C, base Bosquet 2007] |
  | Factores de taper (`TAPER_FACTORES`, sobre la larga del pico) | 1 → 0,55 · 2 → 0,70 y 0,50 · 3 → 0,80, 0,65 y 0,50 | [A: reducir 41-60 % sin cambiar frecuencia] |
  | Progresión (`PROGRESION_MAX`) | ninguna salida > 1,10 × la más larga de los 30 días anteriores | [B: Frandsen 2025] |
  | Semana liviana (`LIVIANA_CADA`, `LIVIANA_FACTOR`) | cada 4ª semana, larga y cortas × 0,75 | [C] |
  | Corta (`CORTA_*`) | 45 % de la larga de la semana, entre 4 y 10 km | [C] |
  | Fase previa (`PREVIA_*`) | larga < 3 km → 8 semanas de caminar y trotar hasta 30 min seguidos; después la progresión desde 4 km | [C] |
  | Hito 21K de práctica (`HITO_21K_KM`) | 42K: la primera semana con larga ≥ 21 km | [B: NYC 2017] |
  | Reparto (`REPARTO_SEMANA`) | ver abajo | [A: la fuerza reduce lesiones y mejora la economía de carrera] |

- **Factibilidad** (`calcularMinimo`, `evaluarFactibilidad`; **la fórmula no cambia**):
  - inicio = 4 km con fase previa, si no `largaRef`.
  - `semanasProgresion` = inicio ≥ objetivo ? 0 : ceil(ln(objetivo / inicio) / ln(1,10)).
  - `semanasDescarga` (semanas livianas) = floor(semanasProgresion / 3).
  - `semanasMinimas` = (8 si hay fase previa) + progresión + livianas + taper + 1 (pico). Ejemplo: 10 km → 42K = 12 + 4 + 3 + 1 = **20**.
  - `semanasDisponibles` = semanas desde el lunes de la semana actual hasta la semana de la carrera, inclusive.
  - Si disponibles < mínimas → `estado: 'plazo_insuficiente'` (sin semanas nuevas; quedan las pasadas) con `opciones`:
    - `fechaSugerida`: la semana número `semanasMinimas`, el mismo día de la semana que la fecha elegida.
    - `distanciaIntermedia`: la más larga de las distancias más cortas cuyo mínimo entra en el plazo, o `null`.
    - Seguir igual (`respuestas.aceptaRiesgo: true`): plan con `riesgo: true`; la larga crece respetando el 10 % hasta lo alcanzable y `faltaPicoKm` dice cuánto le falta al pico. Con la carrera ya pasada (disponibles < 1) no hay plan.
- **Estructura** (`estructuraSemanas`), en orden: previa (8, si corresponde) → base (~33 %) → construcción → pico → (consolidación) → taper → semana de la carrera. El pico cae 3 semanas antes de la carrera: si el taper es más corto, las semanas entre el pico y el taper son de consolidación (larga = 0,85 × pico). Con riesgo no hay consolidación y, si faltan semanas, se recortan la previa, la base y la construcción.
- **Progresión simple de la larga**: sube de forma pareja desde `largaRef` hasta el pico: cada semana normal, larga = min(pico, redondeo a 0,5 de (anterior + (pico − anterior) ÷ semanas normales que quedan hasta el pico), tope). Con más plazo, el aumento semanal es más chico; ya no se mantiene plana.
- **Regla del 10 %** (manda sobre la progresión): cada salida ≤ 1,10 × la más larga de la ventana, redondeado hacia abajo a 0,1 km (por eso, cuando manda el tope, un km puede no ser múltiplo de 0,5; en un plan justo que arranca de la fase previa el pico puede quedar hasta 0,5 km corto, y `faltaPicoKm` lo informa). La ventana son las carreras reales con fecha ≥ lunes − 30 días, la `largaRef` (como corrida de hoy) mientras hoy esté en esa ventana y las 4 semanas planificadas anteriores. Exentas: la fase previa (se mide en minutos; termina en 3,7 km estimados, así 4 km entra en el 10 %) y la competencia.
- **Semana liviana**: después de 3 semanas normales, larga y cortas × 0,75 (de la larga anterior), redondeadas a 0,5. La semana del pico nunca es liviana.
- **Hito 21K de práctica** (solo 42K): la primera semana en que la larga llega a 21 km, esa corrida es `practica_21k` (con sus km) y la semana anterior es liviana (si no tocaba, se agrega y el hito pasa a la siguiente). Sin hito si la larga nunca llega a 21 km, si ya llegaba antes del plan (`largaRef` ≥ 21 o una semana pasada con larga ≥ 21) o si ya estaba en una semana pasada.
- **Taper**: larga = factor × la larga del pico (redondeado a 0,5). **Semana de la carrera**: las cortas de la semana y la competencia (`fecha` = fecha de la carrera, `km` = 5 / 10 / 21,1 / 42,2, sin ritmo).
- **Corta**: 45 % de la larga de la semana, entre 4 y 10 km, redondeada a 0,5 (y nunca sobre el tope del 10 %).
- **Fase previa**: `caminar_trotar` con `minutos`, `nota` (por ejemplo "5 × (3 min trote + 2 min caminata)") y km estimado; tantas salidas como cortas + 1.
- **Reparto de la semana** según `respuestas.diasDisponibles` (gimnasio primero; `repartoSemana`, de 2 a 7 días):

  | Días | Gimnasio | Cortas | Larga | Combinadas (corta después del gimnasio, el mismo día) |
  |---|---|---|---|---|
  | 2 | 1 | 1 | 1 | 1 |
  | 3 | 2 | 1 | 1 | 1 |
  | 4 | 3 | 1 | 1 | 1 |
  | 5 | 3 | 1 | 1 | 0 |
  | 6 y 7 | 3 | 2 | 1 | 0 |

  - Enfoque: 'pesada'. En las últimas 8 semanas antes del taper: máximo 2, 'mantenimiento'. En el taper y la semana de la carrera: 1, 'liviana'. `combinadas` nunca supera `sesiones`.
  - Las actividades fijas todavía no se cuentan (paso siguiente).
- **Etiquetas** (`ETIQUETA_LABEL`, una por semana como máximo): `previa` "Empezar a correr" · `liviana` "Semana liviana" · `practica_21k` "21K de práctica" · `bajamos` "Bajamos la carga para llegar descansada" · `carrera` "Semana de la carrera" · `carrera_intermedia` "Carrera: 10K" (o el nombre) · `null`.
- **Carreras intermedias** (`respuestas.otrasCarreras` = `[{ id, fecha, distanciaKm, nombre }]`; `carrerasPorSemana`): se toman las que caen en las semanas nuevas del plan, una por semana y nunca en la de la carrera principal. Validación en `planAnswers.js` (`validarOtraCarrera`, paso `otrasCarreras`): fecha futura (> hoy), ≤ fecha principal − 21 días, 3 a 42 km y menor que la principal (`DISTANCIA_PRINCIPAL_KM`), sin dos en la misma semana (lunes) y hasta `OTRAS_CARRERAS_MAX` = 6 próximas. Las de fecha ≤ hoy quedan como historia y no se validan. `normalizeOtrasCarreras` ordena por fecha; sin objetivo principal carrera queda `[]`.
  - **Semana de la carrera**: liviana (`tipo: 'liviana'`; en base y construcción, larga = 0,75 × la última larga normal; en consolidación y taper, 0,75 × la larga de esa semana). Etiqueta `carrera_intermedia`, que reemplaza a cualquier otra ("Carrera: 10K" o el nombre, `etiquetaSemana`).
  - **Reemplazo**: corrida `{ tipo: 'carrera_intermedia', km, ritmoMin: null, ritmoMax: null, fecha, carreraId, nombre }`. Si km ≥ la larga planificada de esa semana, reemplaza a la larga; si no, a una corta (en la fase previa, a una salida de caminar y trotar). No cuenta en `kmObjetivo`.
  - **Preparación**: en cada semana normal anterior, la candidata es al menos ceil05(nivel + (distancia ÷ 1,10 − nivel) ÷ semanas normales que quedan antes de la carrera), siempre con el tope del 10 %. Si al llegar a la carrera 1,10 × la más larga de la ventana < distancia, la semana lleva `nota`: "Es más larga que lo que venís corriendo: tomala tranquila" (`NOTA_CARRERA_SIN_PREPARACION`).
  - **Después**: con 21 km o más (`CARRERA_LARGA_DESPUES_KM`), la semana siguiente también es liviana (0,75 × la última larga normal). Una carrera intermedia de 21 km o más (próxima o pasada, antes de la principal) elimina el hito "21K de práctica".
  - **Livianas**: las de la carrera y la siguiente son "fijas" y reinician la cuenta de cada 4; una liviana de cada 4 que quedaría justo antes de una fija se saltea (nunca dos livianas seguidas por la regla de cada 4). Tampoco se agrega la liviana previa al hito justo antes de una fija. Las semanas normales que quedan hasta el pico no cuentan las fijas, así la progresión sigue pareja.
  - **Regla del 10 %**: la carrera intermedia es excepción (como la principal), pero cuenta en la ventana de las corridas planificadas después.
- **Cada semana**: `{ n, lunes, fase, tipo ('previa' | 'normal' | 'liviana' | 'taper' | 'carrera'), etiqueta, kmObjetivo, corridas: [{ tipo, km, ritmoMin, ritmoMax, minutos?, nota?, fecha? }], gimnasio: { sesiones, enfoque, combinadas }, nota? }`; `kmObjetivo` = km de entrenamiento, sin la competencia.
- **Regeneración**: `generarPlan({ respuestas, workouts, today, previo })` conserva tal cual las semanas de `previo` con lunes anterior al de la semana actual y recalcula desde la semana actual con las respuestas nuevas y el historial real; la numeración sigue.
- **`motorVersion`**: `planGeneradoDoc` lo guarda en `data/plan`. `necesitaRegenerar(plan)` es true con objetivo principal carrera (con distancia y fecha) y sin plan generado, o con `motorVersion` distinto de `MOTOR_VERSION` (los planes del motor 1 no lo tienen). El Inicio y `/plan` regeneran una vez al abrir (`generarYGuardar`); las semanas pasadas viejas se conservan como están (con `fuerza`, `zona` y tipos viejos), y la vista y la tarjeta las muestran (`gimnasioDe` usa `fuerza`; los tipos viejos se muestran con su nombre). Si la regeneración falla en `/plan`, se muestra el plan guardado.
- **Guardado** (`savePlanGenerado`, `planGeneradoDoc`): `{ estado, motorVersion, factibilidad, semanas, generadoEl }` con merge, sin `respuestas`. Ningún valor queda `undefined` (Firestore los rechaza).
- **Pantallas del plan** (`textos.js`, `progresoSemana.js`; solo presentación, no cambian el plan):
  - **Lenguaje**: en `/plan`, `/plan/plazo` y la tarjeta del Inicio no aparece ninguno de `TERMINOS_PROHIBIDOS` (base, construcción, pico, taper, fase, descarga, tempo, intervalos, zona, calidad, factibilidad, referencia). Se usa "Corrida corta", "Corrida larga", "Gimnasio", "Semana liviana", "21K de práctica", "Bajamos la carga para llegar descansada", "Semana de la carrera" y "Empezar a correr". Distancias: `nombreDistancia` (Maratón, Media maratón, 10K, 5K, con sus formas "a la maratón", "una media maratón", "tu 10K"). Las corridas de semanas pasadas del motor 1 (suave, tempo, intervalos, regenerativo, ritmo de carrera) se muestran como "Corrida corta" (`tipoVisible`).
  - **Sesiones de una semana** (`sesionesSemana`), en orden: gimnasio (`gimnasio.sesiones`, o `fuerza` en semanas viejas; las primeras `combinadas` dicen "+ corrida corta después"), cortas o caminar y trotar, y la larga, la carrera o el 21K de práctica. La corta combinada sigue siendo su propia fila (se tilda aparte).
  - **Ejercicios por sesión** (`EJERCICIOS_POR_MINUTOS`, según `respuestas.minutosPorSesion`): 30 → 4 · 45 → 5 · 60 → 6 · 75 → 7 · 90 → 8; sin minutos no se muestra la cantidad. Rutina: "Rutina dividida" con `tipoRutina` 'split'; si no, "Rutina de cuerpo completo".
  - **`progresoSemana(semana, workouts, respuestas)`** → `{ sesiones (con hecha), hechas, total }`, con los workouts de lunes a domingo de esa semana. Gimnasio: se tildan tantas sesiones como workouts `type: 'fuerza'`. Running (cardio "Running"): la corrida más larga tilda la larga (o la carrera, o el 21K de práctica) si mide al menos el 80 % de lo planificado (`UMBRAL_LARGA`) y tiene distancia; las demás corridas, en orden de fecha, tildan las cortas (o caminar y trotar). Lo que sobra no se tilda dos veces; si la más larga no llega al 80 %, tilda una corta. Carrera intermedia (se resuelve primero): la tilda una corrida de esa semana con `runType: 'competencia'` o de al menos el 80 % de su distancia.
  - Formato: km con `formatKm` (coma decimal), ritmos m:ss ("entre 6:30 y 6:50 por km"), fechas DD/MM (DD/MM/AAAA para la carrera y la fecha sugerida).
- **Tests**: `planEngine/ritmos.test.js` (mediana, sin competencias, tiempo reciente + 60 s, sin datos, redondeo a 5 s) y `planEngine/planEngine.test.js`: la fórmula, una matriz de 144 planes (6 historiales × 4 distancias × 6 plazos, de 2 a 7 días, con "seguir igual") contra la regla del 10 % verificada aparte, la progresión pareja (51 semanas, 7,8 km → 30 km 3 semanas antes), semanas livianas, corta, taper, el hito, el reparto de gimnasio y correr, etiquetas, las tres opciones, la regeneración (también de planes del motor 1), el determinismo y que respuestas y plan no se pisen. Pantallas: `planEngine/progresoSemana.test.js` (sesiones, ejercicios por minutos, gimnasio, corta y larga, regla del 80 %, carrera e hito, semanas sin datos) y `components/plan/PlanRender.test.js` (tarjeta "Esta semana" con combinadas y sin ritmo, próximas semanas, anteriores plegadas, tarjeta del Inicio con la próxima sesión, textos de `/plan/plazo` y la búsqueda de términos prohibidos en el texto visible de todas las pantallas del plan). Carreras intermedias: validaciones (`planAnswers.test.js`), reemplazo de la larga o de una corta, preparación con y sin tiempo, liviana después de un 21K, el 21K real que reemplaza al hito, livianas que no quedan seguidas, 144 planes más con carreras contra la regla del 10 %, el tildado, el formulario de `/plan`, el paso del cuestionario y la regeneración que conserva las semanas pasadas.

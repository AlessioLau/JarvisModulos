# 📘 Registro Técnico de Cambios — Lógica y Código Paso a Paso

Este documento funciona como **bitácora viva de ingeniería** de Jarvis OS. Cada vez que se agrega o modifica una funcionalidad, acá queda explicado:
1. **Qué resuelve en la lógica del negocio.**
2. **Qué archivos y variables de estado toca.**
3. **Cómo funciona el código por detrás (explicado para aprender React + TypeScript).**

---

## 1. Persistencia Diaria e Historial por Día en el Timer de Foco (`FocusTimerWidget`)

**Archivos modificados:**
- [FocusTimerWidget.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/FocusTimerWidget.tsx)
- [App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/App.tsx)

### A. Qué problema resolvía la lógica
Antes, `FocusSession` ya guardaba la fecha (`YYYY-MM-DD`) cuando apretabas **"Guardar"**, pero si recargabas la página o cerrabas la app a mitad de una sesión, el contador en curso (`elapsedSeconds`) volvía a `0`, y tampoco podías ver los días anteriores dentro del mismo modal.

### B. Cómo funciona en el código (3 mecanismos)

#### 1) Snapshot en vivo por fecha (`jarvis_focus_live_v1`)
Definimos una interfaz (SDT) `LiveFocusSnapshot`:
```ts
interface LiveFocusSnapshot {
  date: string;           // 'YYYY-MM-DD' del día al que pertenece este contador
  category: FocusCategory;
  timerMode: 'stopwatch' | 'countdown';
  countdownTargetMin: number;
  elapsedSeconds: number; // Segundos acumulados hasta el último guardado
  running: boolean;       // Si estaba corriendo o en pausa
  updatedAtMs: number;    // Timestamp exacto (Date.now()) de la última actualización
}
```
- **Al montar el componente (`useState` con función inicializadora `() => { ... }`):**
  - Lee `loadLiveFocusSnapshot()` una sola vez con `useRef` (para no releer `localStorage` en cada render).
  - Verifica `isSameDaySnap = snap.date === todayStr`:
    - **Si es el mismo día:** restaura categoría, modo y segundos. Si `snap.running === true`, calcula cuántos segundos reales pasaron mientras la pestaña estuvo cerrada (`Math.floor((Date.now() - snap.updatedAtMs) / 1000)`) y se los suma a `elapsedSeconds` (con tope en `countdownTargetMin * 60` si era bloque fijo).
    - **Si cambió de día (`snap.date !== todayStr`):** arranca el reloj de hoy limpio en `00:00`.
- **Al guardar cada cambio (`useEffect`):**
  - Cada vez que cambia `elapsedSeconds`, `running`, `category`, `timerMode` o `countdownTargetMin`, escribe el snapshot actualizado en `localStorage.setItem('jarvis_focus_live_v1', ...)`.

#### 2) Cierre automático al cambiar de día (Rollover nocturno)
Un `useEffect` protegido por `rolledOverPrevDayRef` (para que corra solo 1 vez al abrir la app y no duplique sesiones) revisa:
```ts
if (snap && snap.date !== todayStr && snap.elapsedSeconds >= 60) {
  onLogSession({
    id: `foc-auto-${Date.now()}`,
    date: snap.date, // ← queda guardado en la fecha de AYER, no en la de hoy
    category: snap.category,
    minutes: Math.round(snap.elapsedSeconds / 60),
    note: 'Guardado automático al cambiar de día',
    createdAt: new Date(snap.updatedAtMs).toISOString()
  });
}
```

#### 3) Pestaña `📊 Por Día` (`useMemo` + `Map`)
En vez de recalcular la agrupación en cada segundo del cronómetro, `dailyHistory` usa **`useMemo(..., [sessions])`**: solo recalcula cuando guardás o borrás una sesión:
- Recorre `sessions` y agrupa en un `Map<string, DaySummary>` por `session.date`.
- Acumula `totalMinutes` del día y un diccionario `byCategory` (`estudio`, `laburo`, `proyectos`, `3d`, `chill`).
- Ordena las fechas descendente (`b.date.localeCompare(a.date)`), de modo que `Hoy` y `Ayer` siempre aparecen arriba.
- En `src/App.tsx`, pasamos el callback `onDeleteSession(sessionId)` que filtra `prev.focusSessions.filter((s) => s.id !== sessionId)` y guarda en `jarvis_hub_extras_v1`.

---

## 2. Vinculación Bidireccional `Rutina (Calendario) ↔ Cerebro` + Rollover y Elevación

**Archivos modificados:**
- [ModuloCalendario/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/types.ts) y [ModuloCalendario/src/utils/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/utils/storage.ts)
- [ModuloCalendario/src/components/TaskCard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/TaskCard.tsx), [DesktopDashboard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/DesktopDashboard.tsx), [ModuloCalendario/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/App.tsx)
- [ModuloCerebro/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/types.ts) y [ModuloCerebro/src/utils/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/utils/storage.ts)
- [ModuloCerebro/src/components/ActionBoard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/components/ActionBoard.tsx) y [ModuloCerebro/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/App.tsx)

### A. Qué campos nuevos se agregaron (SDTs)
- En `Task` (`ModuloCalendario`):
  - `rolledOverFrom?: string` — fecha original `YYYY-MM-DD` desde la primera vez que se arrastró.
  - `rolloverCount?: number` — cuántas veces pasó de un día al siguiente (`1, 2, 3...`).
  - `linkedCardId?: string` — puntero al `id` de la `BrainCard` en Cerebro.
- En `DayRecord` (`ModuloCalendario`):
  - `elevatedToBrain?: ElevatedBrainRecord[]` — historial de marcas de tareas que ese día se elevaron al Cerebro (`{ id, cardId, title, column, area, elevatedAt }`).
- En `BrainCard` (`ModuloCerebro`):
  - `linkedTaskId?: string` y `linkedTaskDate?: string` — punteros a la tarea de hoy en Calendario.
  - `originDate?: string` — fecha desde donde fue elevada.

### B. Cómo funciona cada proceso en el código

#### 1) Rollover con marca de origen (`handleBringRolloverTasks`)
Al tocar **"Traer"** pendientes del día anterior:
```ts
rolledOverFrom: t.rolledOverFrom || sourceDate,
rolloverCount: (t.rolloverCount || 0) + 1
```
- **Truco importante:** usamos `t.rolledOverFrom || sourceDate` para **no pisar la fecha original** si una tarea se arrastra varios días seguidos.
- En `TaskCard.tsx`, si `rolloverCount >= 2` cambia el badge a naranja (`Arrastrada 2d (13 dic)`); si es `1`, lo muestra en índigo (`Del 14 dic`).

#### 2) Elevar de Rutina → Cerebro (`elevateTaskToBrain` + `handleElevateToBrain`)
1. En `TaskCard.tsx`, un estado local `elevateMenuOpen` muestra los 4 botones de columna (`Urgente`, `Planificar`, `Delegar`, `Recordar`).
2. Al elegir una columna, `elevateTaskToBrain(task, column, selectedDateStr)`:
   - Lee `jarvis_cerebro_state_v1` directo desde `localStorage` (así `ModuloCalendario` no depende de importar código de `ModuloCerebro`).
   - **Verificación anti-duplicados:** si `task.linkedCardId` ya existe en `brain.cards`, actualiza esa misma tarjeta y le limpia `linkedTaskId`/`linkedTaskDate`; si no existe, crea una nueva `BrainCard` copiando `title`, `description`, `area` y `subtasks`.
3. En `ModuloCalendario/src/App.tsx`, `persistCurrentRecord`:
   - **Saca la tarea** de `currentRecord.tasks` (`filter(t => t.id !== task.id)`) para que no bloquee tus recompensas ni ensucie la racha.
   - **Agrega la marca** a `currentRecord.elevatedToBrain`, que se renderiza en una franja violeta tanto en móvil como en PC (y se preserva incluso si tocás *"Sincronizar rutina fija"*).

#### 3) Enviar de Cerebro → Rutina Hoy (`sendBrainCardToCalendarToday`)
1. En `ActionBoard.tsx`, `sendPickerCardId` abre un mini selector inline (`✨ Opcional` vs `🛡️ Obligatoria`).
2. `sendBrainCardToCalendarToday(card, category)` lee `jarvis_daily_records_v1`:
   - Si el registro de hoy todavía no existía, lo genera desde `jarvis_daily_templates_v1` y `jarvis_micro_habits_v1` para no sobrescribir tus hábitos fijos.
   - **Verificación anti-duplicados:** revisa si ya hay una tarea con `t.linkedCardId === card.id`.
   - Inserta la nueva tarea con `isOneOff: true`, `linkedCardId: card.id` y las subtareas clonadas, y llama a `recalcDayRecord(...)` para recalcular `allMandatoryCount` y `unlockedRewards`.
3. Guarda `linkedTaskId` y `linkedTaskDate` en la `BrainCard` para mostrar el badge **`📅 En Hoy`**.

#### 4) Sincronización viva de estado y subtareas
- En `ModuloCalendario`: `handleToggleTask`, `handleToggleSubtask` y `handleUpdateCounter` llaman a `syncTaskStateToLinkedBrainCard(updatedTask)` → si tiene `linkedCardId`, actualiza `completed` y `subtasks` en `jarvis_cerebro_state_v1`.
- En `ModuloCerebro`: `handleToggleCardComplete` y `handleToggleSubtask` llaman a `syncBrainCardToLinkedCalendarTask(updatedCard)` → si tiene `linkedTaskId` + `linkedTaskDate`, actualiza la tarea en `jarvis_daily_records_v1` y recalcula `recalcDayRecord(...)` (incluso destrabando recompensas si completaste la última obligatoria desde Cerebro).

---

## 3. Promoción de `ModuloFacu` a Módulo Completo en la Barra Principal

**Archivos creados/modificados:**
- [ModuloFacu/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFacu/src/types.ts), [storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFacu/src/storage.ts), [App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFacu/src/App.tsx)
- [src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/App.tsx), [LobbyHome.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/LobbyHome.tsx), [unifiedStorage.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/unifiedStorage.ts), [tsconfig.json](file:///c:/Lua/Programacion/ModulosJarvis/tsconfig.json), [tailwind.config.js](file:///c:/Lua/Programacion/ModulosJarvis/tailwind.config.js)

### Lógica y decisiones clave en código
- **Migración sin pérdida de datos (`loadFacuState`):** la primera vez que se abre `jarvis_facu_state_v1`, busca si el usuario tenía materias guardadas en el viejo `jarvis_hub_extras_v1.facuSubjects` y las migra automáticamente agregándoles `grades: []` y `links: []`.
- **Cálculo de promedio (`calculateCareerAverage`):** recorre `grades` de todas las materias filtrando `score > 0` y redondea a 2 decimales (`Math.round((sum / count) * 100) / 100`).
- **Cruce Facu → Calendario (`handlePushStudyTaskToCalendario`):** crea una tarea puntual (`area: 'facu'`) en el registro de hoy de `jarvis_daily_records_v1` verificando antes por título normalizado que no exista duplicada.
- **Carga lazy + Backup Total:** se registró `FACU_STORAGE_KEY` en `ALL_JARVIS_KEYS` y `const FacuApp = lazy(() => import('../ModuloFacu/src/App'))` en `src/App.tsx`.

---

## 4. Migración y Mejora de `HeladerIAGestion` (Python → React en `heladeriaproyecto/heladeria-react`)

**Proyecto independiente:** `heladeriaproyecto/heladeria-react/` (`http://localhost:5180`)

### Equivalencia exacta con tu proyecto Python original
| Archivo Python original | Nuevo archivo React / TypeScript | Qué hace |
| :--- | :--- | :--- |
| `database.py` (tablas SQLite) | `src/types.ts` + `createInitialState()` en `src/utils/storage.ts` | Define `Product`, `Sale`, `StockMovement`, `CashShift`, `BusinessConfig` y datos seed |
| `logica.py` (reglas y validaciones) | `executeSale()` y `cancelSaleAndRestoreStock()` en `src/utils/storage.ts` | Lógica pura atómica: valida stock (incluyendo prorrateo en kg de cada sabor), descuenta, audita y revierte al anular |
| `impresora.py` (ticket 58mm) | `src/utils/ticketFormatter.ts` + `src/components/TicketModal.tsx` | Replica el formato 32 cols (58mm) / 48 cols (80mm), imprime con `@media print` y descarga `.txt` |
| `main.py` (Tkinter `Notebook`) | `src/App.tsx` + `PosView`, `CatalogView`, `StockView`, `CashView`, `FlavorPickerModal` | Interfaz táctil moderna separada por responsabilidad |

### Conceptos clave de lógica aplicados
1. **Prorrateo automático de bachas en kg:** al vender un formato con `pesoKgPorUnidad` (ej. `Pote 1 Kg` con 2 sabores elegidos), `executeSale` divide `1 kg / 2 = 0.5 kg` por cada bacha elegida y valida stock contra un `Map<productId, cantidadNecesaria>` antes de descontar nada (todo o nada, como una transacción SQL).
2. **Anulación auditable (`anulada: true`):** nunca se borra una venta con `DELETE`; `cancelSaleAndRestoreStock` invierte el mapa de cantidades (formatos + kg de sabores), suma de vuelta al stock y agrega movimientos de tipo `'anulacion'` en `stockMovements`.
3. **Clave compuesta del carrito (`productId::saborIds`):** permite tener en el mismo carrito dos `Potes 1/2 Kg` con distintos sabores como renglones separados, pero agrupa en `cantidad: 2` si tienen exactamente los mismos sabores.

---

## 5. Fix de Timer en Segundo Plano para PWA Móvil (`FocusTimerWidget`)

**Archivo modificado:** [FocusTimerWidget.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/FocusTimerWidget.tsx)

### A. Por qué pasaba el bug en celular (diagnóstico técnico)
- **Antes:** el cronómetro hacía `setInterval(() => setElapsedSeconds(prev => prev + 1), 1000)`.
- En Android/iOS (y Chrome en segundo plano), cuando salís de la PWA o bloqueás la pantalla **sin audio activo**, el sistema operativo **congela/suspende `setInterval`** al minuto para ahorrar batería.
- Cuando volvías a abrir la app, JavaScript seguía vivo en memoria (sin recargar la página) y solo hacía `prev + 1`, perdiendo todos los minutos que estuviste afuera. Con **Lavadora/Lluvia** activo no pasaba porque la reproducción de audio mantiene el proceso clasificado como sesión multimedia activa.

### B. Cómo se solucionó en la lógica y el código (Reloj Real `Date.now()`)
Reemplazamos el conteo de ticks por **dos anclas de reloj real** persistidas en `jarvis_focus_live_v1`:
1. `accumulatedSeconds`: segundos acumulados en tramos anteriores (antes de la última pausa).
2. `startedAtMs: number | null`: timestamp exacto (`Date.now()`) en el que apretaste **Arrancar / Seguir** (`null` cuando está pausado).

- **Cálculo exacto (`computeLiveElapsed`):**
  ```ts
  const delta = startedAtMs !== null ? Math.max(0, Math.floor((nowMs - startedAtMs) / 1000)) : 0;
  const total = accumulatedSeconds + delta;
  ```
- **Al pausar (`handleToggleRunning`):** congela `total` dentro de `accumulatedSeconds` y pone `startedAtMs = null`.
- **Al volver del segundo plano:** registramos listeners de `document.addEventListener('visibilitychange', ...)`, `window.addEventListener('focus', ...)` y `pageshow`. Apenas desbloqueás el celu o volvés a Jarvis, `syncNow()` recalcula el tiempo exacto contra el reloj del sistema operativo — aunque el navegador haya estado congelado 2 horas sin audio.
- Además, `useEffect` de persistencia ahora guarda `[accumulatedSeconds, startedAtMs]` (no `elapsedSeconds`), así que un tick atrasado **nunca pisa el timestamp real de inicio**.

---

## 6. Separación de `Modulo3D`, Unificación del Dump y Versión Limpia sin Mocks

**Archivos creados/modificados:**
- **Nuevo módulo:** [Modulo3D/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/Modulo3D/src/types.ts), [storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/Modulo3D/src/storage.ts), [App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/Modulo3D/src/App.tsx), [Calculator3D.tsx](file:///c:/Lua/Programacion/ModulosJarvis/Modulo3D/src/components/Calculator3D.tsx), [FilamentStockPanel.tsx](file:///c:/Lua/Programacion/ModulosJarvis/Modulo3D/src/components/FilamentStockPanel.tsx), [Farm3DModals.tsx](file:///c:/Lua/Programacion/ModulosJarvis/Modulo3D/src/components/Farm3DModals.tsx).
- **Limpieza de duplicados:** [ModuloCerebro/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/App.tsx) (ahora solo Tablero + Notas), [ModuloCalendario/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/App.tsx) y [DesktopDashboard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/DesktopDashboard.tsx) (se quitó `BrainDumpBox`).
- **Hub & Backup:** [src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/App.tsx), [LobbyHome.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/LobbyHome.tsx), [unifiedStorage.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/unifiedStorage.ts), [ContextBacklinksDrawer.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/ContextBacklinksDrawer.tsx), [engine.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/knowledge/engine.ts).

### Qué cambió en la lógica y en el código
1. **Separación de responsabilidades (`Modulo3D` vs `ModuloCerebro`):**
   - `Modulo3D` guarda su propio estado en `jarvis_3d_state_v1` (incluida en `ALL_JARVIS_KEYS`), se carga con `React.lazy(() => import('../Modulo3D/src/App'))` y suma **alta y eliminación de impresoras** (`PrinterModal` acepta `initialPrinter = null` para crear nuevas máquinas desde cero).
   - **Migración retrocompatible (`loadFarm3DState`):** si en tu dispositivo ya tenías impresoras, pedidos o filamentos dentro del viejo `jarvis_cerebro_state_v1`, los copia automáticamente la primera vez que abrís `Modulo3D`.
   - `ContextBacklinksDrawer` y `resolveContextBundle` ahora leen `orders3d` y `printers` desde `loadFarm3DState()` y navegan directo al módulo `'farm3d'`.
2. **Un único `⚡ Dump` central:**
   - Se eliminaron `BrainDumpBox.tsx` de `ModuloCalendario` y `DumpInboxPanel.tsx` de `ModuloCerebro`. Toda la captura rápida entra por el módulo global **`⚡ Dump`** (o la barra del Lobby), evitando tener 3 bandejas desconectadas.
3. **Versión de producción 100% limpia (cero datos mockeados/personales):**
   - Todos los `createInitial...()` (Calendario, Finanzas, Cerebro, 3D, Salud, Facu, Dump/Temas y Hub Extras) arrancan vacíos (`[]`) y `seedInitialHistoryIfEmpty()` ya no inyecta días falsos.
   - Se agregó `resetAllJarvisData()` en [unifiedStorage.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/unifiedStorage.ts) conectado al botón **`🧹 Empezar de cero`** en el Lobby (con doble confirmación), que borra las 11 llaves de `ALL_JARVIS_KEYS` en `localStorage` para limpiar datos de prueba viejos en un clic.

---

## 7. Fix de Rollover de Pendientes en `ModuloCalendario` (`findRolloverTasks`)

**Archivos modificados:**
- [ModuloCalendario/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/types.ts)
- [ModuloCalendario/src/utils/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/utils/storage.ts)
- [ModuloCalendario/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/App.tsx)
- [ModuloCalendario/src/components/DesktopDashboard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/DesktopDashboard.tsx)

### A. Por qué ocurría el bug (caso real detectado en backup)
- Si creabas una tarea el **15**, la traías el **18** y la tildabas como completada el **18**, su copia vieja en el registro del **15** seguía con `completed: false`.
- Al llegar el **19**, `findRolloverTasks` recorría los últimos 7 días hacia atrás sin acumular un conjunto de tareas ya resueltas en días intermedios: al ver el 18 sin pendientes, seguía hasta el 15 y volvía a ofrecer la tarea ya resuelta (y también resucitaba tareas elevadas a Cerebro el 16, o arrastraba hábitos fijos como Gym en días de descanso).

### B. Cómo se resolvió en lógica y código
1. **`resolvedTitles` acumulativo al retroceder días:** en `findRolloverTasks` arrancamos un `Set<string>` con los títulos ya presentes hoy, elevados hoy y los títulos de **plantillas recurrentes** (`!t.isOneOff`).
2. **Al retroceder día por día (`i = 1..7`):**
   - Primero suma al `Set` todos los títulos de `prevRec.elevatedToBrain` (si el 16 se elevó a Cerebro, el 15 ya no la ofrece).
   - Solo ofrece tareas puntuales (`t.isOneOff === true`), no completadas, no descartadas (`!t.rolloverDismissed`) y que **no** estén en `resolvedTitles`.
   - Antes de retroceder al día anterior, agrega al `Set` todas las tareas de `prevRec` con `completed === true` o `rolloverDismissed === true` (si el 18 se completó, el 15 ya queda automáticamente cerrado).
3. **Preview y descarte explícito (`handleDismissRolloverTasks`):** el banner ahora muestra el título de los pendientes antes de traerlos y suma un botón **`✕`** que marca `rolloverDismissed: true` en el día origen para descartar pendientes viejos que decidiste no hacer.

---

## 8. Sistema de Módulos Personalizables (`Core + Opcionales` — Base Comercial)

**Archivos creados/modificados:**
- [src/utils/moduleRegistry.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/moduleRegistry.ts)
- [src/components/ModulesManagerModal.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/ModulesManagerModal.tsx)
- [src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/App.tsx), [src/components/LobbyHome.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/LobbyHome.tsx), [src/utils/unifiedStorage.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/unifiedStorage.ts)
- [Docu/01_SQL_Server_Schema.sql](file:///c:/Lua/Programacion/ModulosJarvis/Docu/01_SQL_Server_Schema.sql) (`EnabledModulesJson` en `JarvisUser`)

### Cómo funciona en la lógica y en el código
1. **Registro declarativo (`MODULE_CATALOG` en `moduleRegistry.ts`):**
   - Cada módulo tiene `tier: 'core' | 'addon'`, `name`, `tagline`, `accentClass` y `features[]`.
   - **Base fija (`CORE_MODULE_IDS`):** `['dump', 'calendario', 'cerebro']` — siempre garantizados mediante `Set([...CORE_MODULE_IDS, ...ids])`, así ningún usuario puede dejar la app vacía por error.
   - **Opcionales (`tier: 'addon'`):** `finanzas`, `farm3d`, `salud`, `facu`. Preparado para el día de mañana filtrar por plan/licencia pagada desde SQL Server (`JarvisUser.EnabledModulesJson`).
2. **Carga inteligente sin romper usuarios existentes (`loadEnabledModules`):**
   - Si no existe `jarvis_enabled_modules_v1` en `localStorage`:
     - Un **usuario nuevo** arranca únicamente con los **3 módulos base** (`Dump`, `Rutina`, `Cerebro`).
     - Un **usuario existente** que ya tenía datos reales guardados en `Finanzas`, `3D`, `Salud` o `Facu` (`hasNonEmptyData(...)`) recibe esos módulos activados automáticamente en la primera carga para no ocultarle nada de golpe.
3. **Renderizado dinámico y navegación segura (`src/App.tsx` + `LobbyHome.tsx`):**
   - La barra superior filtra `navButtons` contra `enabledModules` (`visibleNavButtons`).
   - Un `useEffect` verifica que si apagás el módulo que estabas viendo actualmente, te devuelve automáticamente a `'lobby'`.
   - En `LobbyHome`, las tarjetas de módulos opcionales solo se renderizan si `isEnabled(id)` es `true`, y al final aparece la tarjeta **`🧩 Agregar Módulos`** indicando cuántos módulos extra tenés disponibles para sumar.
   - Desactivar un módulo **jamás borra sus llaves de `localStorage`**: si lo volvés a prender, recuperás todo intacto.

---

## 9. Diario / Nota del Día en `ModuloCalendario` + Promoción a Nota Fija en Cerebro

**Archivos creados/modificados:**
- [DailyJournalBox.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/DailyJournalBox.tsx)
- [ModuloCalendario/src/utils/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/utils/storage.ts) (`promoteDailyNoteToBrainNote`)
- [ModuloCalendario/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/App.tsx) y [DesktopDashboard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/DesktopDashboard.tsx)

### Cómo funciona en la lógica y en el código
1. **Separación limpia de 3 espacios de escritura:**
   - **`⚡ Dump`**: captura rápida conectada por `#`/`@` + conversión a tareas/gastos.
   - **`🧠 Cerebro → Notas`**: notas permanentes/fijas (atemporales).
   - **`📅 Rutina → Diario / Nota del Día`**: texto libre asociado a cada fecha (`DayRecord.note` en `jarvis_daily_records_v1`, ya indexado por `HistorySearchModal`).
2. **Comportamiento reactivo al cambiar de fecha (`DailyJournalBox`):**
   - Un `useEffect(..., [dateStr, defaultCollapsed])` colapsa la caja automáticamente en móvil cuando navegás a un día vacío (`defaultCollapsed && !note.trim()`), y la despliega sola cuando visitás un día que sí tiene texto escrito.
3. **Promoción a Nota Fija (`promoteDailyNoteToBrainNote`):**
   - El botón **`📌 Pasar a Nota fija (Cerebro)`** lee `jarvis_cerebro_state_v1` directo desde `localStorage`, usa la primera línea (hasta 48 caracteres) como título y crea una `BrainNote` permanente sin sacar tu nota del diario del día.

---

## 10. Limpieza de referencias de marca externa y fallback de micro-hábitos

**Archivos modificados:**
- UI visible y metadatos PWA: [DesktopDashboard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/DesktopDashboard.tsx), [CalendarModal.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/CalendarModal.tsx), [manifest.json](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/public/manifest.json)
- Fallback de datos: [ModuloCerebro/src/utils/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/utils/storage.ts)
- Comentarios de código, estilos y documentación: [HeaderWidget.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/HeaderWidget.tsx), [JarvisMascot.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/JarvisMascot.tsx), [sound.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/utils/sound.ts), [ModuloCalendario/index.html](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/index.html), [icon.svg](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/public/icon.svg), CSS de cada módulo, `README.md` y archivos de `Docu/`.

### Cómo funciona en la lógica y en el código
1. **Textos visibles y metadatos propios de Jarvis:**
   - En `DesktopDashboard.tsx` el título del panel de rachas pasó a **`Métricas de Racha`**.
   - En `CalendarModal.tsx` la descripción del calendario histórico pasó a referenciar **`racha diaria`**.
   - En `ModuloCalendario/public/manifest.json` la `description` de la PWA ahora describe una estética **`gamificada compacta`**.
2. **Eliminación de fallback hardcodeado en `loadBrainState()` (`ModuloCerebro/src/utils/storage.ts`):**
   - Antes, si un estado guardado viejo en `localStorage` no tenía el campo `microLabels` (o venía vacío/corrupto), la línea `Array.isArray(parsed.microLabels) ? parsed.microLabels : [...]` inyectaba un array de micro-hábitos de ejemplo precargados.
   - Ahora cae en `[]` (array vacío), manteniendo el arranque 100% limpio para usuarios nuevos y evitando que reaparezcan hábitos de ejemplo.

---

## 11. Nuevo Módulo Add-on `ModuloProyectos` (Proyectos Tech & Laburo)

**Archivos creados:**
- [ModuloProyectos/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloProyectos/src/types.ts)
- [ModuloProyectos/src/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloProyectos/src/storage.ts)
- [ModuloProyectos/src/components/NewProjectModal.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloProyectos/src/components/NewProjectModal.tsx)
- [ModuloProyectos/src/components/ProjectWorkspace.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloProyectos/src/components/ProjectWorkspace.tsx)
- [ModuloProyectos/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloProyectos/src/App.tsx)

**Archivos integrados en el Hub:**
- [src/utils/moduleRegistry.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/moduleRegistry.ts), [src/utils/unifiedStorage.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/unifiedStorage.ts), [src/components/ModulesManagerModal.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/ModulesManagerModal.tsx), [src/components/LobbyHome.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/LobbyHome.tsx), [src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/App.tsx), [tailwind.config.js](file:///c:/Lua/Programacion/ModulosJarvis/tailwind.config.js), [tsconfig.json](file:///c:/Lua/Programacion/ModulosJarvis/tsconfig.json) y [Docu/01_SQL_Server_Schema.sql](file:///c:/Lua/Programacion/ModulosJarvis/Docu/01_SQL_Server_Schema.sql) (`TechProject`, `TechProjectItem`, `TechProjectLog`).

### Cómo funciona en la lógica y en el código
1. **Diseño anti-dispersión (Límite WIP + `"¿En qué quedé?"`):**
   - El estado principal (`ProjectsState` en `localStorage` bajo la llave `jarvis_proyectos_state_v1`) guarda `wipLimit` (por defecto `3`) y `projects: TechProject[]`.
   - En `ModuloProyectos/src/App.tsx`, `useMemo` calcula cuántas tarjetas tienen `status === 'en_foco'`. Si `metrics.inFocus > state.wipLimit`, se enciende una alerta visual recordando pausar algún frente antes de abrir otro.
   - La vista híbrida divide la pantalla en **Centro de Mando** (`selectedProjectId === null`) y **Ficha Profunda (`ProjectWorkspace`)** cuando hacés clic en una tarjeta.
2. **Retomar un proyecto en 5 segundos (`ProjectWorkspace.tsx` — 4 pestañas):**
   - **Pestaña `¿En qué quedé? & Bitácora`:** permite editar inline `nextStep`, `lastProgress` y `blocker`. El botón **`Ya lo hice`** (`handleCompleteNextStep`) archiva automáticamente el `nextStep` en el array `logs` con fecha/hora y limpia el campo para definir el siguiente paso. El formulario de **Checkpoint** guarda una entrada cronológica y, si cargás horas, suma automáticamente a `loggedHours`.
   - **Pestaña `Tareas, Bugs & Ideas`:** clasifica cada `ProjectItem` en `hito | bug | idea | infra` con prioridad `alta | media | baja`. Las ideas no ensucian la barra de progreso (`getProjectProgress` calcula el `%` solo sobre ítems accionables). El botón **`🧭 Fijar próximo`** copia cualquier tarea al campo `nextStep` en 1 clic.
   - **Pestaña `Ficha Técnica & Accesos`:** centraliza `repoUrl`, `deployUrl`, `localPath` (con botón de copiar al portapapeles usando `navigator.clipboard.writeText`), `infraSummary`, chips editables de `stack`, `links` personalizados y `techNotes` monoespaciadas.
   - **Pestaña `Cliente & Horas`:** pensada para diferenciar proyectos `propio`, `cliente` y `freelance`, con cliente/referente, presupuesto en ARS/USD, estado de cobro y botones rápidos `+0.5h / +1h / +2h / +4h`.
3. **Puente directo a `ModuloCalendario` (`sendProjectTaskToTodayRoutine` en `storage.ts`):**
   - Lee `jarvis_daily_records_v1` del día de hoy, agrega una tarea puntual (`isOneOff: true`) con prefijo `[CODIGO] Título` evitando duplicados, recalcula las estadísticas con `calculateRecordStats` y guarda.
   - Se puede disparar tanto desde el Centro de Mando (sobre el `nextStep`) como desde cualquier ítem dentro del proyecto.
4. **Integración como Add-on limpio:**
   - Registrado como `'proyectos'` (`tier: 'addon'`) en `MODULE_CATALOG`. Se activa/desactiva desde **`Módulos`** sin perder datos, entra automáticamente en **`Backup Total` / `Restaurar` / `Empezar de cero`**, y muestra telemetría en vivo en el **Lobby** (`En foco X/Y`, bugs abiertos y próximo paso prioritario).









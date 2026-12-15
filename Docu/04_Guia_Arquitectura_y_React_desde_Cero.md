# 🧠 Guía de Arquitectura de Jarvis OS + React desde Cero (para Devs de GeneXus / SQL)

Esta guía está pensada para que puedas **leer, entender y modificar cualquier archivo de Jarvis OS por tu cuenta**, explicando cómo funciona React + TypeScript desde cero con analogías directas a **GeneXus y SQL**, y mostrando cómo se diseñó y programó el proyecto paso a paso.

---

## 1. Diccionario Rápido: GeneXus ↔ React + TypeScript

Si venís de **GeneXus** y **SQL**, ya sabés el 80% de los conceptos — solo cambian los nombres:

| Concepto en GeneXus / SQL | Equivalente en React + TypeScript (Jarvis OS) | Ejemplo real en este proyecto |
| :--- | :--- | :--- |
| **SDT** (Structured Data Type) | `interface` o `type` en `types.ts` | `Task`, `BrainCard`, `FinanceState`, `FacuSubject` |
| **Web Panel / Web Component** | **Componente React** (función `.tsx` que devuelve JSX/HTML) | `LobbyHome`, `TaskCard`, `ActionBoard`, `Calculator3D` |
| **`Parm(in:&var, out:&ev)`** | **`props`** (argumentos que un padre le pasa a un hijo) | `<TaskCard task={task} onToggle={handleToggleTask} />` |
| **Variable de pantalla (`&Var`)** | **`useState`** (cuando la cambiás con `setX(...)`, React redibuja sola la pantalla) | `const [activeModule, setActiveModule] = useState('lobby')` |
| **Evento `Start` / `Refresh`** | **`useEffect`** (corre al abrir la pantalla o cuando cambia una variable observada) | `useEffect(() => { setTelemetry(readHubTelemetry()); }, [activeModule])` |
| **Variable calculada en memoria** | **`useMemo`** (recalcula totales/filtros solo si cambió el array base) | `monthlyIncome`, `filteredCards`, `upcomingExams` |
| **Business Component / `For each`** | Funciones en **`storage.ts`** (hoy leen/escriben `localStorage`; mañana llaman a tu API GeneXus) | `loadFinanceState()`, `saveFinanceState(next)` |
| **Estilos / Design System** | **Tailwind CSS** (clases utilitarias directo en `className="..."`) | `bg-slate-900 rounded-2xl p-4 text-cyan-300` |
| **Master Page** | **`src/App.tsx`** (la barra fija de arriba + el contenedor que cambia de módulo) | Barra superior con `Lobby / Dump / Rutina / Finanzas / Cerebro / Salud / Facu` |

---

## 2. Anatomía de la Carpeta del Proyecto

Jarvis OS usa una arquitectura **Modular Monorepo ligera**: una raíz (`src/`) que funciona como **sistema operativo contenedor (Hub)**, más 5 subcarpetas independientes para cada dominio:

```text
ModulosJarvis/
├── index.html                 ← Único archivo HTML que abre el navegador
├── package.json               ← Dependencias (React, Vite, Tailwind, lucide-react, date-fns)
├── vite.config.ts             ← Empaquetador rápido (dev server en :5170 y build a dist/)
├── tailwind.config.js         ← Le dice a Tailwind en qué carpetas buscar clases CSS
├── tsconfig.json              ← Le dice a TypeScript qué carpetas compilar y validar
├── public/                    ← Íconos PWA, manifest.json y sw.js (Service Worker offline)
│
├── src/                       ← 🏠 EL HUB PRINCIPAL (Jarvis OS)
│   ├── main.tsx               ← Punto de entrada: monta <App /> dentro de index.html
│   ├── App.tsx                ← Master Page: barra superior, módulos lazy, Foco, Backlinks
│   ├── index.css              ← Estilos globales + botones 3D estilo Duolingo (.duo-card, .duo-btn-*)
│   ├── components/
│   │   ├── LobbyHome.tsx      ← Pantalla de inicio (Manifiesto, Ánimo, Captura rápida, 5 cards)
│   │   ├── DumpStreamView.tsx ← ⚡ Dump por Bloques + 📝 Modo Bloc Libre
│   │   ├── ContextBacklinksDrawer.tsx ← 🔗 Panel lateral de menciones y conexiones
│   │   ├── FocusTimerWidget.tsx       ← ⏱️ Cronómetro + sintetizador Web Audio (Lavadora/Lluvia)
│   │   ├── KnowledgeModals.tsx        ← Modales para crear temas y convertir bloque → gasto
│   │   └── HubPwaBanner.tsx           ← Banner para instalar PWA en el celular
│   ├── knowledge/
│   │   ├── types.ts           ← SDTs del grafo (DumpBlock, JarvisTopic, EntityLink)
│   │   └── engine.ts          ← Motor de regex de temas, detector de montos ("20k") y backlinks
│   └── utils/
│       ├── unifiedStorage.ts  ← Telemetría del Lobby + Backup Total JSON (9 llaves)
│       └── hubExtrasStorage.ts← Storage de Manifiesto, Ánimo y sesiones de Foco
│
├── ModuloCalendario/src/      ← 📅 Módulo 1: Rutina, Obligatorias, Rollover, Recompensas
├── ModuloFinanzas/src/        ← 💰 Módulo 2: ARS/USD, Presupuestos, Metas, Deudas, Créditos
├── ModuloCerebro/src/         ← 🧠 Módulo 3: Tablero 4 cols, Notas, Granja 3D, Calc, Stock
├── ModuloSalud/src/           ← 🥗 Módulo 4: Comidas semanales, Compras, Vacuna, Turnos
├── ModuloFacu/src/            ← 🎓 Módulo 5: Materias, Parciales, Links, Horarios, Promedio
└── Docu/                      ← 📚 Esta documentación (SQL, API GeneXus, Roadmap, Guía)
```

---

## 3. Cómo Arranca la App (Paso a Paso desde que abrís el navegador)

1. El navegador abre **`index.html`**, que tiene un único `<div id="root"></div>` y carga **`src/main.tsx`**.
2. **`src/main.tsx`** le dice a React: *"Renderizá `<App />` adentro de `#root`"*.
3. **`src/App.tsx`** se ejecuta por primera vez:
   - Lee de `localStorage` en qué módulo estabas (`jarvis_hub_active_module`, por defecto `'lobby'`).
   - Llama a `readHubTelemetry()`, `loadKnowledgeState()` y `loadHubExtras()`.
   - Dibuja la **barra superior fija** (`<nav>`).
   - Según el valor de `activeModule`, muestra `<LobbyHome />`, `<DumpStreamView />` o uno de los 5 módulos cargados con **`React.lazy(...)`**.
4. **¿Qué hace `React.lazy(...)`?**
   ```tsx
   const CalendarioApp = lazy(() => import('../ModuloCalendario/src/App'));
   ```
   En lugar de descargar el código de los 5 módulos juntos al abrir la página (lo que haría lento el inicio en celular), Vite genera un archivito `.js` separado por cada módulo y el navegador **solo lo descarga la primera vez que tocás esa pestaña**. Mientras carga esos milisegundos, `<Suspense fallback={...}>` muestra el spinner *"Cargando módulo Jarvis..."*.

---

## 4. Los 5 Conceptos Clave de React que Usamos en Todo el Código

### Concepto 1: Flujo de datos en 1 sentido ("Datos bajan, Eventos suben")
En React, un componente hijo **nunca modifica directamente las variables del padre**.
- El padre le **baja datos** por `props` (ej. `task={task}`).
- El padre le **baja funciones** para avisar cambios (ej. `onToggle={handleToggleTask}`).
- Cuando hacés clic en el checkbox dentro de [TaskCard.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/components/TaskCard.tsx), el hijo solo avisa `onToggle(task.id)`. El padre ([ModuloCalendario/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCalendario/src/App.tsx)) actualiza el estado, recalcula estadísticas y guarda en `localStorage`.

```mermaid
flowchart TB
    Padre["ModuloCalendario/src/App.tsx\n(Dueño del estado: records, tasks)"]
    Hijo["TaskCard.tsx\n(Solo muestra la tarjeta y captura clics)"]
    LS[("localStorage")]

    Padre -->|"Props: task, rewardsUnlocked"| Hijo
    Hijo -->|"Callback: onToggle(task.id)"| Padre
    Padre -->|"saveRecords(nextRecords)"| LS
```

### Concepto 2: Inmutabilidad (por qué siempre ves `...prev` y `.map()` / `.filter()`)
En GeneXus hacés `&Task.Completed = true` directo. En React **NO** modificás un objeto o array existente en el lugar, porque React compara referencias de memoria para saber si tiene que redibujar la pantalla.
Por eso en todo Jarvis vas a ver este patrón:
- **Editar un ítem de una lista (`.map`):**
  ```ts
  // Crea un array nuevo cambiando SOLO la tarjeta cuyo id coincide
  cards: prev.cards.map((c) => (c.id === id ? { ...c, completed: !c.completed } : c))
  ```
- **Agregar un ítem arriba de todo (`[nuevo, ...viejos]`):**
  ```ts
  transactions: [newTx, ...prev.transactions]
  ```
- **Borrar un ítem (`.filter`):**
  ```ts
  cards: prev.cards.filter((c) => c.id !== id)
  ```

### Concepto 3: El patrón `updateState` (Estado + Persistencia atómica)
En casi todos los módulos ([ModuloFinanzas/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFinanzas/src/App.tsx), [ModuloCerebro/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/App.tsx), [ModuloSalud/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloSalud/src/App.tsx), [ModuloFacu/src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFacu/src/App.tsx)) repetimos exactamente esta función:

```ts
const updateState = (updater: (prev: BrainState) => BrainState) => {
  setState((prev) => {
    const next = updater(prev); // 1. Calcula el nuevo estado en memoria
    saveBrainState(next);       // 2. Lo guarda inmediatamente en localStorage
    return next;                // 3. Le entrega el estado nuevo a React para redibujar
  });
};
```
**Por qué es genial este patrón:**
- Jamás te olvidás de guardar un cambio en `localStorage`.
- Cuando conectes tu backend de GeneXus, solo agregás la llamada de sync **adentro de `save...State`**, sin tener que tocar ni un solo botón ni pantalla.

### Concepto 4: `useMemo` para evitar trabajo innecesario
Cuando tenés una lista filtrada o un cálculo de totales (por ejemplo, sumar todos los gastos del mes convertidos a USD en Finanzas, o agrupar los bloques del Dump por fecha):
```ts
const filteredCards = useMemo(() => {
  return state.cards.filter(...);
}, [state.cards, areaFilter, searchQuery]);
```
El array del final `[state.cards, areaFilter, searchQuery]` se llama **array de dependencias**: React memoriza el resultado y **solo vuelve a filtrar** si cambió alguno de esos 3 valores (no cada vez que movés otro estado como abrir un modal).

### Concepto 5: Cómo se comunican los módulos entre sí (`localStorage` + `reloadNonce`)
Cada módulo vive aislado en su carpeta, pero se hablan de dos maneras limpias:
1. **Lectura/escritura directa a la llave destino** (ej. cuando en `ModuloCerebro` tocás `📅 Hoy`, `sendBrainCardToCalendarToday` abre `jarvis_daily_records_v1`, agrega la tarea y guarda).
2. **`reloadNonce` en `src/App.tsx`:** cuando el Hub global modifica datos de un módulo que podría estar montado (ej. el Timer de Foco suma `+1h` a Estudio mientras estás mirando `ModuloCalendario`), sube `reloadNonce` en `+1`. Como el contenedor tiene `key={`${activeModule}-${reloadNonce}`}`, React remonta ese módulo y vuelve a leer `localStorage` fresco al instante.

---

## 5. Cómo Fue Programado Jarvis OS (El Método Paso a Paso)

Si mañana querés agregar vos un **módulo nuevo** (por ejemplo `ModuloGym` o `ModuloClientes3D`), seguí exactamente la misma receta de 5 pasos con la que programamos cada módulo acá:

### Paso 1 — Diseñar el modelo de datos en `types.ts` (tus SDTs)
Antes de dibujar un solo botón, definís qué entidades existen y qué campos tiene cada una. TypeScript te cuida las espaldas: si escribís mal un nombre de campo (ej. `targetCount` en vez de `targetValue`), `npm run build` (`tsc`) te frena en el acto antes de que llegue al navegador.

### Paso 2 — Crear la capa de persistencia en `storage.ts`
Acá van siempre las mismas 4 piezas:
1. `STORAGE_KEY = 'jarvis_mimodulo_state_v1'`
2. `createInitialState()` con datos de ejemplo útiles para arrancar sin pantallas vacías.
3. `loadState()` con **retrocompatibilidad defensiva**: si el usuario ya tenía datos viejos en `localStorage` y vos agregaste un campo nuevo (como hicimos con `debts`, `credits` o `filamentStock`), hacés `Array.isArray(parsed.campoNuevo) ? parsed.campoNuevo : defaultValue` para **nunca romperle los datos existentes**.
4. `saveState(state)` envuelto en `try/catch`.

### Paso 3 — Armar los componentes chicos y enfocados
En vez de meter 2.000 líneas en un solo archivo, separás las piezas con responsabilidad única:
- `TaskCard.tsx`: solo sabe dibujar una tarea y avisar clics.
- `Calculator3D.tsx`: solo hace las cuentas de costos 3D y arma el texto para copiar.
- `DebtsAndCreditsPanel.tsx`: solo maneja deudas, splits y créditos.

### Paso 4 — Orquestar en `App.tsx` del módulo
El `App.tsx` del módulo junta:
- El `useState` principal cargado desde `storage.ts`.
- Los handlers (`handleAdd...`, `handleToggle...`, `handleDelete...`).
- La barra de pestañas internas y la vista Mobile / Desktop.

### Paso 5 — Enchufarlo al Hub raíz (siempre los mismos 5 archivos)
1. `tsconfig.json` → agregar `"ModuloNuevo/src"` en `include`.
2. `tailwind.config.js` → agregar `"./ModuloNuevo/src/**/*.{js,ts,jsx,tsx}"` en `content`.
3. `src/utils/unifiedStorage.ts` → sumar la `STORAGE_KEY` a `ALL_JARVIS_KEYS` (así entra sola en el **Backup Total**) y agregar su resumen a `readHubTelemetry()`.
4. `src/components/LobbyHome.tsx` → sumar su tarjeta en vivo.
5. `src/App.tsx` → `const NuevoApp = lazy(...)`, sumar el botón en `navButtons` y renderizarlo cuando `activeModule === 'nuevo'`.
6. Correr **`npm run build`** para confirmar `0` errores de TypeScript y de bundle.

---

## 6. Por Dónde Empezar a Leer el Código (Ruta de Estudio Sugerida)

Si querés sentarte 30 minutos a leer código real de Jarvis y entenderlo sin abrumarte, leelo en este orden (de lo más chico y claro a lo más grande):

1. [ModuloFacu/src/types.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFacu/src/types.ts) y [ModuloFacu/src/storage.ts](file:///c:/Lua/Programacion/ModulosJarvis/ModuloFacu/src/storage.ts) → ejemplo súper limpio y moderno de SDTs + persistencia + migración.
2. [ModuloCerebro/src/components/Calculator3D.tsx](file:///c:/Lua/Programacion/ModulosJarvis/ModuloCerebro/src/components/Calculator3D.tsx) → componente autocontenido perfecto para entender `useState`, inputs controlados y cálculos en tiempo real.
3. [src/App.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/App.tsx) → el corazón que une todos los módulos, los estados globales y la barra superior.
4. [src/knowledge/engine.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/knowledge/engine.ts) → pura lógica TypeScript (sin JSX): regex de temas, detector de montos (`extractMoneyHint`) y resolutor de backlinks (`resolveContextBundle`).
5. [src/components/FocusTimerWidget.tsx](file:///c:/Lua/Programacion/ModulosJarvis/src/components/FocusTimerWidget.tsx) → ejemplo real de `useEffect` con intervalos (`setInterval`), `useRef` y Web Audio API.

---

## 7. Comandos Diarios para Desarrollar y Probar

```powershell
# 1. Levantar Jarvis OS en modo desarrollo con recarga instantánea (http://localhost:5170)
npm run dev

# 2. Compilar TypeScript (chequea tipos) + armar bundle de producción (dist/)
npm run build

# 3. Ver el build de producción localmente tal cual queda en Vercel
npm run preview
```

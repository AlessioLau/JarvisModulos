# 🤖 Jarvis OS — Suite de Organización Integral

Ecosistema modular de productividad personal con estética **Jarvis + Duolingo**, soporte **PWA instalable en celular** e interfaz dedicada **Command Center para PC**.

Desde la raíz del proyecto corre el **Lobby Unificado (`Jarvis OS`)** que agrupa los 3 módulos en una sola aplicación con telemetría en vivo, navegación instantánea y **Backup Maestro Total JSON**. Además, cada subcarpeta sigue funcionando como módulo independiente.

---

## 📂 Módulos Integrados

### 🏠 Lobby Unificado + ⚡ Dump por Bloques & Backlinks (`src/` — Raíz del repo)
- **Pantalla de Inicio en Vivo:** Muestra de un vistazo tu racha y avance diario, balance mensual ARS/USD, estado de tus impresoras 3D y barra de **Captura Rápida al Dump**.
- **⚡ Dump por Bloques (`DumpBlock` + `JarvisTopic` + `EntityLink`):** Cada `Enter` crea un registro atómico con fecha/hora (`Shift+Enter` salto interno, `Tab` sub-bloque anidado, modo pegado multilínea). Detecta automáticamente tus temas/entidades (`#Hi`, `@Lobsan`, `#Sendbox`, `#AM1`, etc.) con autocompletado `#`/`@` y permite convertir cualquier línea en **Tarea**, **Gasto** (auto-detecta montos como `20k` o `15 usd`), **Tarjeta** o **Nota** dejando el vínculo vivo.
- **🔗 Drawer Global de Backlinks (`Conexiones`):** Desde cualquier módulo podés abrir un tema, tarea, gasto, pedido 3D o bloque del Dump y ver **todos los lugares donde se lo mencionó** más su impacto financiero acumulado.
- **Backup Total JSON:** Exportá e importá en un único archivo los datos completos de todos los módulos + el grafo de Dump/Backlinks.
- **PWA Única (`Jarvis OS`):** Una sola instalación en tu celular para todo Jarvis.

### 1. [`ModuloCalendario`](./ModuloCalendario) — Rutina & Diario v1.1
- Barra compacta de micro-hábitos **`Rutinario`** en 1 toque (`Creatina`, `Dientes`, `10p Lectura`, `Duolingo`, `Hacer cama`, `Server Coop`).
- Tareas **Obligatorias** (con programación por días de la semana y contadores de horas), **Pendientes puntuales** por área (`#Send`, `#3D`, `#Facu`, `#Proyectos`, `#Salud`, `#Personal`) con subtareas y **arrastre automático** de pendientes de ayer.
- **Recompensas bloqueadas con candado** que se liberan con confeti y fanfarria al completar las obligatorias.
- **Brain Dump diario** por fecha con conversor automático de líneas `.` / `x.` / `-`, tira semanal y **buscador global del historial**.

### 2. [`ModuloFinanzas`](./ModuloFinanzas) — Control ARS / USD
- Multimoneda **ARS + USD** con cotización editable y conversión automática.
- Ingresos/gastos diarios por categoría + gráfico donut de distribución.
- Presupuestos mensuales con alertas visuales y sonoras (80% / 100%).
- Metas de ahorro gamificadas, gastos fijos recurrentes con pago en 1 clic y seguimiento de cuotas de tarjeta de crédito.

### 3. [`ModuloCerebro`](./ModuloCerebro) — Dump, Tablero & Granja 3D
- Tablero de acción en 4 columnas (**Urgente / Planificar / Delegar / Recordatorio**) filtrable por área y buscador.
- Bandeja de **Brain Dump** con clasificador automático por área y prioridad.
- Monitor de tus **4 impresoras 3D** (`Hi`, `Messi`, `WD`, `AK2N`) + cola de pedidos por cliente con asignación directa a impresoras libres.
- Notas, minutas y links fijables.

---

## 🚀 Cómo Ejecutarlo Localmente

### Suite Completa Unificada (Recomendado)
```bash
npm install
npm run dev
```
Abre **[http://localhost:5170](http://localhost:5170)** en tu navegador.

### Módulos por Separado (Opcional)
- `ModuloCalendario`: `cd ModuloCalendario && npm run dev` → `http://localhost:5173`
- `ModuloFinanzas`: `cd ModuloFinanzas && npm run dev` → `http://localhost:5174`
- `ModuloCerebro`: `cd ModuloCerebro && npm run dev` → `http://localhost:5175`

---

## 🌐 Deploy Unificado en Vercel (1 sola app para todo)

1. Subí los cambios a GitHub (`git push`).
2. En **[Vercel](https://vercel.com)**, creá (o editá) tu proyecto apuntando al repositorio **`ModulosJarvis`**.
3. Dejá el **Root Directory** en la **raíz (`.` / vacío)** — Vercel detecta Vite automáticamente (`npm run build` → `dist`).
4. Hacé clic en **Deploy**.
5. Abrí tu URL HTTPS desde el celular e instalá **Jarvis OS** como una única PWA con los 3 módulos adentro.

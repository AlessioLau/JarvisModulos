# 🤖 Jarvis OS — Suite de Organización Integral

Ecosistema modular de productividad personal con estética **Jarvis + Duolingo**, soporte **PWA instalable en celular** e interfaz dedicada **Command Center para PC**.

Desde la raíz del proyecto corre el **Lobby Unificado (`Jarvis OS`)** que agrupa los **6 módulos** (`Rutina`, `Finanzas`, `Cerebro`, `3D`, `Salud`, `Facu`) + el **`⚡ Dump` único** (Bloques / Modo Bloc Libre) + **Timer de Foco con Ruido de Lavadora** en una sola aplicación sin datos mockeados hardcodeados, con telemetría en vivo y **Backup Maestro Total JSON**.

---

## 📂 Módulos Integrados

### 🏠 Lobby Unificado, ⚡ Dump & Herramientas Globales (`src/` — Raíz del repo)
- **Pantalla de Inicio en Vivo:** Muestra tu **Manifiesto Matutino** editable, pulso de **Estado de Ánimo** diario, acceso rápido a **Foco + Lavadora**, barra de **Captura Rápida al Dump** y tarjetas en vivo de los 5 módulos.
- **⚡ Dump por Bloques + 📝 Modo Bloc Libre (`DumpBlock` + `JarvisTopic` + `EntityLink`):**
  - Alterná entre **Bloques** (cada `Enter` crea un registro atómico, `Tab` anida, autocompletado `#`/`@` y conversión en 1 clic a Tarea, Gasto, Tarjeta o Nota) y **Modo Bloc Libre** (editor tipo Bloc de notas de corrido con indentado con `Tab`, detección de temas en vivo y guardado `Ctrl+S` que sincroniza manteniendo tus vínculos).
- **🔗 Drawer Global de Backlinks (`Conexiones`):** Abrí cualquier tema, tarea, gasto, pedido 3D o bloque del Dump y mirá **todos los lugares donde se lo mencionó** más su impacto financiero acumulado.
- **⏱️ Timer de Foco + Ruido de Lavadora (`FocusTimerWidget`):** Cronómetro o bloques fijos (25/50/60/90 min) por categoría (`Estudio`, `Laburo`, `Proyectos`, `3D`, `Chill`) que acredita horas de estudio automáticamente en `ModuloCalendario`, más generador **100% offline con Web Audio API** de ruido blanco tipo **🌀 Lavadora** y **🌧️ Lluvia**.
- **Backup Total JSON:** Exportá e importá en un único archivo los datos completos de todos los módulos, el grafo del Dump, Salud, Facu y Foco.

### 1. [`ModuloCalendario`](./ModuloCalendario) — Rutina & Diario v1.1
- Barra compacta de micro-hábitos **`Rutinario`** en 1 toque (`Creatina`, `Dientes`, `10p Lectura`, `Duolingo`, `Hacer cama`, `Server Coop`).
- Tareas **Obligatorias** (con programación por días de la semana y contadores de horas), **Pendientes puntuales** por área con subtareas y **arrastre automático** de pendientes de ayer.
- **Recompensas bloqueadas con candado** que se liberan con confeti y fanfarria al completar las obligatorias.
- **Brain Dump diario** por fecha, tira semanal y **buscador global del historial**.

### 2. [`ModuloFinanzas`](./ModuloFinanzas) — Control ARS / USD, Deudas & Créditos
- Multimoneda **ARS + USD** con cotización editable y conversión automática.
- Ingresos/gastos diarios por categoría + gráfico donut de distribución.
- Presupuestos mensuales con alertas (80% / 100%), metas de ahorro, gastos fijos y cuotas de tarjeta.
- **Deudas, Splits & Créditos:** Control de quién te debe / a quién le debés, divisor rápido tipo Tricount (ej. pizzas entre amigos) y seguimiento de créditos activos (Ualá / Mercado Pago) con botón **"Abonar"** conectado a gastos.

### 3. [`ModuloCerebro`](./ModuloCerebro) — Tablero de Acción & Notas Permanentes
- Tablero en 4 columnas (**Urgente / Planificar / Delegar / Recordatorio**) filtrable por área y búsqueda, vinculado bidireccionalmente con `ModuloCalendario` (`📅 Hoy` / `🧠 Elevar a Cerebro`).
- Notas permanentes y minutas fijables.

### 4. [`Modulo3D`](./Modulo3D) — Granja 3D, Calculadora & Stock
- Gestión de tus impresoras 3D (alta/edición/eliminación y estados `Run`/`Libre`/`Mant.`) + cola de pedidos por cliente con asignación directa a máquinas libres.
- **🧮 Calculadora de Costos & Presupuestos 3D:** Gramos, costo de rollo, horas, luz/desgaste, extras, % de fallos y multiplicadores minorista/mayorista con copia para WhatsApp.
- **🧵 Stock de Filamentos & Repuestos:** Gramos restantes por color + repuestos con alerta de stock bajo y botón **`+ Comprar`** conectado directo a `ModuloSalud`.

### 5. [`ModuloSalud`](./ModuloSalud) — Comidas, Compras & Médico
- **Almanaque de Comidas (Lun–Dom):** Desayuno, almuerzo, merienda y cena con vista de heladera semanal en PC e inserción rápida de tus comidas favoritas.
- **Lista de Compras Inteligente:** Categorizada (Carnicería/Verdu, Súper, Casa, Farmacia e Insumos 3D) con total estimado en ARS y botón **"Mandar a Finanzas"** en 1 clic.
- **Vacuna / Medicación & Turnos Médicos:** Control de dosis restantes con alerta automática + agenda de turnos médicos.

### 6. [`ModuloFacu`](./ModuloFacu) — Materias, Parciales, Horarios & Carrera
- **Materias & Clases:** Control de estado (`Cursando` / `Regular` / `Para Final` / `Aprobada` con confeti), avance de clases vistas, notas de parciales/TPs/finales, links de Drive/YouTube/Campus, correlativas y botón para mandar una tarea de repaso directo a `ModuloCalendario`.
- **Horarios & Próximos Exámenes:** Grilla semanal de cursado/consultas (Lun–Sáb) + conteo regresivo ordenado de parciales y finales.
- **Carrera & Promedio:** Promedio general automático y barra de avance de carrera configurable.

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
2. En **[Vercel](https://vercel.com)**, apuntá tu proyecto al repositorio **`ModulosJarvis`** con **Root Directory** en la raíz (`.` / vacío).
3. Vercel detecta Vite automáticamente (`npm run build` → `dist`).
4. Abrí tu URL HTTPS desde el celular e instalá **Jarvis OS** como una única PWA con los 4 módulos y herramientas integradas.

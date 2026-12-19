# 🗺️ Roadmap de Jarvis OS — Hecho y Pendientes

Documento vivo con el historial completo de todo lo construido hasta hoy en **Jarvis OS** y la hoja de ruta priorizada para las próximas etapas.

---

## ✅ COMPLETADO (Fases 1 a 5)

### Fase 1 — `ModuloCalendario` (Rutina Diaria & Hábitos v1.1)
- [x] Estética gamificada **Jarvis + Duolingo** con sonidos Web Audio API y confeti.
- [x] División del día en **Obligatorias**, **Opcionales / Pendientes puntuales** y **Recompensas con candado** (se destraban al completar 100% de obligatorias).
- [x] Programación por **días de la semana** (ej. Gym Lun/Mié/Vie) y contadores de horas (`Estudio 0/3 hs`).
- [x] Barra compacta **`Rutinario`** de micro-hábitos en 1 toque (`Creatina`, `Dientes`, `10p Lectura`, `Duolingo`, `Hacer cama`, `Server Coop`).
- [x] Subtareas internas, etiquetas por área (`#Send`, `#3D`, `#Facu`, `#Proyectos`, `#Salud`, `#Personal`) y filtros.
- [x] **Rollover** de pendientes de días anteriores con **marca visual de origen y contador** (`↩️ Del 14 dic` / `↩️ Arrastrada 2d`).
- [x] Brain Dump diario por fecha con parser de líneas `.` / `x.` / `-`, tira semanal, calendario histórico y buscador global.
- [x] Interfaz dual: **Widget PWA para celular** + **Command Center para PC**.

### Fase 2 — `ModuloFinanzas` (ARS / USD, Deudas & Créditos)
- [x] Multimoneda **ARS + USD** con cotización editable y conversión automática en vivo.
- [x] Movimientos diarios por categoría + gráfico donut SVG de distribución.
- [x] Presupuestos mensuales con alertas visuales y sonoras (80% / 100%).
- [x] Metas de ahorro gamificadas con depósitos y celebración.
- [x] Gastos fijos recurrentes (pago en 1 clic) + seguimiento de cuotas de tarjeta.
- [x] **Deudas ("Me deben / Debo")**, **Divisor rápido tipo Tricount** (ej. pizzas entre amigos) y **Créditos activos** (Ualá / Mercado Pago) con botón **"Abonar"** conectado a gastos.

### Fase 3 — `ModuloCerebro` (Tablero, Notas & Granja 3D)
- [x] Matriz de Acción en 4 columnas: **Urgente / Planificar / Delegar / Recordatorio** filtrable por área y búsqueda.
- [x] Bandeja de Brain Dump con clasificador automático y Notas fijables.
- [x] Monitor de **4 impresoras 3D** (`Hi`, `Messi`, `WD`, `AK2N`) + cola de pedidos por cliente con asignación directa a impresoras libres.
- [x] **🧮 Calculadora de Costos & Presupuestos 3D** (gramos PLA, rollo, horas, luz/desgaste, extras, % fallos, precio minorista/mayorista + copiar para WhatsApp).
- [x] **🧵 Stock de Filamentos & Repuestos** con alerta de stock bajo y botón **`+ Comprar`** conectado directo a la Lista de Compras de `ModuloSalud`.

### Fase 4 — Hub Unificado, Grafo de Dump/Backlinks & Nuevos Módulos
- [x] **Jarvis OS Hub (`src/`):** 1 sola PWA instalable desde la raíz (deploy unificado en Vercel) cargando los 5 módulos con `React.lazy`.
- [x] **Lobby en vivo:** Manifiesto matutino editable, selector de **Estado de Ánimo diario**, Captura Rápida al Dump y tarjetas en vivo de los 5 módulos.
- [x] **⚡ Dump por Bloques + 📝 Modo Bloc Libre:** registros atómicos con `Enter`/`Tab`, autocompletado `#`/`@`, detección automática de temas, conversión en 1 clic a Tarea/Gasto/Tarjeta/Nota sin perder el Dump, y modo editor libre tipo Bloc de notas con `Ctrl+S`.
- [x] **🔗 Drawer Global de Backlinks (`Conexiones`):** vista bidireccional de menciones, tareas, tarjetas, gastos (con impacto neto ARS/USD), pedidos 3D y notas.
- [x] **`ModuloSalud`:** Almanaque semanal de comidas (Lun–Dom + favoritos), Lista de Compras inteligente conectada a Finanzas en 1 clic, control de medicación/vacuna con alerta de dosis bajas y turnos médicos.
- [x] **`ModuloFacu`:** Materias con estado (`Cursando`/`Regular`/`Final`/`Aprobada`), clases vistas, notas de parciales/TPs/finales, links de apuntes, correlativas, grilla semanal de horarios, cuenta regresiva de exámenes, botón **"+ A Rutina hoy"** y cálculo de promedio/avance de carrera.
- [x] **⏱️ Timer de Foco + Ruido de Lavadora (Offline):** Cronómetro/Pomodoro por categoría que acredita horas de Estudio automáticamente en `ModuloCalendario`, **persistencia diaria en vivo** (`jarvis_focus_live_v1`) con cierre automático al cambiar de día, pestaña **`📊 Por Día`** con historial diario por categoría + sintetizador Web Audio API (**🌀 Lavadora** y **🌧️ Lluvia**) sin internet.
- [x] **Backup Total JSON:** Exporta/importa todas las 9 llaves de `localStorage` en un único archivo.

### Fase 5 — Vínculo Bidireccional `Rutina ↔ Cerebro`, `Modulo3D` Separado & Producción Limpia
- [x] Botón **`🧠 Elevar a Cerebro`** en cada tarea de Rutina (la saca del día para no contaminar la racha y deja la marca `Elevadas a Cerebro este día` en el historial).
- [x] Botón **`📅 Hoy`** (`Opcional` / `Obligatoria`) en cada tarjeta de Cerebro con badge `En Hoy`.
- [x] **Sincronización viva bidireccional:** tildar la tarea o sus subtareas en Rutina cierra/actualiza la tarjeta en Cerebro y viceversa.
- [x] **Separación de `Modulo3D/`** (impresoras con alta/baja, pedidos, calculadora de costos y stock de filamentos) dejando `ModuloCerebro` enfocado en Tablero + Notas.
- [x] **Unificación del Dump:** eliminados los Dumps duplicados en `ModuloCalendario` y `ModuloCerebro` para centralizar todo en el **`⚡ Dump`** global.
- [x] **Arranque 100% limpio sin datos mockeados/hardcodeados** + botón **`🧹 Empezar de cero`** en el Lobby.
- [x] **Fix de Timer de Foco en segundo plano para PWA móvil** usando reloj real `Date.now()` + `visibilitychange`.

---

## 🔜 PENDIENTES (Hoja de Ruta Próximas Fases)

### Fase 6 — Nuevo Módulo `ModuloLaburo` + Pulido Front-End *(se puede hacer 100% en React antes del back)*
- [ ] **Nuevo Módulo `ModuloLaburo` (Proyectos & Clientes de Desarrollo):**
  - Vista agrupada por **Cliente** (ej. `Sendbox`, `Coopta`, `Heladería`, `OLUA / Propios`) con contactos/equipo (`Thiago`, `Ana`, etc.).
  - **Proyectos por cliente** con estado (`Análisis` / `En desarrollo` / `Testing / QA` / `Bloqueado` / `Producción`), ambiente/stack (GeneXus, SQL Server, React, VPS), links rápidos (repo, diccionario de datos, entorno test/prod) y barra de avance.
  - **Tickets / Entregables por proyecto** con persona bloqueante (*"Esperando a Ana"*), fecha objetivo, registro de horas trabajadas y botón **📅 "+ A Rutina hoy"** / **🧠 "+ A Cerebro"** (y conexión directa con el Timer de Foco en categoría `Laburo` y presupuesto/cobro en `Finanzas`).
- [ ] **Modo Privacidad (`👁️` en la barra superior):** difuminar/ocultar todos los montos en ARS/USD (Lobby, Finanzas, Deudas, Créditos) con 1 clic para abrir Jarvis en público.
- [ ] **Command Palette global (`Ctrl+K`):** buscador universal para saltar a cualquier materia, tarea, gasto, cliente 3D o bloque y disparar acciones rápidas (`> gasto`, `> lavadora`, `> +1 clase`).
- [ ] **Extender Backlinks (`ContextBacklinksDrawer`) a `ModuloSalud` y `ModuloFacu`:** que al tocar `#AM1`, `#ACO` o `#Salud` muestre también clases vistas, notas, exámenes, turnos y compras vinculadas.
- [ ] **Review Semanal / Analytics ("Cierre de Domingo"):** resumen automático semanal cruzando racha, horas de foco por categoría vs. ánimo diario, gastos vs. presupuesto y piezas 3D entregadas.

### Fase 7 — Backend Real en GeneXus + SQL Server (VPS Hostinger `OLUA.com.ar`)
- [ ] Ejecutar [01_SQL_Server_Schema.sql](./01_SQL_Server_Schema.sql) en SQL Server de la VPS.
- [ ] Configurar HTTPS/SSL (`https://api.olua.com.ar`) y CORS para Vercel + localhost.
- [ ] Crear el `API Object` en GeneXus según [02_API_GeneXus_y_Telegram.md](./02_API_GeneXus_y_Telegram.md) (arrancando por `auth/login`, `health`, `sync/pull` y `sync/push`).
- [ ] Crear pantalla simple de login (PIN/usuario) y capa `src/utils/apiSync.ts` en React manteniendo `localStorage` como caché offline-first → **sincronización automática PC ↔ Celu**.

### Fase 8 — Bot de Telegram + IA
- [ ] Crear Bot en `@BotFather`, guardar `BOT_TOKEN` y `CHAT_ID` en la VPS.
- [ ] Programar **Parte Diario 08:00 AM** vía `sendMessage` (comidas, turnos, vacuna, finales, fijos, urgentes).
- [ ] Publicar Webhook entrante `POST /jarvis/telegram/webhook` para texto y comandos (`/gasto`, `/comprar`, `/tarea`, `/cerebro`, texto libre → Dump).
- [ ] **Fase 8B (Audios con IA):** procesar `message.voice` (`.ogg`) con **Gemini API** para transcribir y clasificar automáticamente en SQL Server.

### Fase 9 — Ideas Futuras / Nice-to-have
- [ ] Notificaciones Push nativas en PWA (Web Push API).
- [ ] Catálogo / historial de piezas 3D vendidas con fotos y margen real por cliente.
- [ ] Exportación a PDF/CSV de resumen mensual de Finanzas o calendario de comidas para imprimir en la heladera.

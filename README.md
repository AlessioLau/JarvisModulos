# 🤖 Suite de Módulos Jarvis

Repositorio central con los diferentes módulos independientes de productividad y organización integral del ecosistema **Jarvis**.

---

## 📂 Módulos Actuales

### 1. [`ModuloCalendario`](./ModuloCalendario)
- **Propósito:** Rutina diaria, seguimiento de hábitos y sistema de recompensas gamificado inspirado en los widgets de Duolingo.
- **Características:**
  - 📌 División del día en Tareas Obligatorias, Opcionales y Recompensas desbloqueables.
  - 🏋️‍♂️ Programación de tareas según días de la semana (ej: Gym 3 días a la semana).
  - 🔒 Bóveda de Recompensas con candado y desbloqueo mediante celebración (confeti y fanfarria sonora).
  - 📅 Calendario mensual integrado con cálculo de rachas (streaks 🔥).
  - 📱 Soporte PWA para instalarlo como App nativa en el celular.
  - 💻 Command Center de 3 columnas optimizado para PC.
- **Tecnologías:** React, TypeScript, Vite, Tailwind CSS, Web Audio API, Service Worker.

### 2. [`ModuloFinanzas`](./ModuloFinanzas)
- **Propósito:** Control integral de finanzas personales en ARS y USD con estética gamificada Jarvis + Duolingo.
- **Características:**
  - 💵 Multimoneda **ARS + USD** con cotización editable y conversión automática.
  - 📊 Ingresos y gastos diarios por categoría + gráfico donut de distribución.
  - ⚠️ Presupuestos mensuales con alertas visuales y sonoras (80% aviso / 100% excedido).
  - 🎯 Metas de ahorro con barra de progreso, aportes rápidos y celebración al completar.
  - 🔄 Gastos fijos / suscripciones recurrentes con pago mensual en 1 clic.
  - 💳 Seguimiento de compras en cuotas y resumen de tarjetas de crédito.
  - 📱 PWA móvil estilo widget + 💻 Command Center PC de 3 columnas + Backup JSON.

### 3. [`ModuloCerebro`](./ModuloCerebro)
- **Propósito:** Bandeja de Brain Dump, Matriz de Acción en 4 columnas, Notas/Links y monitor de Granja de Impresoras 3D.
- **Características:**
  - 📋 Columnas **Urgente / Planificar / Delegar / Recordatorio** filtrables por `#Send`, `#3D`, `#Facu`, `#Proyectos`, `#Salud`, `#Personal`.
  - 🧠 Brain Dump libre con clasificador automático de líneas `.` / `-` / `x.` y subtareas indentadas.
  - 🖨️ Monitor de tus 4 impresoras 3D (`Hi`, `Messi`, `WD`, `AK2N`) + cola de pedidos por cliente con asignación rápida a impresoras libres.
  - 📌 Notas permanentes fijables + 📱 PWA móvil + 💻 Command Center PC + Backup JSON.

---

## 🚀 Cómo Deployar los Módulos en Vercel

Cada módulo se despliega como un proyecto independiente en **[Vercel](https://vercel.com)** desde este mismo repositorio `ModulosJarvis`:

1. En el panel de Vercel, haz clic en **"Add New Project"** y selecciona tu repositorio `ModulosJarvis`.
2. En **Root Directory**, haz clic en **"Edit"** y selecciona la carpeta del módulo que quieras publicar (**`ModuloCalendario`**, **`ModuloFinanzas`** o **`ModuloCerebro`**).
3. Deja la configuración de compilación por defecto (Vercel detectará Vite automáticamente: `npm run build` y directorio `dist`).
4. Haz clic en **"Deploy"**.
5. ¡Listo! Cada módulo tendrá su propia URL HTTPS segura e instalable como PWA independiente en tu celular.


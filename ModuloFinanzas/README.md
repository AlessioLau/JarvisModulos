# 💰 Jarvis - Módulo de Finanzas (`ModuloFinanzas`)

Segundo módulo de la suite **Jarvis**, diseñado con estética **Jarvis + Duolingo gamificada**, soporte **PWA instalable en el celular** e interfaz dedicada **Command Center para PC**.

---

## ✨ Funcionalidades

- **💵 Multimoneda ARS + USD con Cotización Editable:** Registrá ingresos, gastos, presupuestos, metas, suscripciones y cuotas tanto en Pesos Argentinos (`ARS`) como en Dólares (`USD`). Cambiá la moneda de visualización global con un clic y editá la cotización de referencia (`1 USD = $X ARS`) cuando quieras.
- **📊 Ingresos y Gastos Diarios por Categoría:** Filtros rápidos (*Todos / Gastos / Ingresos*), navegación mes a mes y gráfico circular interactivo de distribución de gastos por categoría.
- **⚠️ Presupuestos Mensuales con Alertas:** Definí topes por categoría y recibí alertas visuales (*Cerca del límite* al 80% y *Excedido* al 100%) más aviso sonoro al superar un presupuesto.
- **🎯 Metas de Ahorro con Progreso Gamificado:** Seguí objetivos (Fondo de emergencia, PC, Viaje) en ARS o USD con botón directo **Aportar** (que también registra el movimiento de ahorro y dispara confeti + fanfarria al llegar al 100%).
- **🔄 Gastos Fijos y Suscripciones Recurrentes:** Control de alquiler, gym, internet o streaming por día de vencimiento y pago mensual en 1 clic que genera el gasto automáticamente.
- **💳 Seguimiento de Cuotas y Tarjetas de Crédito:** Resumen de cuotas mensuales, saldo pendiente total y botón **Pagar cuota** que avanza el plan, registra el gasto y celebra al liquidar la última cuota.
- **🤖 Asistente Jarvis Finance AI:** Calcula un puntaje de salud financiera (`Score 0-100`) según tu tasa de ahorro y presupuestos.
- **💾 Local-first + Backup JSON:** Todo se guarda en `localStorage` con opciones de **Exportar JSON** e **Importar JSON** para sincronizar manualmente entre PC y celular.

---

## 🚀 Cómo Ejecutarlo Localmente

```bash
cd ModuloFinanzas
npm install
npm run dev
```

Abre **[http://localhost:5174](http://localhost:5174)** en tu navegador (corre en el puerto `5174` para que puedas tener abierto `ModuloCalendario` en el `5173` al mismo tiempo).

---

## 🌐 Deploy en Vercel

En Vercel podés crear un segundo proyecto apuntando al mismo repositorio `ModulosJarvis`, configurando **Root Directory** en **`ModuloFinanzas`**. Con el enlace HTTPS que genera Vercel podrás instalar **Jarvis Finanzas** como PWA independiente en tu celular.

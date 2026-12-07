# 🧠 Jarvis - Módulo Cerebro (`ModuloCerebro`)

Tercer módulo del ecosistema **Jarvis**, pensado para descargar el estrés mental, organizar tus pendientes en una matriz clara y monitorear tu granja de impresión 3D.

---

## ✨ Funcionalidades

- **📋 Tablero de Acción en 4 Columnas:** **Urgente**, **Planificar**, **Delegar / Esperando** y **Recordatorio**, con etiquetas por área (`#Send`, `#3D`, `#Facu`, `#Proyectos`, `#Salud`, `#Personal`), subtareas tildables, persona/cliente asignada y movimiento entre columnas en 1 clic.
- **🧠 Bandeja de Brain Dump:** Vaciá tu cabeza sin formato y presioná **`Clasificar al Tablero`** para convertir automáticamente tus líneas (`.`, `-`, `x.` y subtareas indentadas) en tarjetas ordenadas por área y columna, o guardarlo como Nota permanente.
- **🖨️ Granja de Impresoras 3D + Cola de Pedidos:** Monitor de tus 4 máquinas (`Hi`, `Messi`, `WD`, `AK2N`) con estado en vivo (*Imprimiendo*, *Libre*, *Mantenimiento*), filamento, tiempo estimado y cola de pedidos por cliente con botón directo para asignar a una impresora libre.
- **📌 Notas, Minutas y Links:** Referencias fijables y filtrables por área y texto.
- **📱 PWA Móvil + 💻 Command Center PC + Backup JSON:** Instalable en el celu y sincronizable mediante Exportar/Importar JSON.

---

## 🚀 Cómo Ejecutarlo Localmente

```bash
cd ModuloCerebro
npm install
npm run dev
```

Abre **[http://localhost:5175](http://localhost:5175)** en tu navegador (Calendario = `5173`, Finanzas = `5174`, Cerebro = `5175`).

# 🔌 API Backend en GeneXus + Integración Bot de Telegram

Guía técnica lista para implementar tu backend en **GeneXus** conectado a **SQL Server** en tu VPS de Hostinger (`OLUA.com.ar`), con sincronización PC ↔ Celu y Bot de Telegram.

---

## 1. Arquitectura de Despliegue (VPS + Vercel + Telegram)

```mermaid
flowchart LR
    Front["📱💻 Jarvis OS Front (Vercel PWA)\nReact + localStorage (caché offline)"]
    GX["⚙️ API Object GeneXus\nhttps://api.olua.com.ar/jarvis"]
    SQL[("🗄️ SQL Server (VPS Hostinger)")]
    TG["🤖 Telegram Bot API"]
    AI["✨ Gemini API (Fase 2: Audios)"]

    Front <-->|"REST JSON + Bearer Token"| GX
    GX <--> SQL
    TG -->|"POST /telegram/webhook (HTTPS)"| GX
    GX -->|"POST sendMessage (Resumen 8 AM / Respuestas)"| TG
    GX -.->|"Audio .ogg -> JSON estructurado"| AI
```

---

## 2. Seguridad Simple (App Personal, sin vueltas)

No hace falta un OAuth complejo. Con **JWT simple** o un **API Token + PIN** estás blindado:

1. En `JarvisUser`, guardás tu `PinHash` (ej. SHA-256 de tu PIN de 6 dígitos o contraseña).
2. **`POST /jarvis/auth/login`**: recibe `{ "username": "lau", "pin": "123456" }` → devuelve `{ "token": "<JWT_30_DIAS>", "userId": "usr-lau" }`.
3. En el Front, guardás el token en `localStorage` y lo mandás en cada request:
   `Authorization: Bearer <token>`.
4. En GeneXus, creás un Procedure helper `PrcValidateAuth(&HttpRequest, &UserId, &IsValid)` que llamás al principio de cada servicio del `API Object`.
5. **CORS:** habilitá tu dominio de Vercel (`https://tu-jarvis.vercel.app`) y `http://localhost:5170` en los headers de respuesta (`Access-Control-Allow-Origin`, `Authorization`, `Content-Type`).

---

## 3. Contrato de Endpoints en el `API Object` de GeneXus

Para arrancar rápido sin crear 60 endpoints el día 1, conviene **un diseño híbrido inteligente**:
- **Nivel 1 (Sync rápido por snapshot — 2 endpoints, anda TODO en 1 tarde):**
  - `GET /jarvis/sync/pull` → devuelve el estado completo del usuario (exactamente el mismo JSON que hoy usa `exportMasterJarvisBackup` en [unifiedStorage.ts](file:///c:/Lua/Programacion/ModulosJarvis/src/utils/unifiedStorage.ts)).
  - `POST /jarvis/sync/push` → recibe los cambios (o un módulo puntual con `updatedAt`) y los persiste en SQL Server.
- **Nivel 2 (Endpoints granulares — ideales para Telegram y edits en tiempo real):**

| Método | Ruta | Qué hace en SQL Server |
| :--- | :--- | :--- |
| `POST` | `/jarvis/auth/login` | Valida usuario/PIN y entrega JWT |
| `GET` | `/jarvis/health` | Ping de salud (`/health` → `200 OK` + hora servidor) |
| `GET` | `/jarvis/bootstrap` | Trae el resumen inicial para el Lobby + últimos 30 días |
| `GET` / `PUT` | `/jarvis/calendario/day/{date}` | Obtiene o guarda un `DailyRecord` + `DailyTask` + `DailyMicroHabit` |
| `GET` / `POST` | `/jarvis/dump/blocks` | Lista bloques recientes o inserta un `DumpBlock` (y corre auto-links) |
| `GET` / `POST` / `DELETE` | `/jarvis/finanzas/transactions` | Alta, consulta mensual y baja de movimientos ARS/USD |
| `POST` | `/jarvis/finanzas/credits/{id}/pay` | Registra abono en `FinanceCredit` + inserta `FinanceTransaction` |
| `GET` / `POST` / `PUT` | `/jarvis/cerebro/cards` | CRUD de tarjetas (`Urgente`, `Planificar`, `Delegar`, `Recordatorio`) |
| `POST` | `/jarvis/cerebro/cards/{id}/send-today` | Inserta `DailyTask` hoy + actualiza `LinkedTaskId` en `BrainCard` |
| `PUT` | `/jarvis/cerebro/printers/{id}` | Actualiza estado (`printing` / `idle` / `maintenance`) y trabajo actual |
| `GET` / `POST` | `/jarvis/salud/shopping` | Lista o agrega ítems en `ShoppingItem` |
| `POST` | `/jarvis/salud/medications/{id}/apply` | Resta 1 dosis en `MedicationTracker` y agrega fecha al historial |
| `GET` / `PUT` | `/jarvis/facu/subjects/{id}` | Actualiza clases vistas, notas, estado o fecha de examen |
| `POST` | `/jarvis/focus/sessions` | Guarda `FocusSession` y acredita horas en `DailyTask` de Estudio |
| `POST` | `/jarvis/telegram/webhook` | Recibe updates de Telegram (sin Bearer JWT; usa `Secret-Token`) |

---

## 4. Cómo Implementar el Bot de Telegram en GeneXus

### Paso 1: Crear el Bot y configurar el Webhook
1. En Telegram, escribile a **`@BotFather`** → `/newbot` → guardá `BOT_TOKEN`.
2. Obtené tu `CHAT_ID` personal escribiéndole "hola" a tu bot y abriendo en el navegador:
   `https://api.telegram.org/bot<BOT_TOKEN>/getUpdates`
3. Una vez que tu API GeneXus esté publicada en **HTTPS** (`https://api.olua.com.ar/jarvis/telegram/webhook`), registrás el webhook ejecutando esta URL una única vez (o con `curl`):

```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://api.olua.com.ar/jarvis/telegram/webhook",
    "secret_token": "TU_CLAVE_SECRETA_LARGA_AQUI",
    "allowed_updates": ["message"]
  }'
```

### Paso 2: Procedure Saliente `PrcTelegramSend(&ChatId, &Text)` en GeneXus
```text
&HttpClient.Secure = 1
&HttpClient.Host = 'api.telegram.org'
&HttpClient.BaseUrl = '/bot' + &BotToken.Trim() + '/'
&HttpClient.AddHeader('Content-Type', 'application/json')

&Body = '{"chat_id":"' + &ChatId.Trim() + '","text":"' + &TextEscaped + '","parse_mode":"Markdown"}'
&HttpClient.AddString(&Body)
&HttpClient.Execute('POST', 'sendMessage')
```

### Paso 3: Parte Diario Automático (Cron a las 08:00 AM en tu VPS)
Creás un Procedure ejecutable por línea de comandos (o un endpoint protegido con `X-Cron-Secret`) que consulta SQL Server y arma 1 solo mensaje de Telegram:
- **Comidas de hoy** (`HealthMealPlan` del día de la semana)
- **Turnos médicos** en los próximos 3 días (`MedicalAppointment`)
- **Alerta de medicación** si `DosesRemaining <= AlertThreshold`
- **Exámenes de la Facu** en los próximos 14 días (`FacuSubject`)
- **Gastos fijos** que vencen hoy o mañana (`FinanceSubscription`)
- **Tarjetas Urgentes** abiertas en `BrainCard`

### Paso 4: Lógica del Webhook Entrante (`POST /jarvis/telegram/webhook`)
1. **Verificar header:** `X-Telegram-Bot-Api-Secret-Token == TU_CLAVE_SECRETA_LARGA_AQUI`. Si no coincide → devolver `401`.
2. **Idempotencia:** buscar `update_id` en `TelegramWebhookLog`. Si ya existe → devolver `200 OK` inmediatamente sin duplicar nada.
3. **Verificar dueño:** `message.chat.id == TU_CHAT_ID`. Si es de otra persona → loguear como `'ignored'` y devolver `200 OK`.
4. **Enrutar según el contenido (`message.text`):**
   - Empieza con `/gasto ` (ej. `/gasto 15k carne pollo`) → parsea monto (`15k` → `15000`), inserta en `FinanceTransaction`, responde `✓ Gasto $15.000 registrado`.
   - Empieza con `/comprar ` (ej. `/comprar 2 maples huevos`) → inserta en `ShoppingItem`, responde `🛒 Agregado a Lista de Compras`.
   - Empieza con `/tarea ` (ej. `/tarea llamar al Allende`) → inserta en `DailyTask` de hoy, responde `📅 Sumada a tu Rutina de hoy`.
   - Empieza con `/cerebro ` → inserta en `BrainCard` (`planificar`), responde `🧠 Guardada en Cerebro`.
   - **Cualquier otro texto libre** → inserta en `DumpBlock` con `Source = 'telegram_text'`, responde `⚡ Guardado en tu Dump`.
5. **Fase 2 — Audios (`message.voice`):**
   - Llamar a `GET https://api.telegram.org/bot<TOKEN>/getFile?file_id=<file_id>` → te da `file_path`.
   - Descargar los bytes del audio desde `https://api.telegram.org/file/bot<TOKEN>/<file_path>`.
   - Enviar el audio en Base64 (`audio/ogg`) a **Gemini API** pidiendo respuesta JSON estricta:
     ```json
     {
       "intent": "expense | task | shopping | brain_card | dump",
       "title": "Comprar boquilla Creality Hi",
       "amount": 20000,
       "currency": "ARS",
       "category": "compras",
       "topicSlug": "hi"
     }
     ```
   - Guardar directo en la tabla correspondiente de SQL Server y confirmar por Telegram.

---

## 5. Cómo Conectar el Front de Jarvis sin Reescribir Todo

Hoy todas las lecturas/escrituras pasan por los archivos `storage.ts` de cada módulo. Cuando tu API GeneXus esté lista:
1. Creás un único archivo `src/utils/apiSync.ts` con `pullFromServer()` y `pushToServer()`.
2. Al abrir Jarvis (y cada vez que vuelve el foco a la pestaña), hace `pullFromServer()` y actualiza `localStorage` + `reloadNonce` → **PC y Celu sincronizados automáticamente**.
3. Al guardar un cambio en cualquier módulo, escribe primero en `localStorage` (respuesta instantánea 0 ms incluso sin internet) y dispara un `pushToServer()` en segundo plano (patrón **Offline-First**).

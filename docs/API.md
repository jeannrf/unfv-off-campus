# API

Todos los endpoints responden JSON con `Cache-Control: no-store`. Los errores tienen la forma `{ "error": "mensaje en español", ... }`.

## Públicos

Requieren cabecera `Origin` del mismo sitio (protección CSRF): no son una API para terceros.

### `POST /api/reports`
Cuerpo JSON (≤ 64 KB), validado con `reportSchema` (`src/lib/validation.ts`):

```json
{
  "submissionType": "anonymous | confidential",
  "category": "harassment | abuse_of_authority | discrimination | psychological_abuse | academic_irregularity | inappropriate_conduct | other",
  "categoryDetail": "string (3 a 120), obligatorio solo si category es other; se ignora en otro caso",
  "description": "30–10000 caracteres",
  "location": "opcional",
  "incidentDate": "YYYY-MM-DD opcional, no futura",
  "contact": { "type": "email | phone | other", "value": "…" },
  "acceptPrivacy": true,
  "truthful": true
}
```
`201 { reference, trackingCode }`: el código se devuelve **solo esta vez**. Errores: `403` origen, `413` tamaño, `422` validación (`fields`), `429` límite (5/hora), `503` sin configurar o servicio caído.

### `POST /api/evidence`
`multipart/form-data` con `code` (código privado) y `file` (una imagen JPG, PNG o WEBP, o un audio MP3 mono de 16 kHz y 32 kbps como el que genera el formulario, ≤ 4 MB). Comprueba el tipo por los bytes reales, vuelve a codificar la imagen como JPEG nuevo sin metadatos (`cleanEvidence`), descarta el original (el audio se acepta solo si cada trama tiene ese formato exacto) y guarda la copia con nombre aleatorio. `201 { ok, name }`. Errores: `404` código inválido, `413`, `422` (formato, límite de archivos, ventana cerrada, imagen ilegible), `429` (30/hora).

### `POST /api/tracking`
`{ "code": "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" }` → `200 { report: { reference, status, created_at, updated_at, messages[] } }`. Nunca devuelve testimonio, evidencias, contactos ni identidad de administradores. `404` genérico para código inexistente, vencido o revocado; `429` (10 cada 10 min, se cuenta antes de validar el formato).

## Administrativos

### `GET /api/admin/evidence/:id`
Requiere sesión de administrador iniciada con Google. La BD autoriza (`admin_authorize_evidence`: rol, archivo disponible) y audita; luego se redirige (`303`) a una URL firmada de 60 s para descargarlo. Con `?view=1` devuelve el propio archivo (`inline`, `no-store`) para verlo dentro del panel; se audita igual. `401`/`403`/`404` en caso contrario.

Las demás operaciones del panel son **Server Actions** (`src/app/admin/actions.ts`): cambio de estado (con observación interna y mensaje opcionales), ver contacto, revocar código, autorizar y modificar administradores, configuración. Cada una vuelve a verificar la sesión en el servidor y llama a una función `admin_*` que verifica el rol en la BD.

### `GET /admin/auth/callback?code=…`
Retorno del inicio de sesión con Google. Intercambia el código PKCE por la sesión en el servidor; si la cuenta no es un administrador activo, cierra la sesión y redirige a `/admin/login?error=not_authorized|inactive`.

## Tareas programadas

`GET /api/cron/retention` (borra reportes revisados vencidos y sus archivos; `500` si algún archivo no se pudo borrar). Requiere `Authorization: Bearer $CRON_SECRET`. `vercel.json` la programa a diario.

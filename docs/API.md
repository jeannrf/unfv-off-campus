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
  "faculty": "opcional",
  "involvedParties": "opcional",
  "contact": { "type": "email | phone | other", "value": "…" },
  "acceptPrivacy": true,
  "truthful": true
}
```
`201 { reference, trackingCode }`: el código se devuelve **solo esta vez**. Errores: `403` origen, `413` tamaño, `422` validación (`fields`), `429` límite (5/hora), `503` sin configurar o servicio caído.

### `POST /api/evidence`
Desactivado por defecto: responde `503` (`code: uploads_disabled`) salvo que `EVIDENCE_UPLOADS_ENABLED=true` y `CLAMAV_HOST` estén configurados.

`multipart/form-data` con `code` (código privado) y `file` (un archivo). Valida bytes reales, extensión, tamaño (≤ 4 MB) y PDF sin JavaScript ni acciones automáticas; guarda con nombre aleatorio; analiza con ClamAV si está configurado. `201 { ok, name }`. Errores: `404` código inválido, `413`, `422` (formato, límite de archivos, ventana cerrada, archivo infectado), `429` (30/hora).

### `POST /api/tracking`
`{ "code": "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" }` → `200 { report: { reference, status, created_at, updated_at, messages[] } }`. Nunca devuelve testimonio, evidencias, contactos ni identidad de administradores. `404` genérico para código inexistente, vencido o revocado; `429` (10 cada 10 min, se cuenta antes de validar el formato).

## Administrativos

### `GET /api/admin/evidence/:id`
Requiere sesión de administrador iniciada con Google. La BD autoriza (`admin_authorize_evidence`: rol, archivo analizado y limpio) y audita; luego se redirige (`303`) a una URL firmada de 60 s. `401`/`403`/`404` en caso contrario.

Las demás operaciones del panel son **Server Actions** (`src/app/admin/actions.ts`): cambio de estado, notas, ver contacto, revocar código, autorizar y modificar administradores, configuración. Cada una vuelve a verificar la sesión en el servidor y llama a una función `admin_*` que verifica el rol en la BD.

### `GET /admin/auth/callback?code=…`
Retorno del inicio de sesión con Google. Intercambia el código PKCE por la sesión en el servidor; si la cuenta no es un administrador activo, cierra la sesión y redirige a `/admin/login?error=not_authorized|inactive`.

## Tareas programadas

`GET /api/cron/scan` (analiza evidencias en cuarentena) y `GET /api/cron/retention` (borra reportes atendidos o cerrados vencidos y sus archivos; `500` si algún archivo no se pudo borrar). Requieren `Authorization: Bearer $CRON_SECRET`. `vercel.json` las programa: análisis cada hora y retención a diario.

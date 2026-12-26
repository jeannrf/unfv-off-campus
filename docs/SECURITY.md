# Seguridad

## Qué protegemos

Testimonios, datos de contacto, evidencias, la identidad de quien reporta y la integridad del historial de gestión.

## Modelo de amenazas (resumen)

| Amenaza | Mitigación |
|---|---|
| Lectura pública de reportes | La clave anónima no tiene permisos sobre tablas ni funciones; RLS activo en todas las tablas; no existe ningún listado público. |
| Extracción de la clave anónima desde el navegador | Inútil por diseño: `anon` no tiene grants. Probado en `tests/db/rls.test.ts`. |
| Administrador curioso que lee sin dejar rastro | Lo que escribió quien reporta y su contacto no tienen `SELECT` directo: solo se leen con funciones que auditan. Auditoría solo-anexar. Límites en «Qué se audita». |
| Escalamiento de privilegios | Roles en BD; ninguna escritura directa; nadie modifica su propio perfil; los valores del cliente no se confían. |
| Cuenta de administrador robada | Solo se entra con Google (sesión `oauth`); contraseñas y enlaces mágicos no dan acceso. Lista de correos autorizados por el superadministrador y registro público desactivado. El segundo factor depende de la cuenta de Google de cada administrador (recomendado activarlo). Desactivación inmediata. |
| IDOR | Los ids se validan, pero la autorización la decide la BD por rol, no por «conocer el id». Las evidencias exigen autorización; se descargan con URL firmada de 60 s o se ven en el panel a través del servidor. |
| Adivinar códigos de seguimiento | 8 caracteres aleatorios (40 bits; con 1000 reportes, unos mil millones de intentos por acierto), HMAC con pepper, límite de 10 intentos por 10 min, respuesta 404 genérica, expiración y revocación. |
| Abuso de formularios (spam, DoS ligero) | Límites por bucket en Postgres con HMAC diario de la IP; tamaño máximo de cuerpo; Vercel Firewall recomendado (DEPLOYMENT.md). |
| CSRF | Endpoints públicos exigen `Origin` del mismo host; las Server Actions de Next.js verifican origen. |
| XSS | React escapa todo el texto; no se usa `dangerouslySetInnerHTML`; CSP con nonce y `strict-dynamic`, `object-src 'none'`, `frame-ancestors 'none'`. |
| Inyección SQL | Solo consultas parametrizadas (cliente de Supabase / RPC); filtros validados contra listas permitidas; funciones con `search_path = ''`. |
| Archivos maliciosos | Solo imágenes y audios, detectados por bytes. El servidor crea un JPEG nuevo a partir de los píxeles y descarta el original, con lo que desaparecen código oculto, datos añadidos y metadatos (GPS, dispositivo). Los audios deben ser tramas MP3 de un único formato de principio a fin, sin espacio para metadatos ni datos añadidos; no se decodifican en el servidor. Límite de píxeles, nombres aleatorios y bucket privado. |
| Filtración por logs | Los handlers solo registran códigos de error, nunca cuerpos. Sin analítica de terceros. |
| Secretos en el repositorio o el bundle | Solo `NEXT_PUBLIC_SUPABASE_URL/ANON_KEY` llegan al navegador. `server-only` impide importar módulos de servidor en el cliente. `.env*` ignorado. |
| Rastreo de quien reporta | No se guarda IP; `Referrer-Policy: no-referrer`; sin cookies en el portal público; páginas privadas con `noindex` y `no-store`. |

## Qué se audita

| Queda en `access_audit` | No queda |
|---|---|
| Abrir un reporte (`admin_get_report`): testimonio, detalle de «Otro», lugar, fecha y campos antiguos | Listar y filtrar: referencia, categoría, estado, si dejó contacto y fechas de recepción y actualización |
| Ver el contacto | Datos de los archivos (tipo, tamaño, fecha), sin abrirlos |
| Abrir o descargar una evidencia | `report_history`: cambios de estado, **notas internas y mensajes** |
| Cambios de estado, mensajes, códigos revocados, administradores, ajustes y purgas que borran reportes | Estadísticas del panel, lista de administradores y lectura de la propia auditoría |

Hasta la migración 0015, el detalle de «Otro», la facultad, el lugar y la fecha del hecho se podían leer por la API de datos sin dejar rastro. Ya no.

`report_history` sigue siendo legible por cualquier administrador activo sin auditoría. En el panel aparece al abrir el reporte, que sí se audita, pero por la API de datos se puede leer directamente. No copies en una nota interna el testimonio ni el contacto.

## Cabeceras

CSP con nonce por solicitud, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restrictiva, `Cross-Origin-Opener-Policy: same-origin`, HSTS en producción.

## Pruebas de seguridad

- `tests/db/rls.test.ts`:
  - Accesos: un visitante no lee ninguna tabla (salvo `evidence_purge_queue`, que no se prueba) ni ejecuta ninguna función pública; una cuenta con sesión solo puede llamar a las `admin_*`. Usuario sin rol, sesión sin Google (contraseña, OTP o sin `amr`) y administrador desactivado, con operaciones representativas, no con todas.
  - Roles: lo que cada uno puede y no puede hacer con reportes, contacto, ajustes, recepción y administradores; dos superadministradores que se desactivan a la vez.
  - Datos: ningún texto de quien reporta se lee sin `admin_get_report`; historial y auditoría inmutables; códigos inexistentes o revocados; evidencias en cuarentena; MIME no permitido; límite de archivos; retención y su cola; límite de solicitudes.
- `tests/db/transitions.test.ts`: la UI y la BD coinciden en las transiciones permitidas; las migraciones 0009 y 0010 convierten bien los datos antiguos.
- `src/lib/*.test.ts`: entropía y normalización de códigos, cifrado AES-GCM (manipulación, clave errónea), validación (inyección en enums, fechas futuras, contacto en anónimos), rangos de los ajustes, recepción en pausa (si no se puede leer, falla en vez de darla por abierta), imágenes (metadatos y datos añadidos eliminados, archivos disfrazados, exceso de píxeles) y audios (solo el formato exacto).
- `src/app/api/routes.test.ts`: CSRF en los tres endpoints públicos, ausencia de Origin y fallo honesto sin configuración (`/api/reports`), `no-store` (`/api/tracking`), secreto de cron.

**Sin prueba automática:** envío completo de una evidencia por HTTP, límites de solicitudes en los endpoints, vencimiento del código, cierre de la ventana de subida, apertura y descarga de evidencias desde el panel, Server Actions y cabeceras de `src/proxy.ts`.

## Pendiente / requiere intervención humana

- Configurar el proveedor Google en Supabase y pedir a cada administrador que active la verificación en dos pasos de su cuenta de Google.
- Activar backups / PITR en Supabase según el plan.
- Prueba de penetración externa antes de uso real.

## Reportar una vulnerabilidad

Abre un aviso privado de seguridad en el repositorio de GitHub (Security → Report a vulnerability). No publiques detalles en issues.

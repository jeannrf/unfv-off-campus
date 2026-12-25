# Seguridad

## Qué protegemos

Testimonios, datos de contacto, evidencias, la identidad de quien reporta y la integridad del historial de gestión.

## Modelo de amenazas (resumen)

| Amenaza | Mitigación |
|---|---|
| Lectura pública de reportes | La clave anónima no tiene permisos sobre tablas ni funciones; RLS activo en todas las tablas; no existe ningún listado público. |
| Extracción de la clave anónima desde el navegador | Inútil por diseño: `anon` no tiene grants. Probado en `tests/db/rls.test.ts`. |
| Administrador curioso que lee sin dejar rastro | Testimonio y contacto sin `SELECT` directo; solo vía funciones que auditan. Auditoría solo-anexar. |
| Escalamiento de privilegios | Roles en BD; ninguna escritura directa; nadie modifica su propio perfil; los valores del cliente no se confían. |
| Cuenta de administrador robada | Solo se entra con Google (sesión `oauth`); contraseñas y enlaces mágicos no dan acceso. Lista de correos autorizados por el superadministrador y registro público desactivado. El segundo factor depende de la cuenta de Google de cada administrador (recomendado activarlo). Desactivación inmediata. |
| IDOR | Los ids se validan, pero la autorización la decide la BD por rol, no por «conocer el id». Las evidencias exigen autorización; se descargan con URL firmada de 60 s o se ven en el panel a través del servidor. |
| Adivinar códigos de seguimiento | 125 bits de entropía, HMAC con pepper, límite de 10 intentos por 10 min, respuesta 404 genérica, expiración y revocación. |
| Abuso de formularios (spam, DoS ligero) | Límites por bucket en Postgres con HMAC diario de la IP; tamaño máximo de cuerpo; Vercel Firewall recomendado (DEPLOYMENT.md). |
| CSRF | Endpoints públicos exigen `Origin` del mismo host; las Server Actions de Next.js verifican origen. |
| XSS | React escapa todo el texto; no se usa `dangerouslySetInnerHTML`; CSP con nonce y `strict-dynamic`, `object-src 'none'`, `frame-ancestors 'none'`. |
| Inyección SQL | Solo consultas parametrizadas (cliente de Supabase / RPC); filtros validados contra listas permitidas; funciones con `search_path = ''`. |
| Archivos maliciosos | Solo imágenes y audios, detectados por bytes. El servidor crea un JPEG nuevo a partir de los píxeles y descarta el original, con lo que desaparecen código oculto, datos añadidos y metadatos (GPS, dispositivo). Los audios deben ser tramas MP3 de un único formato de principio a fin, sin espacio para metadatos ni datos añadidos; no se decodifican en el servidor. Límite de píxeles, nombres aleatorios y bucket privado. |
| Filtración por logs | Los handlers solo registran códigos de error, nunca cuerpos. Sin analítica de terceros. |
| Secretos en el repositorio o el bundle | Solo `NEXT_PUBLIC_SUPABASE_URL/ANON_KEY` llegan al navegador. `server-only` impide importar módulos de servidor en el cliente. `.env*` ignorado. |
| Rastreo de quien reporta | No se guarda IP; `Referrer-Policy: no-referrer`; sin cookies en el portal público; páginas privadas con `noindex` y `no-store`. |

## Cabeceras

CSP con nonce por solicitud, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restrictiva, `Cross-Origin-Opener-Policy: same-origin`, HSTS en producción.

## Pruebas de seguridad

- `tests/db/rls.test.ts`: visitante, usuario sin rol, sesión sin Google (contraseña, OTP o sin `amr`), administrador desactivado y cada rol contra cada tabla y función; historial y auditoría inmutables; tokens inválidos o revocados; evidencias en cuarentena; MIME no permitido; límite de archivos; límite de solicitudes.
- `tests/db/transitions.test.ts`: la UI y la BD coinciden en las transiciones permitidas.
- `src/lib/*.test.ts`: entropía y normalización de códigos, cifrado AES-GCM (manipulación, clave errónea), validación (inyección en enums, fechas futuras, contacto en anónimos), imágenes (metadatos y datos añadidos eliminados, archivos disfrazados, exceso de píxeles).
- `src/app/api/routes.test.ts`: CSRF, ausencia de Origin, fallo honesto sin configuración, `no-store`, secreto de cron.

## Pendiente / requiere intervención humana

- Configurar el proveedor Google en Supabase y pedir a cada administrador que active la verificación en dos pasos de su cuenta de Google.
- Activar backups / PITR en Supabase según el plan.
- Prueba de penetración externa antes de uso real.

## Reportar una vulnerabilidad

Abre un aviso privado de seguridad en el repositorio de GitHub (Security → Report a vulnerability). No publiques detalles en issues.

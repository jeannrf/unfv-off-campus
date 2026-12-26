# Arquitectura

## Vista general

```
Navegador ──► Vercel (Next.js)
               ├─ proxy.ts ............ CSP con nonce, cabeceras, refresco de sesión /admin
               ├─ Portal público ...... /, /reportar, /seguimiento, /privacidad, /ayuda, /terminos
               ├─ Route Handlers ...... /api/reports, /api/evidence, /api/tracking  (service_role, servidor)
               ├─ Panel /admin ........ Server Components + Server Actions (sesión del admin)
               └─ Cron ................ /api/cron/retention (CRON_SECRET)
                         │
                         ▼
               Supabase: Postgres (RLS + funciones SECURITY DEFINER) · Auth (Google) · Storage privado
```

## Dos caminos de acceso a datos

1. **Público (sin cuenta).** Los route handlers validan con Zod, verifican el `Origin` (CSRF), aplican límites de solicitudes y llaman a funciones de base de datos que **solo `service_role` puede ejecutar** (`submit_report`, `tracking_status`, `register_evidence`). La clave anónima pública no tiene permiso sobre ninguna tabla ni función: aunque alguien la extraiga del navegador, no puede leer ni escribir nada.
2. **Administrativo.** El panel usa la sesión del administrador (cookies de Supabase). Postgres decide: las políticas RLS y cada función `admin_*` comprueban que el usuario tenga un perfil **activo**, una sesión **iniciada con Google** (`amr` = `oauth`) y el **rol** adecuado; las que leen datos sensibles o modifican algo registran la auditoría. El servidor de Next.js repite la comprobación (`requireAdmin`) antes de renderizar, pero no es la única barrera.

## Decisiones técnicas

| Decisión | Motivo |
|---|---|
| `cacheComponents` desactivado | Con Cache Components, Next.js mantiene rutas visitadas ocultas en `<Activity>`: un testimonio a medio escribir o un reporte abierto seguiría en el DOM al navegar. Todo se renderiza por solicitud. |
| Layout raíz dinámico (`headers()`) | Necesario para que Next.js aplique el nonce de la CSP a sus scripts. |
| Testimonio y contacto fuera de `SELECT` directo | Solo accesibles vía `admin_get_report` / `admin_get_contact`, que auditan cada lectura. Un admin no puede leerlos «en silencio» con la API REST. |
| Contacto cifrado en la app (AES-256-GCM) | La clave vive fuera de la base de datos; un volcado de la BD no expone contactos. |
| Código de seguimiento = HMAC con pepper | La BD solo guarda la huella; el código (8 caracteres, 40 bits; los anteriores al 26 de diciembre de 2026 tienen 25 y siguen valiendo) no se deduce del UUID ni de la referencia. |
| Evidencias en un archivo por solicitud, ≤ 4 MB | Límite de 4,5 MB del cuerpo en Vercel Functions. El código privado autoriza la subida durante una ventana fija de 60 minutos. |
| Evidencias: solo imágenes, recodificadas con `sharp` | Una copia nueva hecha de los píxeles no arrastra malware ni metadatos, así que no hace falta un antivirus (se retiró ClamAV el 24/12/2026). A cambio no se guarda el original ni se aceptan PDF ni videos. |
| Audios: el navegador los convierte a MP3 de voz (`src/lib/compress-audio.ts`) | Pesan unos 0,24 MB por minuto y pierden sus metadatos sin necesitar `ffmpeg` en el servidor, que solo acepta ese formato exacto, trama por trama. |
| Límite de solicitudes en Postgres con HMAC diario de la IP | No se guarda la IP; las claves no se pueden vincular entre días. |
| Sin borradores en el navegador | No se guarda nada en `localStorage`; cerrar la pestaña descarta el texto. |
| Componentes UI propios estilo shadcn | Solo se necesitaban botón y campos; se evitó traer Radix y dependencias extra. |

## Dependencias añadidas

`@supabase/supabase-js`, `@supabase/ssr` (cliente y sesión SSR) · `zod` (validación) · `lucide-react` (iconos) · `clsx`, `tailwind-merge`, `class-variance-authority` (variantes de componentes) · `file-type` (detectar el tipo real por bytes) · `sharp` (recodificar imágenes) · `@breezystack/lamejs` (codificar MP3 en el navegador, se descarga solo al elegir un audio) · `server-only` (impide importar módulos de servidor en el cliente). Dev: `vitest`, `pg` (pruebas de BD).

# Despliegue

## 1. Supabase

1. Crea un proyecto en Supabase (región cercana, por ejemplo `sa-east-1`).
2. Aplica las migraciones en orden: `npx supabase link --project-ref <ref> && npx supabase db push` (o pega los archivos de `supabase/migrations/` en el SQL Editor).
3. **Authentication → Sign In / Providers → User Signups**: desactiva el registro público (*Allow new users to sign up* = off).
4. **Google Cloud Console** (console.cloud.google.com): crea un proyecto, configura la pantalla de consentimiento OAuth (tipo *External*) y crea un *OAuth client ID* de tipo *Web application* con:
   - *Authorized JavaScript origins*: `http://localhost:3000` y tu dominio de producción.
   - *Authorized redirect URIs*: `https://<ref>.supabase.co/auth/v1/callback`.
5. **Authentication → Sign In / Providers → Google**: actívalo y pega el *Client ID* y el *Client Secret*.
6. **Authentication → URL Configuration**: *Site URL* = tu dominio de producción; en *Redirect URLs* agrega `http://localhost:3000/admin/auth/callback` y `https://<tu-dominio>/admin/auth/callback`.
7. No hace falta SMTP ni plantillas de correo: los administradores no reciben correos, se autorizan desde `/admin/users`.
8. Verifica que el bucket `evidence` exista y sea **privado** (lo crea la migración 0004).
9. Activa backups automáticos / PITR según tu plan.

## 2. Variables de entorno

Ver `.env.example`. Genera los secretos así:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # CONTACT_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))" # TRACKING_TOKEN_PEPPER, RATE_LIMIT_SECRET, CRON_SECRET
```

Guarda `CONTACT_ENCRYPTION_KEY` y `TRACKING_TOKEN_PEPPER` también en un gestor de secretos: si se pierden, los contactos ya no se pueden descifrar y los códigos dejan de funcionar.

## 3. Vercel

1. Importa el repositorio en Vercel (framework Next.js, Node 24+).
2. Carga las variables en *Settings → Environment Variables* (Production y Preview; usa un proyecto de Supabase distinto para Preview).
3. Tareas programadas: `vercel.json` las declara con Vercel Schedules y se activan al desplegar en producción. Define `CRON_SECRET` antes de desplegar; Vercel lo envía como `Authorization: Bearer …`. Si ya usabas un cron externo, desactívalo.
   - `retention` (`GET /api/cron/retention`): diario, 08:00 UTC (3:00 en Lima).
   - `evidence-scan` (`GET /api/cron/scan`): cada hora; reintenta los análisis pendientes.
4. Recomendado: en Vercel Firewall, agrega límites de tasa para `/api/*` además del limitador propio.

## 4. ClamAV

Necesitas un `clamd` accesible por TCP (por ejemplo, un contenedor `clamav/clamav` en un servicio que lo permita) y configurar `CLAMAV_HOST` y `CLAMAV_PORT`. `clamd` no tiene autenticación ni cifrado: no lo expongas a internet; usa una red privada o un túnel.

La carga de evidencias está desactivada por defecto. Cuando el análisis funcione, define `EVIDENCE_UPLOADS_ENABLED=true` y vuelve a desplegar: el formulario recupera el paso «Evidencias». Sin `CLAMAV_HOST` esa variable no tiene efecto.

## 5. Primer administrador

```bash
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/bootstrap-super-admin.mjs persona@dominio
```
Ver [PERMISSIONS.md](PERMISSIONS.md).

## 6. Recuperación

- **Base de datos:** restaura desde los backups/PITR de Supabase.
- **Evidencias:** Storage no está incluido en los backups de la base de datos; si lo necesitas, programa una copia periódica del bucket a un almacenamiento privado cifrado.
- **Claves:** sin `CONTACT_ENCRYPTION_KEY` los contactos son irrecuperables por diseño.

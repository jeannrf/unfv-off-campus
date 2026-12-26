# Base de datos

PostgreSQL en Supabase. Migraciones versionadas en `supabase/migrations/`:

| Archivo | Contenido |
|---|---|
| `…0001_schema.sql` | Enums, tablas, restricciones, índices, triggers (`updated_at`, solo-anexar) |
| `…0002_security.sql` | Revocación de privilegios por defecto, RLS, permisos por columna, helpers `app.*` |
| `…0003_functions.sql` | Funciones de servidor y de administración (SECURITY DEFINER) |
| `…0004_storage.sql` | Bucket privado `evidence` (4 MB, JPG/PNG/WEBP/PDF) |
| `…0005_google_sign_in.sql` | El panel exige sesión iniciada con Google (`amr` = `oauth`) en lugar de MFA TOTP |
| `…0006_four_statuses.sql` | Cuatro estados (Recibido, En revisión, Atendido, Cerrado); se eliminan «Pendiente de información», «Derivado» y `admin_refer` |
| `…0007_retention_resolved.sql` | La retención borra también los reportes atendidos, no solo los cerrados |
| `…0008_audio_evidence.sql` | Permite `audio/mpeg` en `evidence` y en el bucket |
| `…0009_two_statuses.sql` | Dos estados: En revisión y Revisado; convierte los reportes existentes |
| `…0010_two_roles.sql` | Dos roles: Administrador y Superadministrador; `institutional_admin` ya no se puede asignar |
| `…0011_admin_permissions.sql` | El Administrador también ve contactos, revoca códigos y cambia la configuración |
| `…0012_min_retention.sql` | Conservación mínima de 90 días |
| `…0013_setting_limits.sql` | Un rango propio para cada ajuste |
| `…0014_business_settings.sql` | Recepción de reportes y plazo de atención; configuración solo para `super_admin`; límites técnicos fijos |
| `…0015_final_review.sql` | Cola de archivos por borrar (`evidence_purge_queue`, `evidence_purged`); lo que escribió quien reporta deja de ser legible sin auditoría; dos superadministradores no pueden desactivarse a la vez; índice en `access_audit`; semanas del panel en hora de Lima. **Aplícala antes de desplegar el código** |

No se guardan binarios en Postgres. El esquema `app` no se expone por la API de datos.

## Relaciones

```
auth.users ─┬─< admin_profiles (1:1)
            ├─< report_history.admin_id
            └─< access_audit.admin_id

reports ─┬─< evidence            (n, cascade)
         ├── report_contacts     (0..1, cascade)
         ├─< report_tracking     (n, cascade)
         ├─< report_history      (n, cascade)
         └─< access_audit        (n, set null)

rate_limits, app_settings, evidence_purge_queue: independientes
```

## Tablas

**reports**: `id` UUID · `reference` (`OC-XXXXXX`, no secreta) · `category` (enum) · `category_detail` (3 a 120, solo si `category = 'other'`) · `description` (30 a 10 000) · `faculty` e `involved_parties` (ya no se piden; solo reportes antiguos) · `location` · `incident_date` (no futura) · `status` (enum, por defecto `UNDER_REVIEW`) · `submission_type` (`anonymous` | `confidential`) · `created_at` · `updated_at` (trigger). Los administradores no pueden leer con `SELECT` directo `description`, `involved_parties`, `category_detail`, `faculty`, `location` ni `incident_date` (las cuatro últimas desde la migración 0015): solo con `admin_get_report()`, que audita.

**evidence**: `id` · `report_id` · `storage_path` (aleatorio, único) · `original_filename` (`imagen-N.jpg` o `audio-N.mp3`; el nombre real no se guarda) · `mime_type` (lista cerrada) · `file_size` · `sha256` · `scan_status` (`clean` = copia recodificada, descargable; `pending`, `infected` y `error` vienen del sistema anterior y siguen bloqueadas) · `scanned_at` · `created_at`.

**report_contacts**: `id` · `report_id` (único) · `contact_type` (`email` | `phone` | `other`) · `encrypted_contact_value` (`v1:` AES-256-GCM) · `created_at`.

**admin_profiles**: `user_id` (PK, `auth.users`) · `role` · `active` · `display_name` · `created_by` · `created_at` · `updated_at`.

**report_history** (solo anexar): `id` · `report_id` · `admin_id` · `action` (`status_change` | `internal_note` | `follow_up`; `follow_up` es un mensaje a quien reportó; `internal_note` como acción viene del formulario de notas, retirado del panel el 24/12/2026: ahora la nota interna se guarda con el cambio de estado; `referral` solo en filas anteriores a la migración 0006) · `previous_status` · `new_status` · `internal_note` (nunca pública) · `public_message` (lo único visible en /seguimiento) · `referred_to` · `created_at`.
> Se añadió `public_message` al diseño original para separar con claridad lo interno de lo que ve quien reportó. `referred_to` se conserva solo por las derivaciones registradas antes de la migración 0006.

**report_tracking**: `id` · `report_id` · `token_hash` (HMAC-SHA256) · `expires_at` · `revoked_at` · `created_at`.

**access_audit** (solo anexar): `id` · `admin_id` · `report_id` · `action` (`dominio.accion`) · `metadata` (mínima: ids, estados y valores de ajustes, nunca contenido) · `created_at`. Índices por fecha, administrador y reporte.

**rate_limits**: `bucket` · `key_hash` · `window_start` · `hits`. Se limpia sola (> 2 días).

**evidence_purge_queue**: `storage_path` (PK) · `queued_at`. Archivos de reportes ya eliminados que Storage aún no confirmó como borrados. Solo la usa el servidor: `purge_expired_reports()` la llena y devuelve hasta 500 rutas, y `evidence_purged()` quita las confirmadas.

**app_settings**: editables solo por `super_admin`: `intake_open` (true) e `intake_message` (hasta 300 caracteres), que abren o pausan el formulario público; `review_days` (7; de 1 a 90), días sin novedades tras los que un reporte en revisión se marca «Atrasado»; `retention_closed_days` (730; de 90 a 3650; se cuenta desde la última actualización de un reporte revisado). Fijos, ninguna función los cambia: `tracking_token_days` (365), `evidence_max_files` (5), `evidence_max_mb` (4), `evidence_upload_window_minutes` (60).

## Integridad

- `report_history` y `access_audit` tienen un trigger que impide `UPDATE`/`DELETE` directos, incluso con `service_role`. Solo los borrados en cascada de la retención (ejecutados por triggers de integridad referencial) pueden eliminarlos.
- `submit_report` rechaza contacto en reportes anónimos.
- `register_evidence` bloquea la fila del reporte y verifica cantidad, tamaño y ventana de subida de forma atómica.

## Flujo de estados

Dos estados (migración 0009, decisión del responsable del 25/12/2026, para simplificar el trabajo del equipo).

| Estado | En pantalla | Significa |
|---|---|---|
| `UNDER_REVIEW` | En revisión | Estado inicial de todo reporte |
| `RESOLVED` | Revisado | El equipo terminó con él; se puede reabrir |

`RECEIVED` (Recibido) y `CLOSED` (Cerrado) siguen en el enum porque aparecen en el historial antiguo, y `submit_report` aún anota la llegada como `RECEIVED` en `report_history`. Ningún reporte puede volver a esos estados.

La matriz exacta por rol está en `app.transition_allowed()` y en [PERMISSIONS.md](PERMISSIONS.md). `tests/db/transitions.test.ts` verifica que la UI y la base de datos coincidan.

## Aplicar migraciones

```bash
npx supabase link --project-ref <ref>
npx supabase db push
```
o pega los archivos nuevos, en orden, en el SQL Editor del proyecto. Aplica siempre las migraciones **antes** de desplegar el código que las usa.

> **Nunca repitas una migración antigua suelta en el SQL Editor.** Aunque su comentario diga que se puede ejecutar dos veces, vuelve a crear funciones que otras migraciones ya cambiaron:
>
> | Si repites | Pasa esto | Para repararlo, ejecuta |
> |---|---|---|
> | 0007 | La retención deja de usar la cola: un fallo de Storage vuelve a dejar archivos sin borrar | 0015 |
> | 0009 | `student_admin` ya no puede cambiar estados | 0010 |
> | 0011 o 0012 | `student_admin` vuelve a poder cambiar la configuración, incluidos los límites técnicos | 0014 y luego 0015 |
> | 0013 | Falla, porque los ajustes de recepción no son números; si se ejecuta por partes, deshace los rangos y permisos de la 0014 | 0014 y luego 0015 |
> | 0014 | Deshace el cambio de la 0015 en `admin_set_intake` | 0015 |
>
> Si hace falta corregir algo, crea una migración nueva.

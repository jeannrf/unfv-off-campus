# Roles y permisos

Los roles viven en `admin_profiles` y se verifican **en la base de datos** en cada consulta (RLS y funciones `admin_*`). Todo acceso administrativo exige: cuenta en `auth.users` + perfil **activo** + sesión iniciada **con Google** (claim `amr` con método `oauth`). Una sesión por contraseña o enlace mágico de la misma cuenta no obtiene nada. Desactivar a alguien corta el acceso en la siguiente solicitud.

**Por qué Google y no TOTP** (decisión del responsable, 11/12/2026): el equipo no usa apps de autenticación. El segundo factor queda delegado a la cuenta de Google de cada administrador; se recomienda que la tengan con verificación en dos pasos.

| Capacidad | Administrador (`student_admin`) | Superadministrador (`super_admin`) |
|---|:-:|:-:|
| Listar reportes y filtros | ✓ | ✓ |
| Leer testimonio (auditado) | ✓ | ✓ |
| Ver metadatos y descargar evidencias analizadas (auditado) | ✓ | ✓ |
| Ver datos de contacto (auditado) | ✓ | ✓ |
| Cambiar estado (En revisión ↔ Revisado) | ✓ | ✓ |
| Enviar mensajes a quien reportó (en cualquier estado) y nota interna al cambiar el estado | ✓ | ✓ |
| Revocar código de seguimiento | ✓ | ✓ |
| Ver historial de gestión, con notas internas y mensajes (no se audita) | ✓ | ✓ |
| Ver auditoría | ✗ | ✓ |
| Autorizar correos de administradores y asignar roles | ✗ | ✓ |
| Desactivar administradores | ✗ | ✓ |
| Modificar configuración (recepción, plazo de atención, conservación) | ✗ | ✓ |
| Modificar su propio perfil o rol | ✗ | ✗ |

Notas:
- Nadie puede modificar su propio perfil (`admin_update_profile` y `admin_create_profile` lo rechazan), por lo que nadie eleva sus propios permisos.
- Un `super_admin` sí puede crear otros `super_admin`.
- Hasta el 25/12/2026 había un tercer rol, `institutional_admin`. Sigue en el enum, pero una restricción impide asignarlo (migración 0010).
- Ningún rol puede escribir directamente en las tablas: todas las escrituras pasan por funciones que validan y auditan.

## Alta del primer super_admin (bootstrap)

No existe registro público. El primer superadministrador se crea una sola vez desde una máquina de confianza:

```bash
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service_role> \
node scripts/bootstrap-super-admin.mjs persona@dominio
```

El script falla si ya existe un `super_admin` (y la función `bootstrap_super_admin` también lo impide). No crea contraseña: la persona entra con «Entrar con Google» usando ese mismo correo y Supabase vincula la identidad.

Los demás administradores se autorizan desde `/admin/users`: el superadministrador escribe el correo de Google y el rol. No se envía ningún correo; con el registro público desactivado, un correo que no está en esa lista no puede iniciar sesión.

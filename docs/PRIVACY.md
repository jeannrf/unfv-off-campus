# Privacidad: principios y tratamiento de datos

Documento técnico para el equipo. La versión para estudiantes está en `/privacidad`.

## Principios

1. **Minimización.** Modo anónimo sin datos personales; contacto opcional incluso en modo confidencial; no se pide el nombre de nadie.
2. **Separación.** El contacto vive en otra tabla, cifrado con una clave fuera de la BD. Lo puede ver cualquier administrador activo, y cada lectura se audita.
3. **Nada público.** No hay listados, contadores públicos ni testimonios en el portal.
4. **Trazabilidad.** Cada lectura del testimonio, del contacto o de una evidencia se audita (el historial de gestión, no: ver [SECURITY.md](SECURITY.md)); la auditoría no se puede borrar desde la plataforma.
5. **Honestidad.** No se promete anonimato absoluto: los proveedores registran datos técnicos mínimos y el propio relato puede identificar a quien lo escribe.
6. **Ante la duda, lo más restrictivo**, documentando el motivo.

## Inventario de datos

| Dato | Dónde | Quién lo ve | Conservación |
|---|---|---|---|
| Testimonio y metadatos del reporte | `reports` | Administradores activos con sesión de Google (lectura auditada) | `retention_closed_days` (de 90 a 3650 días; 730 por defecto) desde la última actualización de un reporte revisado; en revisión, sin límite |
| Contacto (opcional) | `report_contacts`, cifrado | Administradores (auditado) | Igual que el reporte |
| Evidencias | Bucket privado `evidence` + `evidence` | Administradores; copia recodificada, sin metadatos ni archivo original | Igual que el reporte; si Storage falla, se reintenta a diario |
| Rutas de archivos por borrar | `evidence_purge_queue` (la ruta incluye el id del reporte) | Nadie desde el panel | Hasta que Storage confirme el borrado |
| Huella del código de seguimiento | `report_tracking` | Nadie (solo comparación) | 365 días desde el envío (fijo) o hasta su revocación |
| Historial de gestión | `report_history` | Administradores; solo `public_message` llega a quien reportó | Igual que el reporte |
| Auditoría | `access_audit` | super_admin | Indefinida (sin contenido de reportes) |
| Límite de solicitudes | `rate_limits`: HMAC diario de la IP | Nadie | 2 días |
| Correo de administradores | Supabase Auth | super_admin | Mientras la cuenta exista |

## Lo que no se hace

Analítica, píxeles de seguimiento, fuentes o scripts de terceros en el navegador (las fuentes se sirven desde el propio dominio), envío de testimonios o evidencias por correo o notificaciones, registro de cuerpos de solicitudes.

## Decisiones del equipo (25 de diciembre de 2026)

- El equipo puede comunicar casos a las autoridades; `/privacidad`, `/terminos` y `/ayuda` lo dicen.
- Todavía no hay dirección pública de contacto, y `/privacidad` lo dice. Quien dejó un correo puede pedir el borrado respondiendo al equipo; lo hace un desarrollador a mano (abajo). Cuando exista una dirección, añádela en `/privacidad`.
- No hay copias de seguridad activas. Si se activan, `/privacidad` debe avisar que lo eliminado puede seguir en ellas un tiempo.

## Borrar datos a pedido

En el SQL Editor de Supabase, con la referencia que dio la persona y después de confirmar que el reporte es suyo. No se puede deshacer. Requiere la migración 0015.

Solo el correo:

```sql
begin;
delete from public.report_contacts where report_id = (select id from public.reports where reference = 'OC-XXXXXX');
update public.reports set submission_type = 'anonymous' where reference = 'OC-XXXXXX';
commit;
```

Todo el reporte (la tarea diaria de retención borra después los archivos):

```sql
begin;
insert into public.evidence_purge_queue (storage_path)
select storage_path from public.evidence where report_id = (select id from public.reports where reference = 'OC-XXXXXX')
on conflict do nothing;
delete from public.reports where reference = 'OC-XXXXXX';
commit;
```

Este borrado no queda en `access_audit`. Revisa también las notas internas y los mensajes si solo se borra el correo: podrían mencionarlo.

## Marco legal

Ley N.º 29733, Ley de Protección de Datos Personales (Perú), y su reglamento. Antes de operar con datos reales, el equipo debe definir formalmente al responsable del tratamiento y un canal verificado para ejercer los derechos ARCO, y publicarlo en `/privacidad`.

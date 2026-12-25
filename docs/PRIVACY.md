# Privacidad: principios y tratamiento de datos

Documento técnico para el equipo. La versión para estudiantes está en `/privacidad`.

## Principios

1. **Minimización.** Modo anónimo sin datos personales; contacto opcional incluso en modo confidencial; no se pide el nombre de nadie.
2. **Separación.** El contacto vive en otra tabla, cifrado con una clave fuera de la BD, y solo lo ven dos roles.
3. **Nada público.** No hay listados, contadores públicos ni testimonios en el portal.
4. **Trazabilidad.** Cada lectura sensible se audita; la auditoría no se puede borrar desde la plataforma.
5. **Honestidad.** No se promete anonimato absoluto: los proveedores registran datos técnicos mínimos y el propio relato puede identificar a quien lo escribe.
6. **Ante la duda, lo más restrictivo**, documentando el motivo.

## Inventario de datos

| Dato | Dónde | Quién lo ve | Conservación |
|---|---|---|---|
| Testimonio y metadatos del reporte | `reports` | Administradores activos con sesión de Google (lectura auditada) | Hasta `retention_closed_days` tras quedar atendido o cerrado |
| Contacto (opcional) | `report_contacts`, cifrado | institutional_admin, super_admin (auditado) | Igual que el reporte |
| Evidencias | Bucket privado `evidence` + `evidence` | Administradores; copia recodificada, sin metadatos ni archivo original | Igual que el reporte |
| Huella del código de seguimiento | `report_tracking` | Nadie (solo comparación) | `tracking_token_days` o revocación |
| Historial de gestión | `report_history` | Administradores; solo `public_message` llega a quien reportó | Igual que el reporte |
| Auditoría | `access_audit` | super_admin | Indefinida (sin contenido de reportes) |
| Límite de solicitudes | `rate_limits`: HMAC diario de la IP | Nadie | 2 días |
| Correo de administradores | Supabase Auth | super_admin | Mientras la cuenta exista |

## Lo que no se hace

Analítica, píxeles de seguimiento, fuentes o scripts de terceros en el navegador (las fuentes se sirven desde el propio dominio), envío de testimonios o evidencias por correo o notificaciones, registro de cuerpos de solicitudes.

## Marco legal

Ley N.º 29733, Ley de Protección de Datos Personales (Perú), y su reglamento. Antes de operar con datos reales, el equipo debe definir formalmente al responsable del tratamiento y un canal verificado para ejercer los derechos ARCO, y publicarlo en `/privacidad`.

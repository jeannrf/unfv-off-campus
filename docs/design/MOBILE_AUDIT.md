# Auditoría móvil UX/UI — 2026-12-11

## A. Resumen ejecutivo

- **Estado inicial.** El portal público ya era responsive y coherente. Fallaba en lo que no se ve en una captura: perder el testimonio o el código por un gesto normal del celular. El panel administrativo se desbordaba en teléfonos.
- **Resultado.** Sobre 168 pantallas (14 rutas × 12 tamaños): desbordes horizontales de 22 a 0; violaciones WCAG A/AA detectadas por axe de 7 a 0 (medido a 320, 390 y 1280 px).
- **Sin cambios** en API, base de datos, permisos, validaciones ni dependencias.

## B. Hallazgos y soluciones

| ID | Página / tamaño | Problema y evidencia | Impacto | Prioridad | Solución |
|---|---|---|---|---|---|
| C1 | `/reportar`, todos | El gesto «atrás» en el paso 3 salía a la portada | Se perdía todo el testimonio | CRITICAL | Cada paso es una entrada del historial; «atrás» vuelve al paso anterior. Solo se guarda el número de paso |
| C2 | `/reportar`, todos | Un enlace del menú o el logo borraba el formulario, con 0 avisos | Igual que C1 | CRITICAL | Confirmación antes de salir si hay algo escrito |
| C3 | Recibo del código, todos | Se podía salir sin guardar el código; si «Copiar» fallaba, no decía nada | Código irrecuperable | CRITICAL | Aviso hasta copiar o descargar; mensaje si la copia falla; botones de 44 px; el `.txt` lleva la dirección completa |
| H1 | Panel (inicio y detalle), 320-430 | 579 y 710 px de contenido en 390 px | La página se encogía y quedaba ilegible | HIGH | Columnas `minmax(0,1fr)` y textos que se parten |
| H2 | `/reportar` paso 3, 320-430 | Error de «¿Qué sucedió?» fuera de pantalla (`top` −34 px a 390; −352 px a 320) | «Continuar» parecía no funcionar | HIGH | Se enfoca y centra el primer campo con error |
| H3 | Formularios del panel | Un error del servidor borraba lo escrito | Reescribir notas largas | HIGH | Los campos solo se limpian si se guardó |
| H4 | Envío del reporte | Tres clics simultáneos (simulados) creaban 3 reportes | Duplicados con códigos distintos | HIGH | Bloqueo inmediato: 1 solo envío |
| M1 | `/reportar`, teléfonos | «Continuar» 80-300 px bajo el borde a 390 px | Desplazarse en cada paso | MEDIUM | Acciones fijas abajo, a todo el ancho; el último paso no se fija, para leer el resumen antes de enviar |
| M2 | Revisión | Tras «Editar», 4 toques para volver | Pasos innecesarios | MEDIUM | «Guardar y volver a revisar»: 1 toque |
| M3 | Todo el sitio | Áreas táctiles de 17 a 36 px (pie, «Editar», quitar archivo, «Abrir») | Toques fallidos | MEDIUM | 44 px o más en pantallas táctiles |
| M4 | `/seguimiento`, 320-390 | El código de 25 caracteres no cabía; etiqueta oculta; error genérico | No se podía comprobar lo escrito | MEDIUM | Campo de dos líneas, etiqueta visible y conteo en el error |
| M5 | Menú del panel, horizontal | «Cerrar sesión» quedaba fuera sin poder desplazarse | Inaccesible | MEDIUM | El menú se desplaza; se cierra al tocar fuera |
| M6 | Historial de cambios, teléfonos | Tabla con desplazamiento lateral; control tras 50 filas | Columna «Qué hizo» cortada | MEDIUM | Lista vertical |
| M7 | Reportes, 768-1280 | «Abrir» quedaba fuera de la vista | Acción principal oculta | MEDIUM | Tarjetas hasta 1024 px; el código también abre el reporte |
| M8 | Conexión lenta | Sin respuesta al tocar un enlace-botón (700 ms) | Toques repetidos | MEDIUM | Estado de carga en el propio botón |
| M9 | Navegación pública ≥ 640 px | Faltaba «Consultar mi reporte» | Había que volver al inicio | MEDIUM | Añadido, con la sección actual marcada |
| L1 | Inicio y panel | Contraste bajo en notas manuscritas y otros textos | Lectura | LOW | Corregido |
| L2 | Evidencias | Con varios archivos rechazados solo se nombraba el último | Confusión | LOW | Se listan todos |
| L3 | Gráfico semanal | Valores solo con el cursor encima | Invisibles al tacto | LOW | Valor escrito sobre cada barra |
| L4 | Pie y ayuda | «105» y «100» eran texto | Copiar a mano en una urgencia | LOW | Enlaces de llamada |
| L5 | Inicio a 1280 px | Nota lateral cortada | Estético | LOW | Visible desde 1360 px |

## C. Enfoque móvil

- **Ergonomía (heurística, no medida con personas).** La acción principal del formulario queda abajo y ocupa casi todo el ancho, así que sirve a diestros y zurdos. «Atrás» queda al lado, separado y con menos peso visual.
- **Navegación.** Sin barra inferior pública: son tres páginas informativas y una tarea, y competiría con «Continuar».
- **Formularios.** Campos de 16 px (iOS no amplía al enfocar), teclado según el dato, errores junto al campo.
- **Legibilidad.** Ningún texto del portal baja de 13 px a 390 px.

## D. Cambios por archivo

- `src/app/reportar/`: historial por pasos, avisos, errores visibles, barra inferior, recibo.
- `src/lib/use-leave-guard.ts`, `src/lib/keep-values.ts`: avisar antes de salir; conservar lo escrito.
- `src/components/site/`: navegación común (`nav-links.tsx`), menú hasta 768 px, pie táctil.
- `src/components/ui/`: 44 px en pantallas táctiles, estado de carga de enlaces (`link-pending.tsx`).
- `src/app/admin/(panel)/`, `charts.tsx`, `table-scroll.tsx`: desbordes, tarjetas, menú, atajo «Cambiar estado».
- `docs/design/DESIGN.md`: reglas actualizadas.

## E. Pruebas

- **Entorno.** Compilación de producción en una copia aislada, con Supabase simulado y datos sintéticos.
- **Tamaños.** 320×568, 360×800, 375×812, 390×844, 412×915, 430×932, 768×1024, 820×1180, 1024×768, 1280×800, 1440×900, 1920×1080; horizontal 844×390 en el formulario y el menú del panel.
- **Rutas.** Inicio, reportar, seguimiento, ayuda, privacidad, términos, 404, acceso, panel, reportes, detalle, administradores, historial y configuración.
- **Flujos.** Reporte completo, edición, atrás/adelante, recarga, envío inválido, sin conexión, límite 429, archivos rechazados, código y consulta, cambio de estado, notas, alta y baja de administradores, ajustes y filtros.
- **Código.** ESLint, TypeScript y 30 pruebas unitarias correctos. Sin errores de consola ni regresiones detectadas.

**No verificado:** teléfonos físicos, Safari/WebKit (faltan librerías en el equipo), lector de pantalla, teclado virtual real, inicio de sesión con Google, subida y descarga reales de evidencias, rendimiento en redes reales.

**Límite conocido:** al recargar la pestaña el formulario empieza vacío (no se guardan borradores, por privacidad) y los primeros «atrás» no cambian nada visible.

## F. Recomendaciones

1. **Reducir fotos antes de subirlas.** Muchas fotos de celular superan los 4 MB y se rechazan. Hacerlo en el navegador también podría quitar la ubicación de la foto, pero modifica la evidencia: es decisión del equipo.
2. **Barra inferior en el panel**, si el equipo lo usa sobre todo desde el celular. Hay hasta 5 secciones y el menú está en la esquina superior.
3. **Probar con 3 a 5 estudiantes** en iPhone y Android, sobre todo el recibo del código.
4. **Automatizar estos flujos** con Playwright en la integración continua.

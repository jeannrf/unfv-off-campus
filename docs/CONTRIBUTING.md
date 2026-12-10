# Contribuir

## Ramas

- `main`: producción. Solo por Pull Request revisado.
- `develop`: integración.
- `feature/<tema>`: nuevas funcionalidades, desde `develop`.
- `fix/<tema>`: correcciones.

## Commits

Convención: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `security:`. Ejemplo: `security: exigir sesión de Google en admin_get_contact`.

## Antes de abrir un PR

```bash
npm run lint && npm run typecheck && npm test
npm run test:db   # obligatorio si tocas supabase/migrations o permisos
```

## Reglas

- Nunca subas `.env*` (solo `.env.example`) ni datos reales; usa datos sintéticos en pruebas y capturas.
- Una migración nueva = un archivo nuevo en `supabase/migrations/` (no edites las ya aplicadas) + pruebas en `tests/db/`.
- Toda tabla nueva: RLS activado, sin grants a `anon`, escrituras solo vía funciones que verifiquen el rol y auditen.
- No uses `SUPABASE_SERVICE_ROLE_KEY` fuera de `src/lib/supabase/server.ts` y de los route handlers públicos.
- Nada sensible en `console.*`.
- No dejes botones que no hagan nada ni respuestas simuladas.
- Si cambias la arquitectura, actualiza la documentación correspondiente.

## Diseño

La dirección visual («Papelito doblado») y sus reglas están en [design/DESIGN.md](design/DESIGN.md) y [design/PRODUCT.md](design/PRODUCT.md). Colores en `src/app/globals.css` (`@theme`). Texto blanco o crema solo sobre ember (`#C4401A`) o más oscuro; nunca sobre el naranja claro.

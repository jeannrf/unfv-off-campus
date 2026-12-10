# OFF CAMPUS

**Lo que el campus no cuenta.**

Plataforma privada para que la comunidad de la Universidad Nacional Federico Villarreal (UNFV) reporte acoso, abuso de autoridad, discriminación, maltrato psicológico, irregularidades académicas y otras situaciones, de forma **anónima** o **confidencial**, con un **código privado de seguimiento**. Los reportes nunca se publican: solo los leen administradores autorizados uno por uno, que entran con su cuenta de Google.

> Proyecto estudiantil. No es un canal oficial de la UNFV.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · componentes propios estilo shadcn/ui · Lucide · Supabase (Postgres, Auth con Google, Storage privado) · Zod · Vitest · GitHub Actions · Vercel.

## Puesta en marcha local

```bash
npm install
cp .env.example .env.local   # completa los valores (ver DEPLOYMENT.md)
npm run dev                  # http://localhost:3000
```

Sin variables de Supabase, el sitio público funciona y los envíos responden con un error claro («todavía no está conectado»): nunca simula un envío exitoso.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Genera tipos de rutas y ejecuta `tsc` |
| `npm test` | Pruebas unitarias (tokens, cifrado, validación, archivos, endpoints) |
| `npm run test:db` | Levanta Postgres 16 en Docker y prueba migraciones, RLS y permisos |

## Estructura

```
src/app/                 rutas (portal público, /admin, /api)
src/app/admin/actions.ts acciones de servidor del panel (todas re-verifican rol + sesión de Google)
src/lib/                 configuración, auth, tokens/cifrado, validación, evidencias, rate limit
src/components/          marca (papelito, chispas), UI, gráficos
src/proxy.ts             CSP con nonce, cabeceras de seguridad, refresco de sesión
supabase/migrations/     esquema, RLS, funciones y bucket privado (SQL versionado)
tests/db/                pruebas de autorización contra las migraciones reales
scripts/                 bootstrap del primer super_admin, pruebas de BD
```

## Documentación

[ARCHITECTURE](ARCHITECTURE.md) · [DATABASE](DATABASE.md) · [SECURITY](SECURITY.md) · [PERMISSIONS](PERMISSIONS.md) · [API](API.md) · [DEPLOYMENT](DEPLOYMENT.md) · [PRIVACY](PRIVACY.md) · [CONTRIBUTING](CONTRIBUTING.md)

Diseño: el contexto de producto está en `PRODUCT.md` y la dirección visual («Papelito doblado», paleta naranja del Innovation Challenge) en `.impeccable/surfaces/`.

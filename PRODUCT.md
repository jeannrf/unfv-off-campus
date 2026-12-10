# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Pinned by the brief: Next.js (App Router) + React + TypeScript + Tailwind CSS + shadcn/ui-style components + Lucide icons; Supabase (Postgres, Auth with MFA, private Storage); Zod validation; GitHub Actions CI; Vercel deploy. No Supabase project exists yet (confirmed 2026-12-10): the code ships the schema, migrations and `.env.example`, and every backend action fails honestly until credentials are configured.

## Users

Primary: students of the Universidad Nacional Federico Villarreal (UNFV, Lima, Peru), often reaching the site from a phone, sometimes right after something unpleasant happened on campus, wary of being identified and unsure whether reporting is worth it. Their job: tell what happened safely, attach proof if they have it, and later check whether anyone is acting on it.

Secondary: authorized administrators in three roles (student_admin, institutional_admin, super_admin) who review, route and close reports in a private panel.

## Product Purpose

OFF CAMPUS is a private intake-and-tracking system for confidential reports about harassment, abuse of authority, discrimination, psychological mistreatment, academic irregularities and inappropriate conduct at UNFV. Success: a student can submit a report (anonymous or confidential) in a few minutes on a phone, receives a private tracking code, and can later see its status; authorized admins manage every report through a documented, audited lifecycle.

## Positioning

It is not a social network, confession wall or public feed: nothing a student sends is ever shown publicly. No account is needed to report; anonymous mode collects no identity at all; contact data, when given, lives apart from the testimony and only senior roles can see it.

## Operating Context

Reports move through RECEIVED → UNDER_REVIEW → NEEDS_INFORMATION → REFERRED → RESOLVED → CLOSED. Students check status with a one-time-shown private code. Admins sign in with MFA. Evidence files are quarantined until scanned and only downloadable via short-lived signed URLs.

## Capabilities and Constraints

- Public routes: `/`, `/reportar`, `/seguimiento`, `/privacidad`, `/ayuda`. Admin routes under `/admin/*`.
- Never promise absolute anonymity; infrastructure logs exist.
- No analytics or external notifications carrying testimony or personal data.
- No invented phones, emails or institutional channels.
- Student project (confirmed 2026-12-10), not an official UNFV channel: name the university as the community it serves; do not use the UNFV crest or imply official endorsement.

## Brand Commitments

- Name: OFF CAMPUS. Tagline: "Lo que el campus no cuenta."
- Spanish (Peru) interface copy.
- Palette pinned by the user: the orange family of the UNFV Innovation Challenge artwork (warm red-orange `#D94A1F` to amber-orange `#F28C28` gradient field, white type, small gold `#F7C23C` star accents). This overrides the violet palette in the original brief.
- Feel pinned by the user: pretty, youthful, simple, not loaded. The brief adds: modern, minimal, confidential, trustworthy; not an old institutional page, not a generic complaints portal.

## Evidence on Hand

No real reports, statistics, testimonials, contacts or institutional endorsements exist. Never fabricate them; public pages show no report data at all.

## Product Principles

1. Safety before reach: when a choice is ambiguous, take the more restrictive option and say why.
2. Calm, not alarm: the student should feel accompanied, never interrogated.
3. Say exactly what is and isn't private.
4. Nothing decorative pretends to work: every control does something real or isn't shown.

## Accessibility & Inclusion

Mobile-first public form; keyboard navigation; labelled inputs; plain-language errors; WCAG AA contrast (white on orange must be checked, use deep orange for text-bearing fields).

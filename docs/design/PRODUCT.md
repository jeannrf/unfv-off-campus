# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Pinned by the brief: Next.js (App Router) + React + TypeScript + Tailwind CSS + shadcn/ui-style components + Lucide icons; Supabase (Postgres, Auth with Google sign-in, private Storage); Zod validation; GitHub Actions CI; Vercel deploy. At kickoff (2026-12-10) no Supabase project existed. The code ships the schema, migrations and `.env.example`, and every backend action fails honestly while credentials are missing.

## Users

Primary: students of the Universidad Nacional Federico Villarreal (UNFV, Lima, Peru), often reaching the site from a phone, sometimes right after something unpleasant happened on campus, wary of being identified and unsure whether reporting is worth it. Their job: tell what happened safely, attach proof if they have it, and later check whether anyone is acting on it.

Secondary: authorized administrators in two roles (student_admin, super_admin) who review reports and message reporters in a private panel. Only super_admin manages accounts, the audit log and the settings.

## Product Purpose

OFF CAMPUS is a private intake-and-tracking system for confidential reports about harassment, abuse of authority, inappropriate conduct and other situations at UNFV. Success: a student can submit a report (anonymous or confidential) in a few minutes on a phone, receives a private tracking code, and can later see its status; authorized admins manage every report through a documented, audited lifecycle.

## Positioning

It is not a social network, confession wall or public feed: nothing a student sends is ever shown publicly. No account is needed to report; a report without a contact e-mail is anonymous and asks for no identity data, though its text, pictures or voices may still identify someone; contact data, when given, is encrypted and lives apart from the testimony. Any active administrator can see it, and every read is audited.

## Operating Context

Every report starts UNDER_REVIEW («En revisión») and ends RESOLVED («Revisado»); it can be reopened. Students check status with a private code shown once and valid for 365 days. Admins sign in with Google. Pictures are re-encoded and audio is checked frame by frame before being stored; admins view files through the server or download them via 60-second signed URLs. A super_admin can pause the intake; reports already sent can still be tracked. Reports under review with no news for a set number of days are marked as late.

## Capabilities and Constraints

- Public routes: `/`, `/reportar`, `/seguimiento`, `/privacidad`, `/terminos`, `/ayuda`. Admin routes under `/admin/*`.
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

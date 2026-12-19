# SNAPAL Project Plan

## Overview
Consumer-friendly SNAP app assistant for Pennsylvania. Multilingual, mobile-first, 10-15 min application flow, fully on-device. Avoids PA COMPASS portal pitfalls.

## Tech Stack
- **Framework**: Next.js (App Router, TypeScript, Tailwind CSS)
- **PDF**: pdf-lib, running in the browser
- **Hosting**: Vercel (serves the app and the blank PA 600 template only)

## Privacy Architecture
Everything the applicant enters stays on their device.
- The PA 600 is filled in the browser (`src/lib/pdf.ts`). There is no backend, database, or third-party API.
- The ID photo is re-encoded on the device (`src/lib/id-photo.ts`) and attached to the PDF as proof of identity.
- Optional autofill reads the barcode on the back of a license or state ID (`src/lib/id-barcode.ts`) with a self-hosted WebAssembly decoder. That photo is discarded after reading.
- The finished PDF is held in memory only (`src/lib/application-store.ts`): no cookies, web storage, or disk.
- A Content Security Policy (`next.config.ts`) restricts pages to this origin, so the browser blocks any attempt to send data elsewhere.
- Do not add server actions, API routes, analytics, or third-party scripts that receive applicant data.

## Layout
- `src/app`: Page routes (App Router).
- `src/components`: UI components (shadcn/ui).
- `src/lib`: PDF generation, ID photo handling, eligibility rules.
- `src/locales`: Translations (16 languages).

## Risks & Mitigations
- **Eligibility Drift**: Version rule sets via DB or config, avoid hardcoded thresholds.
- **UPL (Unauthorized Practice of Law)**: Strict navigator language. "We help you apply — DHS decides."
- **PII**: Never leaves the device. See Privacy Architecture.
- **Accessibility**: Enforce WCAG AA, 5th-grade reading level.

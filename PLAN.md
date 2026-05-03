# SNAPAL Project Plan

## Overview
Consumer-friendly SNAP app assistant for Pennsylvania. Multilingual, mobile-first, 10-15 min application flow, texts updates. Avoids PA COMPASS portal pitfalls.

## Tech Stack
- **Framework**: Next.js (App Router, TypeScript, Tailwind CSS)
- **Database/Auth**: Supabase (PostgreSQL, Row Level Security)
- **Storage**: Supabase Storage (Document uploads)
- **OCR Engine**: Gemini Vision API (or AWS Textract/Azure Document Intelligence)
- **SMS/Notifications**: Twilio
- **Hosting**: Vercel

## Architecture & Modular Design
- `src/app`: Page routes and server actions (App Router).
- `src/components`: Modular UI library (e.g., shadcn/ui for accessible, standard components).
- `src/lib`: Shared utilities, API clients, validation logic (Zod).
- `src/locales`: Multilingual support (en, es, zh, vi, ht, ar).
- `src/services`: External integrations (Supabase, Twilio, OCR).

## Implementation Steps
1. **Scaffold Infrastructure** (Current Phase): Initialize Next.js app with TypeScript, Tailwind, and ESLint. Set up directories.
2. **Core UI/UX Setup**: Install UI components, configure i18n structure.
3. **Database & Auth Integration**: Set up Supabase clients for server and client side.
4. **Wizard Logic & State**: Build multi-step form context and validation (react-hook-form + zod).
5. **Eligibility Screener**: Implement plain-language screening flow.
6. **Document Upload & OCR**: Build camera capture, document upload, and auto-OCR text extraction.
7. **SMS Integration**: Integrate Twilio for reminders and status updates.

## Risks & Mitigations
- **Eligibility Drift**: Version rule sets via DB or config, avoid hardcoded thresholds.
- **UPL (Unauthorized Practice of Law)**: Strict navigator language. "We help you apply — DHS decides."
- **PII**: Ephemeral storage. Delete PII from DB/storage upon completion/submission.
- **Accessibility**: Enforce WCAG AA, 5th-grade reading level.

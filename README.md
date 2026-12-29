# PRIVACYGUARD — Client-Side PII Sanitization & Document Intelligence Platform

[![PrivacyGuard CI](https://github.com/pranavp2977-create/H2S_google/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/pranavp2977-create/H2S_google/actions/workflows/ci.yml)

PrivacyGuard is a browser-native cybersecurity and data privacy dashboard that identifies document formats and categories, detects and validates sensitive Personally Identifiable Information (PII), applies three distinct redaction policies, and generates privacy-safe audit reports — **100% inside the browser with zero backend uploads**.

---

## Problem Statement

Teams routinely paste logs, support tickets, resumes, clinical notes, or CSV exports into external tools without sanitizing sensitive identifiers first. PrivacyGuard solves this locally in browser memory before data ever leaves the user's device.

---

## Key Features

1. **Document Identification & Intelligence (`src/utils/documentIdentifier.ts`, `src/components/DocumentIdentifier.tsx`)**
   - Distinguishes **Technical Format** (`TXT`, `CSV`, `PASTED_TEXT`, `UNSUPPORTED`) from **Probable Content Category**:
     - `Resume / CV`
     - `Customer Support Ticket`
     - `System / Application Log`
     - `Clinical / Medical Notes`
     - `CSV Dataset`
     - `General Text Document`
     - `Unknown Document`
   - Deterministic rule-based signal scoring with `High` / `Medium` / `Low` confidence and safe structural reasons (zero raw PII).
   - Manual category override selector and Re-identify button.
   - CSV header normalization and cell-level sensitivity analysis (plus optional explicit column-level masking toggle, OFF by default).

2. **Intelligent 6-Category PII Detection & Validation (`src/utils/piiDetector.ts`, `src/utils/validators.ts`)**
   - **EMAIL**: Standards-aligned syntactic structure validation.
   - **PHONE**: Indian 10-digit mobile numbers (`[6-9]\d{9}`), `+91`, and `0`-prefixed variants.
   - **IPV4**: Dotted-quad octet validation (`0`–`255`), rejecting invalid octets (e.g., `256.400.1.1`).
   - **PAN**: Indian PAN pattern `[A-Z]{5}[0-9]{4}[A-Z]` (case-insensitive format check, preserves original case).
   - **AADHAAR**: 12-digit continuous, space-separated, and hyphen-separated candidates.
   - **CREDIT_CARD**: 13–19 digit candidates validated with the **Luhn Mod-10 checksum algorithm**; non-Luhn 16-digit numbers are rejected and blocked from causing partial Aadhaar/Phone false positives.
   - Deterministic overlap resolution preserving original character offsets.

3. **Three Redaction Modes (`src/utils/redactionEngine.ts`)**
   - **Full Mask**: Replaces sensitive entities with `[REDACTED]`.
   - **Partial Mask**: Category-specific contextual masking (`r***@example.com`, `XXXXXX3210` / `+91 XXXXXX3210`, `XXXX-XXXX-XXXX-0366`, `XXXX XXXX 0123`, `XXXXXXXX4F`, `XXX.XXX.1.10`).
   - **Consistent Pseudonymization**: Assigns stable session-scoped placeholders (`USER_01`, `PHONE_01`, `PAN_01`, `AADHAAR_01`, `CARD_01`, `IP_01`) so repeated values match identically while distinct values receive sequential IDs. Mappings stay in browser memory only.

4. **Live 50/50 Side-by-Side DiffView (`src/components/DiffView.tsx`)**
   - Safe React JSX rendering (never uses `dangerouslySetInnerHTML`).
   - Category-colored highlights and badges, synchronized scrolling, and privacy-first hover inspector (raw PII hidden in tooltips by default).

5. **TXT / CSV Import & Export (`src/utils/csvProcessor.ts`, `src/utils/fileProcessor.ts`)**
   - Browser-native `FileReader` processing for `.txt` and `.csv`.
   - RFC-4180 CSV state-machine parser handling quoted commas, escaped `""` quotes, multiline cells, empty cells, uneven rows, and Unicode/emojis.
   - 5 MB large-file warning with Proceed/Cancel confirmation.
   - Downloads `sanitized_document.txt`, `sanitized_document.csv`, `privacyguard_audit_YYYYMMDD_HHMMSS.json`, and Prompt Log TXT/JSON exports via `Blob` + `URL.createObjectURL`.

6. **Prompt Log & Privacy Audit System (`src/components/PromptLog.tsx`, `src/components/AuditPanel.tsx`)**
   - Chronological rule-based Prompt Log and Audit Log containing zero raw PII.
   - Pseudonymization mapping export is **disabled by default** and gated behind an explicit re-identification risk confirmation modal.

---

## Technology Stack

- **React 18** + **Vite 6** + **TypeScript 5 (strict)**
- **Tailwind CSS 3** (Cyber-Sec dark theme)
- **Zustand 5** (state management)
- **Framer Motion** (animations respecting reduced-motion preferences)
- **Lucide React** (icons)
- **Vitest** + **React Testing Library** + **jsdom**

---

## Project Structure

```text
src/
├── components/
│   ├── AnalyticsDashboard.tsx
│   ├── AuditPanel.tsx
│   ├── DiffView.tsx
│   ├── DocumentIdentifier.tsx
│   ├── ErrorBoundary.tsx
│   ├── ExportBar.tsx
│   ├── Header.tsx
│   ├── InputWorkspace.tsx
│   ├── PromptLog.tsx
│   ├── RedactionModeSelector.tsx
│   ├── SettingsPanel.tsx
│   └── StatusOverviewBar.tsx
├── store/
│   └── useSanitizerStore.ts
├── test/
│   ├── App.test.tsx
│   ├── documentIdentifier.test.ts
│   ├── fileAndCsv.test.ts
│   ├── piiDetector.test.ts
│   ├── redactionEngine.test.ts
│   ├── security.test.tsx
│   └── setup.ts
├── types/
│   └── privacy.ts
├── utils/
│   ├── auditLogger.ts
│   ├── categoryTheme.ts
│   ├── csvProcessor.ts
│   ├── documentIdentifier.ts
│   ├── fileProcessor.ts
│   ├── piiDetector.ts
│   ├── redactionEngine.ts
│   ├── sampleData.ts
│   └── validators.ts
├── App.tsx
├── index.css
└── main.tsx
```

---

## Installation & Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run automated test suite
npm run test

# TypeScript check
npx tsc --noEmit

# Production build
npm run build
```

---

## Privacy Architecture & Known Limitations

- **Client-Side Only**: All text analysis, document classification, Luhn checks, CSV parsing, and redaction occur in browser memory using native JavaScript, `FileReader`, `Blob`, and the Clipboard API. No document content is transmitted to external servers.
- **Zero Persistent PII Storage**: Pseudonym mappings are held in volatile Zustand memory only and cleared on reset/clear/reload — never written to `localStorage`, `sessionStorage`, or `IndexedDB`.
- **Validation vs. Official Verification**: Format checks (PAN, Aadhaar-like 12 digits, email syntax, IPv4 octets) and checksums (Luhn Mod-10) validate structural patterns only and do not verify official identity registration, active card status, or medical diagnoses.
- **Pseudonymization Notice**: Pseudonymized output is not anonymous if paired with a re-identification lookup table.
- **Offline Support**: PrivacyGuard processes data locally in the browser once loaded, though a Service Worker for full offline PWA caching is not configured.

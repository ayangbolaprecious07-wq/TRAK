# InternHub — Your Complete Internship Companion

InternHub is a production-oriented, offline-first Progressive Web Application (PWA) for SIWES and internship students, built with React, TypeScript, Tailwind CSS v4, Vite, Supabase, Dexie.js, Workbox, jsPDF, and Google Gemini AI.

---

## 1. Architecture & Offline Synchronization Strategy

- **Local-First Persistence (Dexie.js / IndexedDB):** Every student record (`profiles`, `internship_information`, `logbook_entries`, `attendance_records`, `tasks`, `reports`, `supervisors`, `notifications`, `user_preferences`, and explicitly cached document blobs) is stored in IndexedDB scoped to `user_id`.
- **Account Isolation:** `enforceUserIsolation(activeUserId)` purges records belonging to any other user before hydration, and `clearUserLocalData()` wipes local student data on logout.
- **Sync Queue & Exponential Backoff:** Offline writes update IndexedDB immediately and enqueue `upsert` or `delete` operations in `sync_queue`. When connectivity returns, `processSyncQueue()` replays mutations with exponential backoff.
- **Conflict Resolution:** Each record carries a monotonic `version` integer. Before pushing an `upsert`, `syncService.ts` checks the remote `version`. If another device incremented the remote `version` past `base_version`, the change is saved into `sync_conflicts` rather than silently overwriting either version. Students resolve conflicts in **Profile → Data Backup & Sync**.
- **Workbox Service Worker:** Caches only the static application shell (`js`, `css`, `html`, `svg`). All Supabase REST, Auth, Storage, and Edge Function routes use `NetworkOnly` so private authenticated payloads are never placed in shared browser CacheStorage.

---

## 2. Database Schema Relationships

All student-owned tables reference `auth.users(id) ON DELETE CASCADE`:
- `profiles` (1:1 with `auth.users`)
- `internship_information` (1:1 with `auth.users`, constraint `end_date >= start_date`)
- `supervisors` (1:N with `auth.users`, Industrial & School contact cards)
- `logbook_entries` (1:N with `auth.users`, unique `(user_id, entry_date)`)
- `attendance_records` (1:N with `auth.users`, unique `(user_id, attendance_date)`)
- `tasks` (1:N with `auth.users`)
- `reports` (1:N with `auth.users`, editable `draft`/`ready` states)
- `documents` (1:N with `auth.users`, PDF and image MIME types only)
- `notifications` (1:N with `auth.users`)
- `user_preferences` (1:1 with `auth.users`)
- `ai_usage_logs` (1:N with `auth.users`, Edge Function rate-limit audit log)

---

## 3. Prerequisites & Local Installation

1. **Node.js `>= 20.19.0`** and npm.
2. **Supabase CLI** (`npm install -g supabase` or `npx supabase`).
3. **A Supabase Project** and a **Google Gemini API Key**.

```bash
git clone <your-repo-url> internhub
cd internhub
npm install
cp .env.example .env
# Installation and run guide

This project combines:

- **Multiview Calendar** — React + Vite (source in `src/`), production build in `var/www/html/wbdottolive.com/tools/multiview/`, API in PHP + SQLite.
- **R&C Apps portal** — static landing in `var/www/html/wbdottolive.com/tools/index.html` (AIRDESC, Multiview, AXAG).
- **Legacy Next.js / Prisma** — still in the repo for reference; **production uses the Vite + PHP stack**, not Node on the server.

Repository: **https://github.com/jvillegas1/multiview_calendar.git**

---

## 1. Prerequisites

### For local development (Multiview UI + API)

| Requirement | Version | Used for |
|-------------|---------|----------|
| **Git** | any recent | clone the repo |
| **Node.js** | 20.x or 22.x LTS recommended (24 works with dev API) | `npm install`, Vite, `scripts/dev-api.mjs` |
| **npm** | comes with Node | install dependencies, build |

**Optional (closer to production):**

| Requirement | Used for |
|-------------|----------|
| **PHP** 7.4+ with `pdo_sqlite` | `npm run php:dev`, full `tools/` bundle (AIRDESC, portal, Multiview PHP API) |

### For production server

| Requirement | Used for |
|-------------|----------|
| **Apache** or nginx + PHP-FPM | serve HTML/CSS/JS and run PHP |
| **PHP** with **SQLite** (`pdo_sqlite`) | Multiview API, AIRDESC, AXAG backends |
| **Node.js** | **Not required** on the server (only to build on a dev machine, unless you commit pre-built `multiview/assets/`) |

---

## 2. Clone the repository

```bash
git clone https://github.com/jvillegas1/multiview_calendar.git
cd multiview_calendar
```

On Windows (PowerShell):

```powershell
git clone https://github.com/jvillegas1/multiview_calendar.git
Set-Location multiview_calendar
```

---

## 3. Install dependencies

From the **repository root** (where `package.json` lives):

```bash
npm install
```

This installs React, Vite, TypeScript, and build tooling. It does **not** install PHP.

---

## 4. Configure secrets (not in Git)

These files are **gitignored** and must be created on each machine.

### 4.1 Airtable (AIRDESC — `api_get.php` / `api_patch.php`)

Only needed if you use **AIRDESC** (`tools/airdesc.html`).

```bash
# Linux / macOS — from repo root
cp var/www/html/wbdottolive.com/tools/config.airtable.example.php \
   var/www/html/wbdottolive.com/tools/config.airtable.php
```

```powershell
# Windows — from repo root
Copy-Item var\www\html\wbdottolive.com\tools\config.airtable.example.php `
          var\www\html\wbdottolive.com\tools\config.airtable.php
```

Edit `config.airtable.php` and set your real `airtable_token`.

Alternative: set environment variable `AIRTABLE_TOKEN` if you wire PHP to read it (the example file uses a PHP array; production servers often use the copied file only).

### 4.2 Multiview SQLite database

No manual setup for an empty app. On first API request, PHP (or the Node dev API) creates:

`var/www/html/wbdottolive.com/tools/multiview/data/multiview.db`

Ensure the `data/` directory is **writable** by the web server user.

### 4.3 `.env` (optional)

If you add local env files later, keep them out of git (already in `.gitignore`). The current Multiview Vite app does not require `.env` for basic use.

---

## 5. Run locally — Multiview only (recommended for dev)

You need **two processes**: API + Vite frontend.

### Terminal 1 — API (Node + SQLite, no PHP)

```bash
npm run dev:api
```

- Listens on **http://localhost:8080**
- API URL: `http://localhost:8080/api/index.php?resource=matchdays`
- Uses built-in Node `sqlite` and the same schema as PHP (`tools/multiview/api/schema.sql`)

> **Note:** On Node 24 you may see an experimental SQLite warning; that is expected.

### Terminal 2 — Frontend (Vite)

```bash
npm run dev
```

- Default: **http://localhost:5173**
- Vite proxies `/api` to port 8080 (see `vite.config.ts`)

Open **http://localhost:5173** in the browser.

### Windows shortcut

Double-click or run:

```powershell
.\start-dev.bat
```

This opens two command windows (`dev:api` and `dev`).

---

## 6. Run locally — Multiview with PHP (production-like)

Requires `php` on your PATH.

### Terminal 1 — PHP built-in server (Multiview docroot only)

```bash
npm run php:dev
```

Equivalent:

```bash
php -S localhost:8080 -t var/www/html/wbdottolive.com/tools/multiview
```

### Terminal 2 — Vite

```bash
npm run dev
```

Open **http://localhost:5173** (proxy to PHP on 8080).

---

## 7. Build Multiview for deployment

After changing code under `src/`:

```bash
npm run build
```

Output is written to:

```
var/www/html/wbdottolive.com/tools/multiview/
  index.html
  assets/          # hashed JS/CSS
  api/             # unchanged unless you edit PHP
  data/            # SQLite (runtime)
```

The repo may already contain a committed build in `multiview/assets/`. Run `npm run build` after UI changes before copying to the server.

### Preview production build locally

```bash
npm run dev:api    # or php:dev on 8080
npm run preview    # usually http://localhost:4173
```

---

## 8. Run the full R&C portal locally

The portal and legacy apps live under:

`var/www/html/wbdottolive.com/tools/`

Serve the whole `tools` folder with HTTP (opening `index.html` as `file://` will **not** work for modules/API).

### With PHP

```bash
php -S localhost:9000 -t var/www/html/wbdottolive.com/tools
```

Open:

- Portal: **http://localhost:9000/**
- Multiview: **http://localhost:9000/multiview/index.html**
- AIRDESC: **http://localhost:9000/airdesc.html** (needs `config.airtable.php`)
- AXAG: **http://localhost:9000/MEC.html**

For Multiview on this setup, the built app calls `./api/index.php` relative to `multiview/` — PHP must execute files in `multiview/api/`.

---

## 9. Deploy to Apache (production)

1. On your dev machine: `npm run build` (if UI changed).
2. Copy to the server document root, for example:

   ```
   /var/www/html/wbdottolive.com/tools/
   ```

   Include: `index.html`, `airdesc.html`, `MEC.html`, `MMC.html`, `assets/`, `images/`, `multiview/` (with `api/`, `assets/`, `index.html`), PHP files at tools root.

3. On the server:

   ```bash
   sudo chown -R www-data:www-data /var/www/html/.../tools/multiview/data
   sudo chmod 775 /var/www/html/.../tools/multiview/data
   ```

4. Create `config.airtable.php` on the server (AIRDESC only).

5. Verify PHP SQLite:

   ```bash
   php -m | grep -i sqlite
   ```

6. Test:

   - `https://your-domain/tools/multiview/api/index.php?resource=matchdays` → JSON
   - `https://your-domain/tools/multiview/index.html` → UI

**Do not** deploy `node_modules/`, `.next/`, `src/` unless you build on the server (unusual).

---

## 10. Project layout (quick reference)

```
multiview_calendar/
├── src/                    # Multiview React source (edit here)
├── scripts/dev-api.mjs     # Local API without PHP
├── package.json
├── vite.config.ts
├── app/, components/, prisma/   # Legacy Next.js / Prisma (optional)
└── var/www/html/wbdottolive.com/tools/
    ├── index.html          # Portal landing
    ├── airdesc.html, MEC.html, MMC.html
    ├── api_get.php, api_patch.php
    ├── config.airtable.example.php
    ├── config.airtable.php   # local only — create from example
    ├── images/
    └── multiview/
        ├── index.html      # Built SPA entry
        ├── assets/         # Built JS/CSS
        ├── api/              # PHP API
        └── data/             # multiview.db (created at runtime)
```

---

## 11. npm scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `vite` | Dev UI with hot reload |
| `dev:api` | `node scripts/dev-api.mjs` | Local Multiview API on :8080 |
| `build` | `vite build` | Compile to `tools/multiview/` |
| `preview` | `vite preview` | Serve production build |
| `php:dev` | PHP server on multiview folder | PHP API on :8080 |

---

## 12. Troubleshooting

### "Failed to load" in Multiview (localhost:5173)

- Start `npm run dev:api` (or PHP on 8080) **before** using the UI.
- Check: `http://localhost:8080/api/index.php?resource=matchdays`

### Port already in use

- Vite tries 5174, 5175, … if 5173 is busy.
- Only one `dev:api` on 8080; stop extra Node processes.

### Opening `multiview/index.html` via file explorer fails

- Browsers block modules and API on `file://`. Always use `http://` (Vite, PHP, or Apache).

### AIRDESC returns 500 / token error

- Create and fill `config.airtable.php` from the example file.

### Multiview saves nothing on server

- Check `multiview/data/` permissions.
- Check Apache/PHP error log.

### `php` not found (Windows)

- Install PHP (XAMPP, Laragon, or windows.php.net) and add `php.exe` to PATH, **or** use only `npm run dev:api` for Multiview dev.

### Git clone missing images

- Images are in the repo under `tools/images/`. If something is missing, restore from backup or replace assets in that folder.

---

## 13. Minimal checklist — new computer

- [ ] Install Git and Node.js LTS
- [ ] `git clone` + `cd multiview_calendar`
- [ ] `npm install`
- [ ] (Optional) Copy `config.airtable.php` for AIRDESC
- [ ] Terminal 1: `npm run dev:api`
- [ ] Terminal 2: `npm run dev`
- [ ] Open http://localhost:5173
- [ ] Before server deploy: `npm run build` and copy `tools/` to Apache

For questions about the original Next.js stack, see `app/`, `prisma/`, and `lib/actions.ts`; new work should target `src/` and `tools/multiview/api/`.
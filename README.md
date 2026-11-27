# Multiview Calendar & R&C Apps

Broadcast multiview scheduling tool and related R&C web apps (AIRDESC, AXAG), deployable as a static + PHP bundle under Apache.

**Repository:** https://github.com/jvillegas1/multiview_calendar

## Quick start (development)

```bash
git clone https://github.com/jvillegas1/multiview_calendar.git
cd multiview_calendar
npm install
```

In two terminals:

```bash
npm run dev:api   # API on http://localhost:8080
npm run dev       # UI on http://localhost:5173
```

## Full documentation

Step-by-step setup on a new machine, production deploy, PHP/Airtable config, and troubleshooting:

**[INSTALL.md](./INSTALL.md)**

## Stack

| Layer | Technology |
|-------|------------|
| Multiview UI (dev) | React 18, Vite, TypeScript |
| Multiview API (prod) | PHP + SQLite in `tools/multiview/api/` |
| Multiview API (local dev) | Node (`scripts/dev-api.mjs`) |
| Portal & legacy apps | HTML + PHP in `var/www/html/wbdottolive.com/tools/` |
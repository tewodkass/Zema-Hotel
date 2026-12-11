# ZEMA (ዜማ) — Hotel Management System
*Stay Smart • Manage Better*

A full-stack, multi-branch **Hotel Management System & Customer Booking Portal** built for **ZEMA Hotel**.

## Tech Stack
- **Backend:** Python, Django, Django REST Framework, SimpleJWT, drf-spectacular (OpenAPI)
- **Database:** PostgreSQL 19 (with automatic SQLite fallback if PostgreSQL env vars are not set)
- **Frontend:** React, TypeScript, Vite, Tailwind CSS

## Project Structure
```
zema-hotel/
├── backend/
│   ├── zema_core/          # Django settings, root URLs, WSGI/ASGI
│   ├── apps/
│   │   ├── accounts/       # Users, RBAC roles, JWT auth, employee management
│   │   ├── hotel/          # Hotel profile, branches, room types, rooms, guests, reservations
│   │   ├── billing/        # Invoices, taxes, payments
│   │   ├── operations/     # Housekeeping, restaurant POS & charge-to-room, inventory, expenses
│   │   └── reports/        # Financial & occupancy dashboards
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── public/zema-logo.png
    └── src/
        ├── pages/          # Customer Booking Portal + Staff Management Dashboard
        ├── components/     # Shared ZEMA Navy & Gold UI components
        └── lib/            # API client, auth context, types
```

## Quick Start

### 1. Backend
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_zema
.\.venv\Scripts\python.exe manage.py runserver
```
To use PostgreSQL 19, copy `backend/.env.example` to `backend/.env` and set `DB_ENGINE=postgres` with your PostgreSQL credentials.

### 2. Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

## Demo Accounts (after `seed_zema`)
- **Owner / HQ Admin:** `owner@zema.et` / `Zema@2026`
- **Branch Manager (Bole):** `manager.bole@zema.et` / `Zema@2026`
- **Receptionist (Bole):** `reception.bole@zema.et` / `Zema@2026`
- **Customer Portal Guest:** `guest@zema.et` / `Zema@2026`

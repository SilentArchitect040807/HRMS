# Spicart HRMS

Human Resource Management System — team development repository.

## Frontend

The Version 28 frontend is in [`frontend/`](frontend/), with separate Employee, Manager and HR dashboards, reusable components, attendance scanning, leave and request workflows, payroll previews and reports.

### Run locally

Requires Node.js 20.19+ (or a compatible newer release) and npm.

```bash
git clone https://github.com/SilentArchitect040807/HRMS.git
cd HRMS/frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

```bash
npm run build
npm test
```

See [frontend documentation](frontend/README.md), the [screen map](frontend/docs/SCREEN_MAP.md), and the [proposed API contract](frontend/docs/API_CONTRACT.md).

## Team development

- `frontend/`: React, JavaScript, SCSS, Recharts.
- `backend/`: planned Python/FastAPI and SQLAlchemy implementation.
- `database/`: planned PostgreSQL schema and migrations.

The frontend is a demonstration using sample data and browser storage. Real authentication, authorization, server-side attendance validation and persistent database integration are pending. Do not enter real employee or payroll data into the demo. Keep credentials and private configuration out of Git.

The original Version 28 prototype is preserved under `frontend/reference/version-28/`.

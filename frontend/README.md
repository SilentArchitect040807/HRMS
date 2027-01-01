# Spicart HRMS — Frontend handoff

Complete frontend source package derived from the published **Version 28** HRMS prototype. This package keeps the existing dark/cyan company theme and all three portal workflows.

## Start the React project

Prerequisites: Node.js 20.19+ (or 22.12+/24), npm, and a modern browser.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).
Use the portal selector to preview Employee, Manager and HR independently.
For a production build and automated tests:

```bash
npm run build
npm test
npm run preview
```

The build is in dist/. A verified compiled build is also included in the ZIP for quick preview (run python -m http.server 8080 --directory dist and open http://localhost:8080). The source ZIP does not include node_modules; npm ci installs the exact locked dependencies. For camera testing on a phone, run behind trusted HTTPS and grant camera access. Ordinary LAN HTTP is not a secure camera context.

## Files

```text
index.html
package.json
package-lock.json
vite.config.js
.env.example
.gitignore
public/
  spicarts-logo.png
src/
  main.jsx
  dashboards/
    EmployeeDashboard.jsx
    ManagerDashboard.jsx
    HRDashboard.jsx
  components/
    PortalLayout.jsx
    DashboardSections.jsx
    render-bridge.jsx
    ReportChart.jsx
  features/
    attendance/
      attendance-policy.js
      barcode.js
    payroll/
      payslip-pdf.js
  services/
    api-client.js
  styles/
    main.scss
    portal.css
  portal-runtime.js
docs/
  SCREEN_MAP.md
  API_CONTRACT.md
tests/
  attendance.test.js
  portal-smoke.test.js
  payslip.test.js
reference/version-28/
  index.html
  app-v28.js
  styles-v28.css
  attendance-policy.js
  barcode.js
  spicarts-logo.png
```

### Which files should I edit?
The three dashboards are deliberately separated. Shared React components are in components/. Other feature screens and their workflow/event/state logic remain in portal-runtime.js. This is an incremental React/Vite migration, not a full rewrite of every screen as individual native JSX components. Dashboard layouts and navigation are React components, while their existing card markup and most non-dashboard screens are retained by the compatibility renderer. Original CSS is preserved and imported through SCSS; Recharts renders the HR distribution chart. The unchanged reference is included to compare behavior and migrate more screen templates into components later.

**Original v28 fallback:** if you want to run the exact previous vanilla HTML/CSS/JavaScript implementation independently, run:
```bash
cd reference/version-28
python -m http.server 8080
```
Open http://localhost:8080.

## Before production
All interactions use illustrative data and local browser storage. Role switching is a preview feature, not real authentication. Different browsers/devices do not share attendance records. The demo barcode is not a secure server-issued token. The FastAPI and PostgreSQL services have not been built or connected in this frontend package. See docs/API_CONTRACT.md for the proposed integration plan and privacy/security requirements. Do not enter real employee or payroll data into the demo.

For repository collaboration, commit this directory on your chosen repository, retain the lockfile, and invite teammates using the repository's access controls. Do not commit private .env files, node_modules, or actual employee data.

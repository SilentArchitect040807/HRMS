# Screen and source ownership

The original v28 demo is preserved verbatim under reference/version-28. The React migration uses that same behavior and a fixed dark Spicarts theme.

| Area | React/source location |
|---|---|
| Employee overview (personal attendance, announcements, leave balance, task progress, learning and performance) | src/dashboards/EmployeeDashboard.jsx |
| Manager overview (personal attendance, team metrics, approvals, requests, deadlines, performance) | src/dashboards/ManagerDashboard.jsx |
| HR overview (personal attendance, organization metrics, payroll, lifecycle, announcements) | src/dashboards/HRDashboard.jsx |
| Responsive sidebar, role-switcher, top navigation, authentication layout | src/components/PortalLayout.jsx |
| Route rendering and chart mounting | src/components/render-bridge.jsx |
| React dashboard template compatibility layer | src/components/DashboardSections.jsx |
| Recharts report distribution | src/components/ReportChart.jsx |
| Attendance policy (IST event/approval classification) | src/features/attendance/attendance-policy.js |
| Code 128 generation, validation and decoder | src/features/attendance/barcode.js |
| Demonstration PDF payslip generator | src/features/payroll/payslip-pdf.js |
| Existing feature screens + app state/events/storage, camera, reports, requests, approvals, forms | src/portal-runtime.js |
| Original stylesheet and SCSS entry | src/styles/portal.css and src/styles/main.scss |
| Proposed API integration | src/services/api-client.js |
| Brand asset | public/spicarts-logo.png |

## Navigation and modules per portal

**Employee**: Overview (My Tasks with progress update, announcements/events, holiday calendar link, learning snapshot); Attendance (display/scanner/calendar, correction requests and overtime details); Apply Leave (including short leave); My Leave Requests; Requests (hardware/software, reimbursements, feedback, resignation); Learning & Courses; My Performance; Salary & Payslips (preview/PDF); Documents & Policies; Employee Directory; Settings and Sign Out via profile menu.

**Manager**: Overview (personal attendance, team announcements, deadlines, workload, pending approvals); My Attendance; My Team; Leave Approvals (including short leave and half-day approvals); Requests (including overtime, equipment/software decisions); Task Management (assign tasks, review progress); Performance (goals and reviews); Reports (team-scoped CSV); Settings and Sign Out via profile menu.

**HR**: Overview (personal attendance, organization overview, announcements/events, payroll/lifecycle); My Attendance; Employees (onboarding, offboarding, assignments); Add Employee; Attendance Management; Payroll & Payslips; Recruitment; Documents & Policies; Holiday Calendar; Learning & Development; Reports & Analytics (filter by selected report/period, Recharts distribution, CSV); Audit Logs; Settings and Sign Out via profile menu.

Personal attendance is enabled for all three roles. The v28 browser-side workflow uses morning 10:55–11:05 IST, afternoon check-in 1:55–7:00 PM, checkout from 1:55 PM, half-day checkout with prior approval, full day from 6 PM for morning arrivals, and short-leave exceptions. An afternoon arrival remains half-day. Scanner timeout 15 seconds; code expiry 60 seconds. See code and tests for exact behavior.

## Team allocation
- Frontend: React JSX, styles, accessibility, responsive interactions, API adapters.
- Backend: FastAPI models/endpoints, authenticated access, business logic, authoritative attendance and approval decisions, protected downloads.
- Database: PostgreSQL schema, SQLAlchemy mappings with backend developer, migrations, data integrity, backups, transactions and concurrency.

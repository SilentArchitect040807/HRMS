# Proposed frontend → FastAPI → PostgreSQL mapping
The React application is a runnable UI prototype, not a live HRMS. The following endpoints and SQLAlchemy/PostgreSQL schemas are **proposals** for the backend and database teammates to review. Implement the backend and agree request/response schemas before replacing browser storage. Never let the frontend connect directly to PostgreSQL or trust role selections, client clocks, hidden controls, or supplied employee IDs for authorization.

| UI module | Proposed API | Database entities |
|---|---|---|
| Authentication, splash, sign-in, sign-up, role routing | POST /auth/login; POST /auth/logout; GET /auth/me; POST /auth/register (authorized onboarding) | users, employee, roles, user_roles, sessions |
| Profile and directory | GET/PATCH /employees/me; GET /employees | employees, departments, designations, reporting_assignments |
| Personal dashboard (all roles) | GET /dashboards/me | authorized aggregations across modules |
| Dynamic barcode display | POST /attendance/tokens | attendance_tokens (hash, scope, issued_at, expires_at) |
| Attendance scanner | POST /attendance/scan | attendance_events, attendance_daily, work_schedules |
| Attendance calendar, overtime and correction | GET /attendance/me?month=YYYY-MM; POST /attendance/regularizations; GET /attendance/overtime/me | attendance_daily, attendance_events, regularization_requests, overtime_requests |
| Leave/short leave/half-day checkout | POST /leaves; GET /leaves/me; POST /attendance/half-day-requests; GET /leave-balances/me | leave_types, leave_policies, leave_balances, leave_requests, attendance_approvals |
| Manager leave and attendance approvals | GET /manager/approvals; PATCH /leaves/:id/decision; PATCH /attendance/approvals/:id | reporting_assignments, leave_requests, attendance_approvals, audit_events |
| Hardware/software, expenses, feedback, resignation and other requests | POST /requests (multipart if attached); GET /requests/me; GET /manager/requests; PATCH /requests/:id/decision | employee_requests, request_attachments, request_history |
| Employee tasks and manager assignments | GET /tasks/me; POST /tasks; PATCH /tasks/:id/progress; GET /manager/tasks | tasks, task_assignments, task_updates |
| Learning and development | GET /courses; POST /course-enrollments; PATCH /enrollments/:id/progress | courses, enrollments, course_progress |
| Goals and reviews | GET /performance/me; POST /goals; PATCH /reviews/:id/publish | goals, performance_reviews |
| Salary and payslips | GET /payroll/me?period=YYYY-MM; GET /payslips/:id/download | salary_structures, payroll_runs, payroll_items, payslips |
| Company announcements and events | GET /announcements; POST /announcements (authorized publisher) | announcements, events, audience_rules |
| Holidays and policies | GET /holidays; GET /policies; POST /hr/holidays; POST /hr/policies | holidays, policies, policy_versions |
| Documents | GET /documents/me; GET /documents/:id/download; POST /hr/documents | documents, document_audiences |
| Manager team | GET /manager/team; GET /manager/team/attendance; GET /manager/reports?type=... | employees, reporting_assignments, attendance and reporting views |
| HR employee lifecycle | POST /hr/employees; PATCH /hr/employees/:id; POST /hr/lifecycle | employees, employment_history, onboarding_tasks, offboarding_tasks |
| HR organization attendance | GET /hr/attendance; GET /hr/attendance/reports | attendance_daily, attendance_events, approved corrections |
| HR payroll administration | POST /hr/payroll/calculate; POST /hr/payroll/:id/publish | salary_structures, payroll_runs, payroll_items, payslips |
| HR recruitment | GET/POST /hr/jobs; PATCH /hr/applications/:id | jobs, candidates, applications |
| HR reporting and audits | GET /hr/reports?type=...&month=...; GET /hr/audit | scoped reports and audit_events |

## Attendance integration
1. The authenticated display requests a short-lived random server-issued token. React encodes it into the barcode and displays its remaining 60 seconds.
2. The employee, manager or HR user scans on a second authenticated device. The camera closes on valid recognition or the scanner timeout, just as in the prototype.
3. FastAPI checks token validity, scope, expiry, account identity, server IST time, work mode, attendance history and required approval. It determines check-in or checkout from the record, not the barcode event supplied by the browser.
4. Use a database transaction and uniqueness/idempotency constraints to prevent repeated scans and race conditions. Do not globally consume a shared office code after the first employee scans it. Distinguish per-user usage.
5. Return the saved timestamps/status; the frontend refreshes all personal calendars and authorized team/organization views.
6. Keep authorization and approvals server-side. Manager-only hardware/software approvals; HR attendance approvals follow the company's designated approver policy, with no self-approval.

The current v28 demo's barcode is a predictable time/mode code rather than a cryptographically protected token, and its records are local to each browser/device. This is intentionally not a fraud-proof attendance system. Server-generated tokens, authenticated devices and an approved on-site/remote verification policy are required for live use.

## Security and implementation notes
- Store password hashes (not passwords) in the backend. Never put credentials, signing keys or database connection strings in a Vite environment file.
- Configure session/token authentication, CSRF protections if using cookies, HTTPS and restricted CORS. Test authorization at the API, not only the UI.
- Use protected storage for proof images, employee documents and payslips. Validate upload size, extension and content.
- Use employee primary keys and foreign keys, effective assignment history, money-safe numeric data types, timezone-aware UTC event timestamps with IST business rules.
- The API helper in src/services/api-client.js is a proposed starting point, not connected to the demo screens.

# CampusCare — Local Complaint Management Application

CampusCare is an offline web application for submitting, assigning, and resolving university facility complaints. It uses Node.js built-in modules and a JSON data file; no external package or cloud service is required.

## Start the application

1. Use Node.js 18 or newer.
2. Open a terminal in the project directory.
3. Run `npm start`.
4. Visit `http://localhost:3000`.

The server can also be started directly with:

```text
node backend/application-server.js
```

## Accounts

| Role | Email | Password |
|---|---|---|
| Administrator | Adminpanel@gmail.com | Admin123 |

Students register from the sign-in page. The server stores only submitted student complaints.

## Project layout

- `frontend/` — unchanged browser interface, styles, and scripts
- `backend/application-server.js` — HTTP server and static-file delivery
- `backend/api-handler.js` — authentication and complaint API operations
- `backend/storage.js` — JSON storage and identifier helpers
- `database/campus-data.json` — users, complaints, and status history
- `report/project-report.html` — printable project report
- `report/CampusCare_Project_Report.pdf` — exported PDF report

## API summary

| Method | Route | Access |
|---|---|---|
| POST | `/api/register` | Public |
| POST | `/api/login` | Public |
| POST | `/api/logout` | Session |
| GET | `/api/complaints` | Student or administrator |
| POST | `/api/complaints` | Student |
| PATCH | `/api/complaints/:id` | Administrator |

## Data behavior

Data changes are written immediately to `database/campus-data.json`. Passwords are stored as SHA-256 hashes. Students cannot retrieve or modify another student's complaints, and administrator operations require the administrator role.

## Resetting demo data

Stop the server, delete `database/campus-data.json`, and start the server again. The application recreates the default administrator account and an empty complaint set.

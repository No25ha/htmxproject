# Work Tracker — htmx + Alpine + Strapi

A small work-tracking app where a company owner invites people (team leaders and
employees), and each person logs the tasks they worked on with start/end times.

The frontend is fully separate from the backend. **Strapi returns HTML fragments**
(not JSON), and the frontend swaps them in with **htmx**. No login — access is by
role screen or a personal token link.

## Structure

```
.
├── frontend/          Separate static frontend (port 5500)
│   ├── index.html         Role picker
│   ├── owner.html         Owner screen
│   ├── team-leader.html   Team leader screen
│   ├── employee.html      Employee screen
│   ├── member.html        Personal token link screen
│   ├── styles.css
│   ├── common.js          Points htmx at the Strapi backend
│   └── server.js          Tiny static server
│
└── backend/           Strapi (port 1337) — returns HTML fragments
    └── src/api/app/       Custom API: routes, controller, html service
```

## How the two connect

1. A frontend page has `hx-get="/api/app/fragments/owner"`.
2. `frontend/common.js` rewrites `/api/...` to `http://localhost:1337/api/...`.
3. Strapi's `app` controller sets `ctx.type = 'text/html'` and returns an HTML string.
4. htmx swaps that HTML into the page.

CORS in `backend/config/middlewares.js` allows the frontend origin.

## Run it (two terminals)

**Backend:**
```bash
cd backend
npm install
npm run develop
```
First run opens `http://localhost:1337/admin` to create an admin account.

**Frontend:**
```bash
cd frontend
node server.js
```

Then open **http://localhost:5500**.

## Notes

- No login — this is a small demo. Access is by role screen or personal token link.
- Demo data (one company, an owner, a team leader, two employees, a few tasks) is
  seeded automatically on first backend run.
- Not production-ready: token links are unguessable but unauthenticated.

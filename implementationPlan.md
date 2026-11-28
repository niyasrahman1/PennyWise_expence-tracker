# Personal Finance & Budget Tracker: Implementation Plan




---

## 0. Project Summary

Users log income and expenses, set monthly budgets per category, and see charts of where their money goes.

### MVP scope (build this)
- [ ] Register / login / logout (JWT)
- [ ] Transactions: add, edit, delete, filter
- [ ] Fixed list of default categories
- [ ] Monthly budget per category with a usage progress bar
- [ ] Dashboard: income / expense / balance cards and 3 charts
- [ ] Deployed live with a README

### Phase 2 (after the week, NOT now)
- Custom category management, recurring transactions, savings goals
- CSV export, email alerts, dark mode, PWA
- Refresh tokens (httpOnly cookies), tests (Jest + Supertest), CI

---

## 1. Tech Stack

| Layer | Tool | Why |
|---|---|---|
| Frontend | React (Vite) | Fast setup, industry standard |
| Styling | Tailwind CSS | Quick, clean UI |
| Routing | React Router | Multiple pages |
| HTTP | Axios | Interceptors to attach the token |
| Charts | Recharts | Beginner-friendly with React |
| Backend | Node.js + Express | MERN base |
| Database | MongoDB Atlas + Mongoose | Free cloud DB, schemas for clean data |
| Auth | JWT + bcryptjs | Standard basics |
| Deploy | Vercel + Render + Atlas | All have free tiers |

---

## 2. VS Code Setup (do this first, 20 minutes)

### Extensions to install
- [ ] **ES7+ React/Redux/React-Native snippets** (type `rafce` for a component)
- [ ] **Thunder Client** (test APIs inside VS Code)
- [ ] **MongoDB for VS Code** (browse your Atlas data)
- [ ] **Tailwind CSS IntelliSense**
- [ ] **Prettier - Code formatter**
- [ ] **ESLint**
- [ ] **GitLens**
- [ ] **DotENV** (syntax colors for `.env`)

### Workspace settings
Create `.vscode/settings.json` in the project root:




### Useful shortcuts
| Action | Shortcut |
|---|---|
| Open terminal | `` Ctrl+` `` |
| Split terminal (run server and client together) | `Ctrl+Shift+5` |
| Quick open file | `Ctrl+P` |
| Command palette | `Ctrl+Shift+P` |
| Multi-cursor | `Alt+Click` |

### Terminal layout (use this every day)
- Terminal 1: `cd server && npm run dev`
- Terminal 2: `cd client && npm run dev`
- Terminal 3: Git commands

---

## 3. Folder Structure

```
finance-tracker/
├── IMPLEMENTATION_PLAN.md
├── README.md
├── .vscode/
│   └── settings.json
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── transactionController.js
│   │   ├── budgetController.js
│   │   └── analyticsController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Transaction.js
│   │   └── Budget.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── transactionRoutes.js
│   │   ├── budgetRoutes.js
│   │   └── analyticsRoutes.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   └── categories.js
│   ├── .env
│   ├── .gitignore
│   └── server.js
└── client/
    └── src/
        ├── api/axios.js
        ├── context/AuthContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── TransactionForm.jsx
        │   ├── SummaryCards.jsx
        │   ├── CategoryPieChart.jsx
        │   ├── MonthlyBarChart.jsx
        │   └── BudgetProgress.jsx
        ├── pages/
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   ├── Dashboard.jsx
        │   ├── Transactions.jsx
        │   └── Budgets.jsx
        ├── App.jsx
        └── main.jsx
```

---

## 4. Database Design

**Rule #1: every document stores `user`, and every query filters by `req.user._id`.** Otherwise one user could see another user's money.

### User
```js
{ name, email (unique, lowercase), password (hashed, select:false), timestamps }
```

### Transaction
```js
{ user, type: "income" | "expense", category, amount (> 0), note, date, timestamps }
```

### Budget
```js
{ user, category, amount, month (1-12), year, timestamps }
// unique index on (user, category, month, year)
```

### Default categories (`utils/categories.js`)
```js
module.exports = {
  expense: ["Food", "Rent", "Travel", "Shopping", "Bills", "Health", "Entertainment", "Education", "Other"],
  income: ["Salary", "Freelance", "Gift", "Investment", "Other"],
};
```

---

## 5. API Endpoints

```
AUTH
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me                      (protected)

TRANSACTIONS                             (all protected)
GET    /api/transactions?from=&to=&category=&type=&page=&limit=
POST   /api/transactions
PUT    /api/transactions/:id
DELETE /api/transactions/:id

BUDGETS                                  (all protected)
GET    /api/budgets?month=&year=
POST   /api/budgets                      (create or update for category+month+year)
DELETE /api/budgets/:id

ANALYTICS                                (all protected)
GET    /api/analytics/summary?month=&year=
GET    /api/analytics/by-category?month=&year=
GET    /api/analytics/monthly-trend?year=
```

---

## 6. Day-by-Day Plan

### DAY 1: Setup and Backend Auth
**Goal:** register and login work, and `/me` is protected.

- [ ] Create `finance-tracker/` and run `git init`
- [ ] Create the `server/` folder, run `npm init -y`
- [ ] Install: `npm i express mongoose dotenv cors bcryptjs jsonwebtoken` and `npm i -D nodemon`
- [ ] Add scripts: `"dev": "nodemon server.js"`, `"start": "node server.js"`
- [ ] Create `.gitignore` (with `node_modules` and `.env`) **before the first commit**
- [ ] Create a MongoDB Atlas project and free M0 cluster
- [ ] Create a database user, and allow network access `0.0.0.0/0`
- [ ] Create `.env` with `PORT`, `MONGO_URI` (include the db name `financeTracker`), and `JWT_SECRET`
- [ ] Write `config/db.js`
- [ ] Write `models/User.js` (with the bcrypt `pre("save")` hook and `matchPassword`)
- [ ] Write `utils/generateToken.js`
- [ ] Write `controllers/authController.js` (register, login, getMe)
- [ ] Write `middleware/authMiddleware.js` (`protect`)
- [ ] Write `routes/authRoutes.js`
- [ ] Write `server.js` (`dotenv.config()` on line 1, `express.json()`, cors)
- [ ] Test in Thunder Client: register (201), duplicate register (409), login (200), wrong password (401), `/me` without token (401), `/me` with token (200)
- [ ] Check in Atlas that the password is hashed (`$2a$10$...`)
- [ ] Commit: `feat: setup server, MongoDB connection and JWT auth`

**Done when:** all 6 tests pass and `.env` is not on GitHub.

---

### DAY 2: Transactions API
**Goal:** full CRUD, and users can only see their own data.

- [ ] Create `utils/categories.js`
- [ ] Create `models/Transaction.js` (`amount` min 0.01, `type` enum, `date` default now)
- [ ] Add an index: `transactionSchema.index({ user: 1, date: -1 })`
- [ ] `POST /transactions`: validate type, amount, and that the category is in the allowed list
- [ ] `GET /transactions`: build the filter object from the query (`from`, `to`, `category`, `type`), always include `user: req.user._id`, sort by date descending, and add pagination
- [ ] `PUT /transactions/:id`: find with `{ _id, user }` so users can't edit others' data
- [ ] `DELETE /transactions/:id`: same ownership check
- [ ] Mount routes with `protect`: `app.use("/api/transactions", require(...))`
- [ ] Test: create 10+ transactions with different dates and categories
- [ ] Test: log in as a second user and confirm you cannot see or edit the first user's data
- [ ] Test: bad inputs (negative amount, missing type) return 400
- [ ] Commit: `feat: transactions CRUD with filters`

**Done when:** a second user sees an empty list, and cannot edit or delete the first user's records.

---

### DAY 3: Budgets and Analytics API
**Goal:** the backend is complete.

- [ ] Create `models/Budget.js` with the unique compound index on `(user, category, month, year)`
- [ ] `POST /budgets`: use `findOneAndUpdate` with `upsert: true` so it creates or updates
- [ ] `GET /budgets?month=&year=`
- [ ] `DELETE /budgets/:id`
- [ ] Analytics `summary`: aggregate `$match` (user, date range) then `$group` by `type` to get totals, and return `{ income, expense, balance }`
- [ ] Analytics `by-category`: `$match` expenses, `$group` by `$category` with `$sum`, then `$sort` descending
- [ ] Analytics `monthly-trend`: `$match` the year, `$group` by `{ month: { $month: "$date" }, type: "$type" }`, then reshape into 12 months
- [ ] Remember: `req.user._id` must be converted with `new mongoose.Types.ObjectId(...)` inside `$match`, because aggregation does not auto-cast
- [ ] Test: add known transactions and verify the numbers by hand
- [ ] Commit: `feat: budgets and analytics aggregation endpoints`

**Done when:** all analytics responses match your manual calculation.

---

### DAY 4: Frontend Setup and Auth Pages
**Goal:** log in from the browser and stay logged in after refresh.

- [ ] `npm create vite@latest client -- --template react`
- [ ] Install: `npm i react-router-dom axios recharts` and set up Tailwind (follow the current Tailwind + Vite guide)
- [ ] `api/axios.js`: set `baseURL` from `import.meta.env.VITE_API_URL`, and add a request interceptor that attaches `Authorization: Bearer <token>`
- [ ] Create `client/.env` with `VITE_API_URL=http://localhost:5000/api`
- [ ] `context/AuthContext.jsx`: state for `user` and `token`, plus `login`, `register`, `logout`, and a restore from localStorage on load
- [ ] `ProtectedRoute.jsx`: redirect to `/login` if there is no token
- [ ] `Login.jsx` and `Register.jsx`: controlled inputs, an error message, and a loading state
- [ ] `Navbar.jsx`: links and a logout button
- [ ] `App.jsx`: routes for `/login`, `/register`, `/` (Dashboard), `/transactions`, `/budgets`
- [ ] Commit: `feat: frontend setup and authentication`

**Done when:** register, log in, refresh the page, and you're still logged in. Logout clears everything.

---

### DAY 5: Transactions Page
**Goal:** manage transactions entirely from the UI.

- [ ] `Transactions.jsx`: fetch the list on load, and refetch when filters change
- [ ] Table on desktop, card list on mobile
- [ ] `TransactionForm.jsx` in a modal, working for both add and edit
- [ ] Delete button with a confirm step
- [ ] Filters: month, category, type
- [ ] Loading skeleton, empty state ("No transactions yet"), and error message
- [ ] Format amounts as ₹ using `toLocaleString("en-IN")`
- [ ] Commit: `feat: transactions page with CRUD and filters`

**Done when:** you can add, edit, delete, and filter without a page refresh.

---

### DAY 6: Dashboard and Budgets
**Goal:** the visual part that sells the project.

- [ ] `SummaryCards.jsx`: Income, Expense, Balance (from `/analytics/summary`)
- [ ] `CategoryPieChart.jsx`: Recharts `PieChart` (from `/analytics/by-category`)
- [ ] `MonthlyBarChart.jsx`: Recharts `BarChart` with income vs expense (from `/analytics/monthly-trend`)
- [ ] Month selector at the top of the dashboard
- [ ] `Budgets.jsx`: set a limit per category for the selected month
- [ ] `BudgetProgress.jsx`: spent / limit as a progress bar, green below 80%, yellow from 80%, red from 100%
- [ ] Recent transactions list (last 5)
- [ ] Dashboard refreshes after adding a transaction
- [ ] Commit: `feat: dashboard charts and budget tracking`

**Done when:** adding an expense updates the cards, charts, and budget bars.

---

### DAY 7: Polish, Deploy, Document
**Goal:** live and presentable.

**Polish**
- [ ] Test the layout at phone width in browser dev tools
- [ ] Add friendly error messages for failed requests
- [ ] Add a 401 handler that logs the user out when the token expires
- [ ] Add page titles and a favicon

**Deploy backend (Render)**
- [ ] Push to GitHub
- [ ] Render: New Web Service, set the root directory to `server`, build command `npm install`, start command `npm start`
- [ ] Add environment variables: `MONGO_URI`, `JWT_SECRET`, `PORT` is set by Render
- [ ] Confirm the API URL shows "Finance Tracker API is running"

**Deploy frontend (Vercel)**
- [ ] Import the repo, set the root directory to `client`
- [ ] Add `VITE_API_URL=https://your-render-url.onrender.com/api`
- [ ] Update CORS on the server to allow your Vercel URL: `cors({ origin: "https://your-app.vercel.app" })`
- [ ] Add `vercel.json` with a rewrite to `/index.html` so refreshing on `/transactions` doesn't give a 404

**Final checks**
- [ ] Register and log in on the live site
- [ ] Add transactions and see the charts update
- [ ] Note: the free Render tier sleeps after inactivity, so the first request may take about 30-60 seconds

**Documentation**
- [ ] Write `README.md`: description, features, tech stack, screenshots, live link, local setup steps, API list, and a "future improvements" section
- [ ] Record a 1-2 minute demo video or GIF
- [ ] Add the project to your resume and LinkedIn

---

## 7. Daily Routine

1. Read today's section (5 min)
2. Build in small pieces and test each one immediately
3. Commit with a clear message at the end of each working piece
4. Tick the boxes in this file
5. If stuck for more than 45 minutes, ask for help instead of losing the day

### If you fall behind
Cut in this order: bar chart, budget colors, pagination. **Never cut deployment.**

---

## 8. Git Workflow

```bash
git add .
git commit -m "feat: short clear message"
git push origin main
```

Commit prefixes: `feat:` new feature, `fix:` bug fix, `docs:` README, `style:` UI only, `refactor:` cleanup.

Before every commit, run `git status` and check that `.env` is not listed.

---

## 9. Common Mistakes Checklist

- [ ] Passwords hashed (never plain text)
- [ ] Every query filtered by `user`
- [ ] `.env` in `.gitignore` before the first commit
- [ ] Totals calculated in the backend (aggregation), not in React
- [ ] Input validated (no negative amounts, no missing fields)
- [ ] Loading, empty, and error states on every page
- [ ] CORS configured for the deployed frontend URL
- [ ] Environment variables set on Render and Vercel

---

## 10. Phase 2: Production-Level Upgrades

| Upgrade | Why |
|---|---|
| httpOnly cookie + refresh tokens | Safer than localStorage |
| Zod / express-validator | Proper input validation |
| Helmet + rate limiting | Security basics |
| Store money in paise (integers) | Avoids floating-point errors |
| Indexes and query optimization | Speed at scale |
| Jest + Supertest tests | Reliability |
| GitHub Actions CI | Auto-test on every push |
| Centralized error handler | Cleaner code |
| Recurring transactions, email alerts, CSV export | Real-product features |

---

## 11. Resume Line

> Built a full-stack personal finance tracker (React, Node.js, Express, MongoDB) with JWT authentication, budget tracking, and analytics dashboards using MongoDB aggregation pipelines. Deployed on Vercel, Render, and MongoDB Atlas.

**Links to add:** GitHub repo | Live demo | Demo video
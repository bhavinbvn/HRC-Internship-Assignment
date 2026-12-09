# HRC Management Portal — Internship Project

## Project overview
Build a frontend-focused hotel, restaurant and cafe management portal in 14 days. Use React, Vite, JavaScript, Tailwind CSS or shared CSS, React Router, JSON and LocalStorage. No production backend or real payment processing is required.

**Original repository:** https://github.com/bhavinbvn/HRC-Internship-Assignment/


## 1. Fork the repository
1. Sign in to GitHub and open the original repository link shared by your mentor.
2. Click **Fork** in the top-right corner, select your personal account and click **Create fork**. If forking is disabled, contact your mentor.
3. Open your fork, click **Code**, select HTTPS and copy its URL.
4. Open a terminal and run the following commands, replacing the placeholder URLs with actual URLs:

```bash
git clone YOUR_FORK_HTTPS_URL
cd YOUR_REPOSITORY_FOLDER
git remote add upstream ORIGINAL_REPOSITORY_HTTPS_URL
git remote -v
```

## 2. Set up the project
Install Git and a Node.js version compatible with the repository. Open the cloned folder in VS Code. If the starter project already has a package.json, run:

```bash
npm install
npm run dev
```

If the repository is empty, Intern 1 should initialize the shared Vite project and get it merged into the original repository first. Other interns must then sync their forks before starting; do not initialize four separate apps.

## 3. Create your feature branch
Sync the original main branch before starting work:

```bash
git checkout main
git fetch upstream
git merge --ff-only upstream/main
git push origin main
```

Create ONLY the branch assigned to you:

| Intern | Branch | Module |
|---|---|---|
| 1 | feature/admin-dashboard | Admin and dashboard |
| 2 | feature/menu-orders | Menu and orders |
| 3 | feature/rooms-tables | Rooms and tables |
| 4 | feature/billing-inventory | Billing, inventory and reports |

Example for Intern 1:

```bash
git checkout -b feature/admin-dashboard
```

## 4. Shared project structure

```text
src/
  components/       # Shared reusable UI
  layouts/          # Shared dashboard layout
  modules/
    admin/
    orders/
    bookings/
    billing/
  data/             # Dummy JSON data
  services/         # Shared LocalStorage helpers
  App.jsx
  main.jsx
```

Agree on shared IDs and records (menu items, orders, tables, rooms, inventory, invoices) before developing. Intern 1 owns shared layout and route registration; coordinate changes to shared files. Do not overwrite another intern's work. Use dummy customer data only.

## 5. Commit and upload code daily
Save your files, review changes, and commit:

```bash
git status
git add .
git diff --cached
git commit -m "feat: implement assigned module feature"
git push -u origin feature/admin-dashboard
```

Replace the branch name with your own. After the first push, use `git push` for subsequent commits. Upload source files, not just screenshots or a ZIP. Never commit node_modules, .env, credentials, personal data or generated build output. Keep package.json and the lockfile committed.

## 6. Open a pull request to the original repository
1. Open your fork on GitHub and select your feature branch.
2. Click **Compare & pull request** (or open a new pull request using **compare across forks**).
3. Set the base repository to the mentor's original repository and base branch to `main`.
4. Set the head repository to your fork and compare branch to your feature branch.
5. Add a meaningful title, completed features, test steps, screenshots and known limitations.
6. Create the pull request and share its URL with the mentor. Address review comments by committing and pushing to the same branch.
7. Only the mentor or authorized maintainer should merge the PR.

## 7. Keep your branch updated

```bash
git fetch upstream
git checkout YOUR_FEATURE_BRANCH
git merge upstream/main
# Resolve conflicts carefully, if any, then commit the resolution.
git push
```

Do not force-push or directly overwrite the original main branch. Ask the mentor if conflicts cannot be resolved safely.

## 8. Final submission checklist
- [ ] Assigned module works and is responsive on desktop, tablet and mobile.
- [ ] Forms, filters, buttons and status changes work with dummy data.
- [ ] LocalStorage persists changes after refresh.
- [ ] Module integrates into the shared portal.
- [ ] `npm run build` passes; no blocking console errors.
- [ ] Code is committed and pushed to the assigned feature branch.
- [ ] Pull request targets the original repository.
- [ ] Module documentation, screenshots and known limitations are included.
- [ ] Fork URL, branch name and pull request URL are submitted to the mentor by Day 14.

Demo authentication and payments are simulations only, not production-ready security or financial processing.

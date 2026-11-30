# RideMesh — Mobility & Ride-Hailing Meta-Aggregator POC

A responsive, zero-backend **Mobility & Ride-Hailing Meta-Aggregator** Proof-of-Concept built for a **Hong Kong pilot** with live global switching to **Singapore** and **London**.

Includes a switchable **Full Desktop Web App** and **Mobile Phone Frame Demo** on desktop screens, a full-screen touch-first mobile web app on smartphones, and an on-demand **Demo Controls** drawer for stakeholder stress testing.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

To create a production build locally:

```bash
npm run build
npm run preview
```

## Deploying to GitHub Pages

This repository uses portable relative asset paths (`base: './'`) and includes an automated GitHub Actions workflow (`.github/workflows/deploy.yml`) so it deploys cleanly under **any** repository name or custom domain.

1. Push this project to a GitHub repository (on the `main` branch).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push a commit to `main` (or trigger **Actions → Deploy RideMesh to GitHub Pages → Run workflow**).

Your live responsive Desktop & Mobile web app will publish automatically to `https://<your-username>.github.io/<your-repo-name>/`.

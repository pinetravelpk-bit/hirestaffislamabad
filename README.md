# hirestaffislamabad.pk

Website for **Hire Staff Islamabad** — domestic, care and office staffing in Islamabad and Rawalpindi — built on the Hirestaff Next.js theme (v6 design).

## What's in it

The original Hirestaff Next.js theme (v6) — homepage, Studio, job board, free CV builder, company builder and the theme's demo workspace — unchanged in design and content, with:

- Job board API routes (`app/api/`) serving vacancies from `data/jobs.json`, replacing the theme's Cloudflare Worker/D1 backend that cannot run on a VPS.
- Post a job: without the hosted sign-in, “Publish” sends the vacancy to the Hirestaff team by WhatsApp/email for review.
- CV builder: 8 extra designer templates (Executive, Slate, Orbit, Fresh, Arc, Timeline, Bold, Elegant) with photo and skill bars, alongside the theme's 3 text templates.
- Accounts and online CVs: username/password accounts (scrypt-hashed, SQLite via `node:sqlite` in `DATA_DIR`), public CV pages at `/cv/<username>/` with share links, and `/account/` to manage publishing, contact visibility, password and deletion.
- SEO layer only: canonical URLs, Open Graph image, Organization/WebSite/WebApplication schema, `robots.txt`, `sitemap.xml`, `llms.txt`. The theme's fictional demo pages stay noindex.

## Admin dashboard (`/admin/`)

Set `ADMIN_PASSWORD` (10+ characters) in `/etc/hirestaffislamabad.env` and redeploy with `--force`.

- **Dashboard:** applications, open jobs, job requests, users, employers, 14-day chart, latest applications.
- **Applications:** filter by status/job, search, call/WhatsApp, CV download, status and private notes, delete, CSV export.
- **Jobs:** create, edit, close/reopen and delete vacancies (stored in SQLite; `data/jobs.json` and `data/employers.json` are only imported once on first start).
- **Job requests:** jobs submitted through *Post a job* wait here for approval or rejection.
- **Employers:** name, logo, website (schema only), address.
- **Users & CVs:** hide/show online CVs, delete users.

## Business details

Contact details are **not** hard-coded. Set them as GitHub Actions *Variables* (or `.env.local` locally) — see `.env.example`. Only real details should be published; they feed the LocalBusiness schema.

## Develop

```bash
npm ci
npm run dev
```

## Deploy (VPS)

**Default: pull-based.** On the VPS, `bash deploy/pull-deploy.sh --install` builds `main`, starts it with PM2 on port 3010 and adds a cron job that redeploys within 5 minutes of every push to `main`. Business details go in `/etc/hirestaffislamabad.env` (same names as `.env.example`); run `bash deploy/pull-deploy.sh --force` after editing it. Log: `/var/log/hirestaffislamabad-deploy.log`.

**Optional: push-based** from GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main`: build → upload the standalone bundle over SSH → PM2 reload → health check. Nginx proxies the domain to `127.0.0.1:3010`.

1. On the VPS (once, as root): copy the `deploy/` folder and run `bash deploy/setup-vps.sh you@example.com` (installs Node 22, PM2, Nginx, Certbot and issues SSL for the apex and `www`).
2. In GitHub → Settings → Secrets and variables → Actions → **Secrets**: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (private key whose public key is in the server's `authorized_keys`), optionally `VPS_PORT`.
3. Add the business details as **Variables** (`NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_WHATSAPP`, …).
4. Push to `main` or run the workflow manually.

## Adding vacancies

Edit `data/jobs.json` (format in `data/README.md`) and push.

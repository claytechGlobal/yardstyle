# Turning on the shared data backend

The site's data (pop-up locations, menu prices/availability, flyers, photos and
customer pre-orders) is stored in the **private GitHub repo
`claytechGlobal/yardstyle-data`** and served by small serverless functions
(`api/`) that deploy with the site on Vercel.

Until the two environment variables below are set, the site runs in
**preview mode**: the Manage tab works, but changes are saved only in that
browser and customer orders don't reach the owner.

You need to do this **once**. About 5 minutes.

## 1. Create a GitHub access token (for the data repo)

1. Sign in to GitHub as **claytechGlobal** and open:
   https://github.com/settings/personal-access-tokens/new
2. Fill in:
   - **Token name:** `yardstyle-data`
   - **Expiration:** pick the longest you're comfortable with (set a reminder
     to renew it — when it expires, saving stops working until it's replaced)
   - **Repository access:** *Only select repositories* → choose
     **claytechGlobal/yardstyle-data**
   - **Permissions → Repository permissions → Contents:** **Read and write**
     (leave everything else as "No access")
3. Click **Generate token** and copy the value (starts with `github_pat_…`).
   You can't see it again after leaving the page.

## 2. Add the environment variables in Vercel

1. Open https://vercel.com and go to the project that serves
   **yardstylefoodtour.com** (Settings).
2. **Settings → Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `GH_TOKEN` | the `github_pat_…` token from step 1 |
   | `ADMIN_PASSWORD` | the password the owner will type in Manage → sign-in |

   Apply them to **Production** (and Preview if you like).
3. **Deployments → … → Redeploy** so the functions pick up the new values.

## 3. Check it

Open https://www.yardstylefoodtour.com/ → **Manage** → enter the admin
password → you should see the dashboard (Overview / Orders / Locations /
Flyers / Menu & Prices). Add a test location and check it appears from
another device or an incognito window — that means data is now shared.

## How it works / notes

- **Manage sign-in:** the owner enters `ADMIN_PASSWORD` in the site; it is
  checked server-side on every write. Customers never need a password.
- **Privacy:** customer orders contain names and phone numbers, so the data
  repo is **private**. Visitors' browsers only ever receive the public data
  (locations, menu, flyers) plus their own orders. All orders are only
  visible with the admin password.
- **Updates:** browsers refresh data every ~20 seconds while the tab is
  open, plus immediately after each change.
- **Photos/flyers:** uploaded through Manage, stored in the data repo, and
  served from `/api/asset` with long-lived caching. Max 4 MB per file
  (Vercel request limit) — the site automatically shrinks photos.
- **Restoring from preview mode:** if the environment variables are removed
  or the token expires, the site automatically falls back to preview mode —
  it keeps working, it just stops sharing data.
- **Renewing the token:** repeat step 1, then update the `GH_TOKEN` value in
  Vercel and redeploy. Nothing else changes.

## Local development

```bash
GH_TOKEN=<token> ADMIN_PASSWORD=<password> GH_DATA_BRANCH=test node scripts/dev.js
```

serves the whole app (site + API) at http://localhost:8123, writing to the
`test` branch of the data repo so `main` stays clean.

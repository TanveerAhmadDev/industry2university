# Backend on AWS Lightsail

One small server runs the API and Caddy (automatic HTTPS). The database and the Vercel frontend stay where they are.

## 1. Create the server (AWS website)
1. Lightsail → **Create instance** → Linux → OS only → **Ubuntu 24.04 LTS** → a plan with at least **1 GB** memory.
   Pick the region closest to your database.
2. **Networking** → create a **static IP** and attach it to the instance.
3. **Networking → IPv4 firewall** → add **HTTPS (443)**. Keep HTTP (80), which certificates need.
   Limit SSH (22) to your own IP if you can, and keep the browser SSH option allowed.

## 2. Choose the API address
- **You own a domain:** add a DNS **A record**, e.g. `api.example.com` → the static IP.
- **No domain:** use the static IP with dashes plus `.sslip.io`, e.g. `3-120-45-67.sslip.io`.
  Free and needs no setup, but it relies on an outside service, so prefer a real domain for the final version.

## 3. Install and start (Lightsail → Connect using SSH)
```bash
curl -fsSL https://get.docker.com | sudo sh
git clone https://github.com/TanveerAhmadDev/industry2university.git
cd industry2university/backend
nano .env
```

Put this in `.env` (keep the single quotes):
```
DATABASE_URL='the same value the backend has on Vercel now'
JWT_SECRET='the same value as on Vercel, so people stay signed in'
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=https://industry-university-problem-bridge.vercel.app
API_DOMAIN=api.example.com
```
`CLIENT_ORIGIN` has no slash at the end. `API_DOMAIN` has no `https://`.

```bash
chmod 600 .env
sudo docker compose build
sudo docker compose run --rm api npm run db:migrate   # adds the file tables; safe to repeat
sudo docker compose up -d
```
Open `https://<API_DOMAIN>/health`. It should show `{"status":"ok"}`.

## 4. Point the frontend at it (Vercel)
Frontend project → Settings → Environment Variables → `NEXT_PUBLIC_API_URL` = `https://<API_DOMAIN>/api`, then **redeploy**.
The value is built into the site, so it does nothing until the redeploy.
For the phone app, set `EXPO_PUBLIC_API_URL` in `mobile/.env` to the same address.

Keep the old Vercel backend until the new one has worked for a few days: to go back, restore the old value and redeploy.

## Updating later
```bash
cd ~/industry2university && git pull && cd backend
sudo docker compose build
sudo docker compose run --rm api npm run db:migrate
sudo docker compose up -d
```

## If something is wrong
| Problem | Check |
|---|---|
| `/health` doesn't open | `sudo docker compose ps`, then `sudo docker compose logs api` |
| Certificate error | Ports 80 and 443 open? Does the address point to the static IP? `sudo docker compose logs caddy` |
| Site says "Cannot reach the server" | `CLIENT_ORIGIN` matches the site's address exactly; run `up -d` after editing `.env` |

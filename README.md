# Parteienlandschaft

Crowdsourced politischer Kompass: Leute ordnen Parteien per Schieberegler ein (Wirtschaft links/rechts, Gesellschaft progressiv/konservativ), machen Angaben zu sich und sehen die gesammelten Ergebnisse – filterbar.

Next.js (App Router) · SQLite (`better-sqlite3`) · Tailwind

## Lokal entwickeln

```bash
npm install
npm run dev          # http://localhost:3000
npm run seed         # optional: 200 zufällige Testabgaben
npm run reset-db     # lokale DB löschen (Dev-Server vorher stoppen)
```

Anpassbar: Parteien `src/config/parties.ts`, Achsen `src/config/axes.ts`, Selbstfragen `src/config/profile.ts`.

## Deployment (VPS, Docker, nginx auf dem Host)

Ein Container (`app`), der nur auf `127.0.0.1:${APP_PORT}` lauscht. nginx auf dem Host leitet die Domain dorthin. Die SQLite-DB liegt im Volume `parteienlandschaft_app-data`.

Einmalig:

```bash
git clone https://github.com/realPJL/parteienlandschaft.git
cd parteienlandschaft
cp .env.example .env          # IP_SALT setzen (openssl rand -hex 32), APP_PORT wählen
docker compose up -d --build
```

nginx: `deploy/nginx.conf.example` nach `/etc/nginx/sites-available/` kopieren, Domain und Port anpassen, verlinken, `nginx -t && systemctl reload nginx`, TLS per `certbot --nginx`. Wichtig ist `proxy_set_header X-Real-IP $remote_addr;`, sonst greift das Rate-Limit für alle gemeinsam.

Updates:

```bash
git pull --ff-only && docker compose up -d --build
```

Nützlich:

```bash
docker compose logs -f app
docker compose ps                                     # inkl. Healthcheck-Status
docker compose exec app node -e "const D=require('better-sqlite3');console.log(new D('/app/data/app.db').prepare('select count(*) c from submissions').get())"
```

Backup der DB:

```bash
docker run --rm -v parteienlandschaft_app-data:/data -v "$PWD":/backup alpine \
  sh -c 'cp /data/app.db /backup/app-$(date +%F).db'
```

# Parteienlandschaft

Crowdsourced politischer Kompass: Leute ordnen Parteien per Schieberegler ein (Wirtschaft links/rechts, Gesellschaft progressiv/konservativ), machen Angaben zu sich und sehen die gesammelten Ergebnisse – filterbar.

Next.js (App Router) · SQLite (`better-sqlite3`) · Tailwind

## Lokal entwickeln

```bash
npm install
npm run dev          # http://localhost:3000
npm run seed         # optional: 200 zufällige Testabgaben
npm run reset-db     # lokale DB löschen (Dev-Server vorher stoppen)
npm test             # Tests (Vitest), jede Testdatei mit eigener Wegwerf-DB
npm run typecheck
npm run embed-test   # Einbettung testen (simuliert fremde Website auf :5055), optional: -- http://localhost:3000
```

Die GitHub Action (`.github/workflows/ci.yml`) prüft bei jedem Push Lint, Typen, Tests und Build, baut das Docker-Image, startet es und testet alle Seiten sowie das Backup-Skript.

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

Backup der DB (konsistent per SQLite-Online-Backup, auch im laufenden Betrieb):

```bash
deploy/backup.sh                                   # → /var/backups/parteienlandschaft/app-<datum>.db.gz, 14 Tage
```

Täglich per Cron (als root):

```bash
echo '15 3 * * * root /opt/parteienlandschaft/deploy/backup.sh >> /var/log/parteienlandschaft-backup.log 2>&1' \
  > /etc/cron.d/parteienlandschaft-backup
```

Wiederherstellen:

```bash
docker compose stop app
# Alte WAL-Dateien müssen weg, sonst wendet SQLite sie auf die wiederhergestellte DB an
docker run --rm -v parteienlandschaft_app-data:/data -v /var/backups/parteienlandschaft:/b:ro alpine sh -c \
  'rm -f /data/app.db-wal /data/app.db-shm && gunzip -c /b/app-<datum>.db.gz > /data/app.db && chown 1000:1000 /data/app.db'
docker compose start app
```

Tipp: Die Backups liegen auf demselben Server. Für echten Schutz zusätzlich regelmäßig woanders hin kopieren (z.B. `rsync` auf einen anderen Rechner).

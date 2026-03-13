# Tutorial Install DramaLordz di VPS (aaPanel)

## Prasyarat

- VPS dengan Ubuntu 20.04/22.04
- aaPanel sudah terinstall
- Domain sudah diarahkan ke IP VPS (Cloudflare atau DNS langsung)
- Node.js v18+ sudah terinstall via aaPanel (NVM)
- PostgreSQL sudah terinstall via aaPanel
- PM2 sudah terinstall via aaPanel atau manual

---

## Langkah 1 — Clone / Upload Project

Upload project ke folder `/www/wwwroot/nama-domain.com` via FTP, Git, atau File Manager aaPanel.

Jika menggunakan Git:
```bash
cd /www/wwwroot
git clone https://github.com/username/dramalordz.git dalordz.my.id
```

---

## Langkah 2 — Install Dependencies

```bash
cd /www/wwwroot/dalordz.my.id
pnpm install
```

---

## Langkah 3 — Build Project

```bash
pnpm run build:prod
```

Hasil build:
- Frontend: `artifacts/web/dist/public/`
- Backend: `artifacts/api-server/dist/index.cjs`

> Catatan: Tidak perlu set environment variable apapun untuk proses build.

---

## Langkah 4 — Setup Database PostgreSQL

### 4.1 — Buat user dan database

Masuk ke PostgreSQL (psql ada di `/www/server/pgsql/bin/psql`):

```bash
/www/server/pgsql/bin/psql -U postgres
```

Jalankan perintah berikut di dalam psql:

```sql
CREATE USER dramalordz_user WITH PASSWORD 'password-kuat-kamu';
CREATE DATABASE dramalordz OWNER dramalordz_user;
GRANT ALL PRIVILEGES ON DATABASE dramalordz TO dramalordz_user;
\q
```

### 4.2 — Beri akses schema public

```bash
/www/server/pgsql/bin/psql -U postgres -d dramalordz
```

```sql
GRANT ALL ON SCHEMA public TO dramalordz_user;
\q
```

### 4.3 — Buat tabel (migrasi)

```bash
cd /www/wwwroot/dalordz.my.id

export DATABASE_URL="postgresql://dramalordz_user:password-kuat-kamu@localhost:5432/dramalordz"

pnpm --filter @workspace/db run push
```

Jika berhasil akan muncul: `[✓] Changes applied`

---

## Langkah 5 — Siapkan ENCRYPTION_KEY

Key harus 64 karakter hex (32 bytes). Generate dengan:

```bash
openssl rand -hex 32
```

Simpan hasilnya, akan dipakai di langkah berikutnya.

---

## Langkah 6 — Jalankan API Server dengan PM2

Buat file konfigurasi PM2:

```bash
cat > /www/wwwroot/dalordz.my.id/ecosystem.config.cjs << 'EOF'
module.exports = {
  apps: [{
    name: "dramalordz-api",
    script: "artifacts/api-server/dist/index.cjs",
    cwd: "/www/wwwroot/dalordz.my.id",
    env: {
      NODE_ENV: "production",
      PORT: "8080",
      DATABASE_URL: "postgresql://dramalordz_user:password-kuat-kamu@localhost:5432/dramalordz",
      ENCRYPTION_KEY: "hasil-openssl-rand-hex-32-di-sini",
      ADMIN_PASSWORD: "password-admin-kamu"
    }
  }]
}
EOF
```

Jalankan dengan PM2:

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Ikuti instruksi `pm2 startup` (copy-paste perintah yang ditampilkan).

### Verifikasi API berjalan:

```bash
pm2 status
pm2 logs dramalordz-api --lines 30
curl http://localhost:8080/api/public/affiliate-config
```

---

## Langkah 7 — Konfigurasi Nginx di aaPanel

Masuk aaPanel → **Website** → klik nama domain → **Config**.

Ganti seluruh isi config dengan:

```nginx
server {
    listen 80;
    server_name dalordz.my.id www.dalordz.my.id;

    root /www/wwwroot/dalordz.my.id/artifacts/web/dist/public;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Cookie $http_cookie;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Klik **Save** → klik **Reload Nginx**.

---

## Langkah 8 — Setting Cloudflare (jika menggunakan Cloudflare)

Jika domain menggunakan proxy Cloudflare (awan oranye):

1. Masuk **Cloudflare Dashboard** → pilih domain
2. Klik menu **SSL/TLS** di sidebar kiri
3. Ubah mode SSL ke **Flexible**

> Mode Flexible artinya: Cloudflare → VPS menggunakan HTTP (tidak perlu SSL cert di VPS). Untuk keamanan lebih, pasang SSL cert via aaPanel lalu ubah ke **Full**.

---

## Langkah 9 — Setup Admin Panel

Admin panel ada di `/admin` (URL tersembunyi).

1. Buka `https://dalordz.my.id/admin`
2. Login dengan password yang sudah di-set di `ADMIN_PASSWORD`
3. Di admin panel, tambahkan API Key SDrama:
   - Buka `https://sdrama.net` → daftar akun → copy API key
   - Di admin panel klik **Add API Key** → paste key → Save

---

## Langkah 10 — Verifikasi Final

```bash
# Cek PM2 running
pm2 status

# Cek Nginx running
systemctl status nginx

# Test API dari luar
curl https://dalordz.my.id/api/public/affiliate-config

# Test halaman utama
curl -I https://dalordz.my.id
```

Website seharusnya sudah bisa diakses di `https://dalordz.my.id`.

---

## Update Website (Setelah Ada Perubahan Code)

```bash
cd /www/wwwroot/dalordz.my.id
git pull
pnpm install
pnpm run build:prod
pm2 restart dramalordz-api
```

Tidak perlu reload Nginx kecuali ada perubahan config.

---

## Troubleshooting

### Error 521 (Cloudflare)
- Pastikan Nginx berjalan: `systemctl status nginx` atau cek via aaPanel
- Pastikan SSL mode Cloudflare = **Flexible**
- Pastikan port 80 terbuka: `ufw allow 80`

### Error 403 Forbidden
- Pastikan `root` di config Nginx mengarah ke `artifacts/web/dist/public`
- Pastikan sudah jalankan `pnpm run build:prod`

### API Error / Halaman kosong
- Cek PM2: `pm2 logs dramalordz-api --lines 50`
- Pastikan `DATABASE_URL` dan `ENCRYPTION_KEY` sudah benar di `ecosystem.config.cjs`
- Pastikan tabel sudah dibuat: `pnpm --filter @workspace/db run push`

### psql tidak ditemukan
```bash
find / -name "psql" 2>/dev/null
# Biasanya ada di: /www/server/pgsql/bin/psql
```

---

## Menjalankan 2 Website di VPS yang Sama

Kunci agar 2 website tidak tabrakan:

| Yang harus berbeda | Website 1 | Website 2 |
|---|---|---|
| Folder | `/www/wwwroot/site1.com` | `/www/wwwroot/site2.com` |
| Database | `db_site1` | `db_site2` |
| Database user | `user_site1` | `user_site2` |
| Port API | `8080` | `8081` |
| PM2 app name | `site1-api` | `site2-api` |
| Domain Nginx | `site1.com` | `site2.com` |

---

### Langkah A — Upload & Build Website Kedua

```bash
cd /www/wwwroot
git clone https://github.com/username/dramalordz.git site2.com

cd /www/wwwroot/site2.com
pnpm install
pnpm run build:prod
```

---

### Langkah B — Buat Database Baru untuk Website Kedua

Masuk psql:

```bash
/www/server/pgsql/bin/psql -U postgres
```

```sql
CREATE USER user_site2 WITH PASSWORD 'password-site2';
CREATE DATABASE db_site2 OWNER user_site2;
GRANT ALL PRIVILEGES ON DATABASE db_site2 TO user_site2;
\q
```

Beri akses schema:

```bash
/www/server/pgsql/bin/psql -U postgres -d db_site2
```

```sql
GRANT ALL ON SCHEMA public TO user_site2;
\q
```

Jalankan migrasi:

```bash
cd /www/wwwroot/site2.com
export DATABASE_URL="postgresql://user_site2:password-site2@localhost:5432/db_site2"
pnpm --filter @workspace/db run push
```

---

### Langkah C — Jalankan API Server di Port Berbeda

> Website pertama pakai port `8080`, website kedua pakai port `8081`.

```bash
cat > /www/wwwroot/site2.com/ecosystem.config.cjs << 'EOF'
module.exports = {
  apps: [{
    name: "site2-api",
    script: "artifacts/api-server/dist/index.cjs",
    cwd: "/www/wwwroot/site2.com",
    env: {
      NODE_ENV: "production",
      PORT: "8081",
      DATABASE_URL: "postgresql://user_site2:password-site2@localhost:5432/db_site2",
      ENCRYPTION_KEY: "generate-baru-dengan-openssl-rand-hex-32",
      ADMIN_PASSWORD: "password-admin-site2"
    }
  }]
}
EOF

pm2 start ecosystem.config.cjs
pm2 save
```

Verifikasi keduanya jalan:

```bash
pm2 status
# Harusnya ada 2 app: site1-api (port 8080) dan site2-api (port 8081)

curl http://localhost:8080/api/public/affiliate-config  # website 1
curl http://localhost:8081/api/public/affiliate-config  # website 2
```

---

### Langkah D — Tambah Website Kedua di aaPanel

1. Masuk aaPanel → **Website** → **Add Site**
2. Masukkan domain `site2.com`
3. Setelah dibuat, klik domain `site2.com` → **Config**
4. Ganti isi config dengan:

```nginx
server {
    listen 80;
    server_name site2.com www.site2.com;

    root /www/wwwroot/site2.com/artifacts/web/dist/public;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8081;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Cookie $http_cookie;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Klik **Save** → **Reload Nginx**.

---

### Ringkasan Perbedaan Antar Website

```
VPS
├── Nginx (port 80/443)
│   ├── site1.com  → root: /www/wwwroot/site1.com/artifacts/web/dist/public
│   │               → /api/ proxy ke localhost:8080
│   └── site2.com  → root: /www/wwwroot/site2.com/artifacts/web/dist/public
│                   → /api/ proxy ke localhost:8081
│
├── PM2
│   ├── site1-api  (port 8080, DB: db_site1)
│   └── site2-api  (port 8081, DB: db_site2)
│
└── PostgreSQL
    ├── db_site1  (user: user_site1)
    └── db_site2  (user: user_site2)
```

Nginx yang membedakan domain mana → ke folder & port mana. Selama `server_name`, `root`, `proxy_pass port`, `database`, dan `PM2 name` berbeda, kedua website tidak akan tabrakan.

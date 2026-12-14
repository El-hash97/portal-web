# Panduan Deploy `design-v2` & Rollback ke Desain Lama

## Ringkasan situasi saat ini

| | |
|---|---|
| Branch lama (desain awal) | `main` — worktree di `C:\Users\El\Documents\casting-web` |
| Branch baru (redesign)    | `design-v2` — worktree di `C:\Users\El\Documents\casting-web-design-v2` |
| Remote                    | `https://github.com/El-hash97/portal-web.git` |
| Status                    | `design-v2` sudah 9 commit di depan `main`, **belum di-push** ke GitHub |
| Build config (`netlify.toml`) | `npm run build` → publish `.next`, plugin `@netlify/plugin-nextjs`, Node 20 |
| Env var yang dibutuhkan   | `DATABASE_URL` (sudah ada, DB utama) + `E_HENKATEN` (baru, untuk KPI live e-Henkaten) |

`main` sama sekali tidak tersentuh oleh semua pekerjaan redesign — aman sebagai fallback kapan pun.

---

## Bagian 1 — Deploy `design-v2`

### Langkah 1: Push branch ke GitHub

```bash
cd C:\Users\El\Documents\casting-web-design-v2
git push -u origin design-v2
```

### Langkah 2: Pilih cara deploy

**Opsi A — Deploy Preview (disarankan, paling aman)**
Tidak menyentuh production sama sekali. Cocok untuk cek dulu sebelum yakin.

1. Buka [Netlify dashboard](https://app.netlify.com) → pilih site project ini
2. **Site configuration → Build & deploy → Branches & deploy contexts**
3. Tambahkan `design-v2` sebagai *branch deploy* — Netlify otomatis build tiap kali branch ini di-push, dengan URL sendiri (mis. `design-v2--nama-site.netlify.app`), terpisah dari production
4. Atau: buka Pull Request dari `design-v2` ke `main` di GitHub → Netlify otomatis membuat **Deploy Preview** dengan URL unik di komentar PR

**Opsi B — Jadikan Production (kalau sudah yakin)**

```bash
cd C:\Users\El\Documents\casting-web-design-v2
git checkout main
git pull origin main
git merge design-v2
git push origin main
```

Netlify akan otomatis deploy `main` yang sudah ter-update (asumsi continuous deployment dari `main` sudah aktif seperti biasanya).

### Langkah 3: Set environment variable baru

Di Netlify dashboard → **Site configuration → Environment variables**, pastikan ada:

- `DATABASE_URL` — kemungkinan besar sudah ada (dipakai desain lama juga)
- `E_HENKATEN` — **baru**, wajib ditambahkan manual. Ambil dari `.env.local` lokal (yang sudah pakai *Transaction pooler*, port `6543` — bukan direct connection, karena Netlify Functions itu serverless/IPv4)
- `PP_DATABASE_URL` — **baru**, wajib ditambahkan manual. Connection string Neon Postgres milik aplikasi Problem Produksi (tabel `problems`). Hanya dibaca di server (tanpa prefix `NEXT_PUBLIC_`)
- `KAIZEN_SUPABASE_URL` — **baru**, wajib ditambahkan manual. URL project Supabase milik aplikasi Kaizen Order Sheet (format `https://<ref>.supabase.co`)
- `KAIZEN_SUPABASE_ANON_KEY` — **baru**, wajib ditambahkan manual. Anon key Supabase milik aplikasi Kaizen Order Sheet — key publik yang dibatasi oleh RLS, tapi tetap hanya dibaca di server (tanpa prefix `NEXT_PUBLIC_`) mengikuti konvensi variabel lain di file ini
- `VOICE_MEMBER_SUPABASE` — **baru**, wajib ditambahkan manual. Connection string Postgres (transaction pooler) milik aplikasi Voice Member
- `SECTION_PASSWORD` — **baru**, wajib ditambahkan manual. Password yang dipakai Section untuk menyetujui/menolak request di halaman `/open-request`. Hanya dibaca di server (tanpa prefix `NEXT_PUBLIC_`), tidak pernah dikirim ke browser.
- `DEVELOPER_PASSWORD` — **baru**, wajib ditambahkan manual. Password yang dipakai untuk menandai request "Dikerjakan"/"Selesai" di halaman `/open-request` — otomatis terisi dari sesi login admin yang sudah ada, developer tidak perlu mengetik ulang. **Penting:** nilai `DEVELOPER_PASSWORD` harus persis sama dengan `ADMIN_CRED.pass` di `src/lib/constants.ts` — mekanisme "tidak perlu mengetik ulang" bekerja dengan mengirim ulang password yang sama dipakai saat login admin, jadi kalau kedua nilai ini berbeda, tombol "Mulai Kerjakan"/"Tandai Selesai" akan selalu gagal dengan error 401 meskipun sudah login sebagai admin. Karena nilainya harus sama dengan `ADMIN_CRED.pass` yang sudah ada di client bundle (dibaca lewat `AppContext.tsx`), `DEVELOPER_PASSWORD` pada praktiknya bukan rahasia — siapa pun yang bisa membuka DevTools browser bisa membacanya. Ini tidak mengurangi keamanan langkah approval Section (`SECTION_PASSWORD` tetap hanya ada di server), hanya berarti jangan pernah pakai nilai `DEVELOPER_PASSWORD` yang sama di tempat lain sebagai kredensial yang benar-benar rahasia.

Tanpa `E_HENKATEN` di Netlify, bagian "e-Henkaten · Live" di home page akan otomatis hilang dari tampilan (sudah ada fallback `failed → return null` di kodenya), tidak bikin error, cuma datanya tidak muncul. Halaman `/dashboard` (KPI bar + chart per line) juga bergantung pada env var yang sama — tanpanya, kedua bagian jatuh ke fallback masing-masing (bukan blank), tapi datanya tidak akan pernah muncul.

Tanpa variabel di atas, bagian "Problem Produksi" di halaman `/dashboard` akan menampilkan status *Offline* dengan pesan data tidak tersedia (sudah ada fallback di kodenya), tidak bikin error, cuma datanya tidak muncul.

Tanpa variabel di atas, bagian "Kaizen Order Sheet" di halaman `/dashboard` akan menampilkan status *Offline* dengan pesan data tidak tersedia (sudah ada fallback di kodenya), tidak bikin error, cuma datanya tidak muncul.

Tanpa variabel di atas, bagian "Voice Member" di halaman `/dashboard` akan menampilkan status tidak tersedia (sudah ada fallback di kodenya), tidak bikin error, cuma datanya tidak muncul.

Tanpa `SECTION_PASSWORD`/`DEVELOPER_PASSWORD`, tombol approval di halaman `/open-request` akan selalu gagal dengan pesan "Fitur approval belum dikonfigurasi" (fallback HTTP 503 di API), tidak bikin error di halaman, cuma approval tidak akan pernah berhasil sampai variabelnya ditambahkan. Pengiriman request oleh user tetap berfungsi normal tanpa kedua variabel ini.

### Langkah 4: Verifikasi setelah deploy

- [ ] Home: hero, grid 6 aplikasi, bar "e-Henkaten · Live" muncul dengan angka benar (33/4/24/5)
- [ ] `/applications` — deskripsi lengkap tiap app tampil
- [ ] `/reports` — chart & form saran tampil
- [ ] `/admin` — login masih berfungsi (`admin` / password sesuai `ADMIN_CRED`)
- [ ] `/dashboard` — link Dashboard di sidebar berfungsi, KPI bar & chart per line tampil dengan data asli
- [ ] Tampilan mobile — sidebar drawer & navbar responsif
- [ ] `/open-request` — sidebar "Open Request" berfungsi, form bisa submit, kartu request muncul dengan status benar

---

## Bagian 2 — Rollback ke desain lama (tanpa error, tanpa ubah struktur)

### Kalau `design-v2` baru di-deploy sebagai Deploy Preview/Branch deploy (Opsi A)

**Tidak perlu rollback apa pun.** Production masih 100% menjalankan `main` yang lama. Cukup:
- Hapus branch deploy-nya di Netlify (**Branches & deploy contexts** → hapus `design-v2`), atau
- Biarkan saja — tidak memengaruhi production sama sekali

### Kalau `design-v2` sudah di-merge ke `main` dan sudah production (Opsi B)

**Cara tercepat & paling aman — lewat Netlify UI (tanpa sentuh git sama sekali):**

1. Netlify dashboard → tab **Deploys**
2. Cari deploy yang paling terakhir **sebelum** merge `design-v2` (biasanya berlabel commit `dcf81d3 add logo` atau sebelumnya)
3. Klik deploy tersebut → tombol **"Publish deploy"**
4. Production langsung kembali ke desain lama dalam hitungan detik, **tanpa build ulang, tanpa risiko error** — struktur git juga tidak berubah sama sekali

**Cara permanen di git (kalau mau riwayat commit-nya bersih & konsisten dengan production):**

```bash
cd C:\Users\El\Documents\casting-web
git checkout main
git pull origin main
git revert -m 1 <hash-commit-merge-design-v2>
git push origin main
```

- `git revert` **tidak menghapus history**, cuma menambah commit baru yang membatalkan perubahan — aman, tidak butuh force-push, tidak mengubah struktur branch/worktree yang sudah ada
- Ganti `<hash-commit-merge-design-v2>` dengan hash commit merge yang muncul dari `git log --oneline main` (biasanya baris paling atas setelah merge, berformat `Merge branch 'design-v2'`)

### Yang **jangan** dilakukan saat rollback

- ❌ `git reset --hard` ke commit lama lalu force-push — menghapus history, berisiko kalau ada orang lain yang sudah pull
- ❌ Menghapus branch/worktree `design-v2` — kerjaan redesign akan hilang; biarkan saja tetap ada meski tidak dipakai
- ❌ Menghapus env var `E_HENKATEN` saat rollback — tidak perlu, desain lama tidak memakainya sama sekali jadi aman dibiarkan menganggur

---

## Bagian 3 — Deploy Alternatif di Vercel (Backup / Dual Deployment)

Agar aplikasi memiliki redundansi tinggi (tetap dapat diakses jika Netlify mengalami gangguan/down), Vercel dikonfigurasi sebagai link cadangan dari repository yang sama (`El-hash97/portal-web`).

### Langkah 1: Hubungkan Repository di Vercel Dashboard

1. Buka [Vercel Dashboard](https://vercel.com/dashboard) → **Add New...** → **Project**.
2. Impor repository `El-hash97/portal-web`.
3. Konfigurasi awal project:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `./`
   - **Production Branch**: `design-v2` (atau `main` jika sudah di-merge)

### Langkah 2: Tambahkan Environment Variables di Vercel

Di Vercel Project Settings → **Environment Variables**, tambahkan variabel berikut (samakan dengan Netlify / `.env.local`):

- `DATABASE_URL` — String koneksi Neon Postgres (gunakan Transaction Pooler / port 6543)
- `E_HENKATEN` — String koneksi live e-Henkaten
- `PP_DATABASE_URL` — String koneksi Neon Postgres Problem Produksi
- `KAIZEN_SUPABASE_URL` — URL project Supabase Kaizen Order Sheet
- `KAIZEN_SUPABASE_ANON_KEY` — Anon key Supabase Kaizen Order Sheet
- `VOICE_MEMBER_SUPABASE` — String koneksi Voice Member Postgres pooler
- `SECTION_PASSWORD` — Password approval Section untuk `/open-request`
- `DEVELOPER_PASSWORD` — Password approval Developer untuk `/open-request`

### Langkah 3: Deploy & Verifikasi URL Backup Vercel

1. Klik **Deploy** dan tunggu build Next.js selesai.
2. Dapatkan URL deployment Vercel (contoh: `https://casting-web-design-v2.vercel.app`).
3. Pengujian:
   - [ ] Akses URL Vercel di browser terpisah.
   - [ ] Pastikan data live e-Henkaten, Problem Produksi, Kaizen, Voice Member, & Open Request berjalan normal.

---

## Referensi cepat

| Mau ngapain | Command / lokasi |
|---|---|
| Kerja di desain baru | `cd C:\Users\El\Documents\casting-web-design-v2` |
| Kerja di desain lama | `cd C:\Users\El\Documents\casting-web` |
| Cek branch mana yang aktif di mana | `git worktree list` |
| Rollback instan tanpa git | Netlify → Deploys → pilih deploy lama → **Publish deploy** |
| Rollback permanen via git | `git revert -m 1 <hash-merge>` di branch `main` |
| Setup Backup Vercel | Vercel → Import Repo → Set Env Vars → Deploy |


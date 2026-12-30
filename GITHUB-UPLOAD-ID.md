# Panduan Upload ke GitHub

1. Ekstrak ZIP ke satu folder lokal.
2. Buka repository tujuan di GitHub.
3. Pilih **Add file → Upload files**.
4. Seret isi folder project (bukan folder ZIP) ke halaman upload.
5. Pastikan file `.gitignore`, `package.json`, `bun.lock`, dan `vercel.json` ikut terunggah.
6. Jangan unggah `node_modules/`, `dist/`, file `.env`, atau arsip ZIP.
7. Periksa daftar file, lalu buat commit pertama melalui GitHub.

Disarankan install dengan Bun agar memakai lockfile: `bun install`. Jalankan lokal dengan `bun run dev`.
Alternatifnya, gunakan `npm install` lalu `npm run dev`.
Untuk memeriksa source: `npm run check`. Untuk menyiapkan output deploy: `npm run build`.

Repository GitHub tidak diubah otomatis oleh paket ini. Kamu tetap memilih sendiri repository tujuan dan melakukan upload.

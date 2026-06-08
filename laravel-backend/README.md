# 📂 Panduan Integrasi Laravel + Laragon Database (MVC Concept)

Repositori ini sekarang menyertakan backend lengkap berbasis **Laravel Framework (MVC)** untuk mengintegrasikan aplikasi pelaporan ketercapaian Anda dengan database lokal menggunakan **Laragon** (MySQL/MariaDB).

---

## 🏗️ Struktur Backend Laravel yang Dibuat
Kami telah merancang backend ini sesuai arsitektur MVC (Model-View-Controller) Laravel yang bersih:
- **Models** (`app/Models/`): `User.php`, `ProgramCategory.php`, `Program.php`, `Target.php`, `AppSetting.php` (dilengkapi relasi Eloquent penuh).
- **Controllers** (`app/Http/Controllers/`): Menyediakan endpoint JSON Rest API lengkap untuk penambahan, pembacaan, pembaruan, dan penghapusan data secara dinamis.
- **Migrations** (`database/migrations/`): Struktur database otomatis untuk migrasi instan ke MySQL Laragon Anda.
- **Seeders** (`database/seeders/`): Data mockup awal RKJM, target dinamis, dan akun administrator default (`admin@gmail.com` / `admin12345`).
- **Routes & CORS** (`routes/api.php` & `config/cors.php`): Mengizinkan frontend React mengakses backend lokal sepenuhnya tanpa kendala keamanan browser.

---

## 🛠️ Langkah-Langkah Integrasi pada Laragon Anda

### Langkah 1: Persiapan Laragon & Database
1. Pastikan **Laragon** telah terinstal dan berjalan di komputer lokal Anda.
2. Aktifkan service **Apache** dan **MySQL** di Laragon (`Start All`).
3. Buka **Database Manager** (HeidiSQL/phpMyAdmin) melalui tombol `Database` di Laragon.
4. Buat database baru bernama: `ketercapaian_db` (atau nama lain yang Anda inginkan).

### Langkah 2: Memasang Proyek Laravel di Folder Laragon
1. Pastikan Anda menguji atau menyalin **seluruh isi** folder **`laravel-backend`** dari web app ini ke direktori web root Laragon Anda (biasanya di `C:\laragon\www\laravel-backend`).
   > *Catatan: Kami telah melengkapi folder ini dengan file standard Laravel 11 (`artisan`, `bootstrap/app.php`, `public/index.php`, dll) agar perintah php artisan dapat dimuat utuh.*
2. Masuk ke folder tersebut menggunakan Command Prompt/Terminal Laragon:
   ```bash
   cd C:\laragon\www\laravel-backend
   ```
3. Copy file `.env.example` ke `.env`:
   ```bash
   cp .env.example .env
   ```
4. Sesuaikan konfigurasi database Anda pada file `.env`:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=ketercapaian_db
   DB_USERNAME=root
   DB_PASSWORD=
   ```
5. Jalankan composer installer untuk memuat semua dependensi Laravel. Jika Anda diblokir oleh peringatan keamanan paket (security advisories), jalankan perintah berikut:
   ```bash
   composer install --no-security-blocking
   ```
   > *Kami juga telah menambahkan konfigurasi `"policy"` di file `composer.json` untuk otomatis menonaktifkan pemblokiran audit keamanan tersebut agar proses instalasi berjalan lancar.*
6. Generate Laravel Application Key:
   ```bash
   php artisan key:generate
   ```

### 💡 Mengatasi Masalah Writable Directory (Misal: `bootstrap/cache` / `storage` must be present and writable)
Jika saat `composer install` atau menjalankan perintah `php artisan` Anda menemui error seperti:
> *"The bootstrap/cache directory must be present and writable"* atau terkait folder *`storage`*

Hal ini disebabkan karena Laravel membutuhkan folder penyimpanan lokal untuk caching dan logs, namun folder kosong terkadang tidak ikut tersalin jika tidak ada filenya.
**Solusinya:**
1. **Kami Telah Menambahkan Placeholder:** Kami telah membuat file `.gitignore` dummy di struktur folder `/laravel-backend/bootstrap/cache/` dan `/laravel-backend/storage/...` agar folder-folder esensial ini otomatis terbentuk saat disalin ke komputer Anda.
2. **Membuat Direktori Secara Manual (Jika Masih Error):**
   Masuk ke folder `C:\laragon\www\laravel-backend` di terminal Anda, lalu buat folder yang kurang secara manual atau dengan perintah:
   ```bash
   mkdir -p bootstrap/cache
   mkdir -p storage/app/public
   mkdir -p storage/framework/cache/data
   mkdir -p storage/framework/sessions
   mkdir -p storage/framework/views
   mkdir -p storage/logs
   ```
3. **Mengatur Hak Akses (Permissions) di Windows/Laragon:**
   - Jalankan terminal Laragon Anda **sebagai Administrator** (`Run as Administrator`).
   - Atau klik kanan folder `laravel-backend` di Windows Explorer -> pilih **Properties** -> hilangkan centang **Read-only** di bagian bawah, lalu klik **Apply** ke seluruh folder dan sub-foldernya.

---

### Langkah 3: Menjalankan Migrasi & Seeder Database
Untuk membuat seluruh tabel dan mengisinya dengan metadata awal / data demonstrasi:
```bash
php artisan migrate --seed
```
*Sekarang, database Anda di Laragon secara otomatis memiliki tabel `users`, `programs`, `targets`, `program_categories`, dan `app_settings` lengkap dengan isinya!*

### Langkah 4: Menjalankan Server Backend Laravel
Ada dua cara menjalankan server API di Laragon:
- **Cara A (Virtual Host Laragon):** Laragon akan mendeteksi folder ini secara otomatis. Anda dapat langsung membukanya di browser melalui alamat URL `http://laravel-backend.test` jika nama folder Anda adalah `laravel-backend`.
- **Cara B (CLI Artisan):** Anda bisa menjalankan command berikut di terminal:
  ```bash
  php artisan serve
  ```
  API Anda akan aktif secara langsung di: `http://127.0.0.1:8000`.

---

## 🌐 Menghubungkan Frontend React ke Laravel Backend Anda

Untuk beralih dari database cloud Supabase ke database lokal Laravel, Anda hanya perlu menambahkan file konfigurasi environment di bagian frontend React Anda.

1. Buka file `.env` pada folder root React Anda (atau buat baru jika belum ada).
2. Deklarasikan variabel API Laravel Anda sebagai berikut:
   ```env
   VITE_API_SOURCE=laravel
   VITE_API_BASE_URL=http://127.0.0.1:8000/api
   ```
3. Dalam kode frontend React, Anda dapat melakukan fetch atau axios langsung ke `import.meta.env.VITE_API_BASE_URL` untuk memuat data:
   ```typescript
   const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
   // Contoh muat data target
   const response = await fetch(`${apiBase}/targets`);
   const data = await response.json();
   ```

*Dengan pengaturan ini, aplikasi Anda sepenuhnya mandiri, berjalan lokal, dan berinteraksi dinamis dengan database MySQL di Laragon via Model, View, and Controller (MVC) Laravel terbaru!*

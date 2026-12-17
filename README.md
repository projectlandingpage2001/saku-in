# Saku-in Prototype v3

Prototype pengelolaan keuangan pribadi berbasis HTML, CSS, dan JavaScript.

## Menjalankan aplikasi
1. Ekstrak folder `saku-in`.
2. Buka folder menggunakan VS Code.
3. Jalankan `index.html` melalui Live Server (disarankan) atau server lokal lain. Halaman utama memiliki tombol Masuk untuk membuka `masuk.html`.
4. Buat akun melalui halaman Register, lalu masuk menggunakan email atau username dan password.

> Jangan membuka langsung melalui `file://`. Autentikasi memakai Web Crypto API (PBKDF2) yang membutuhkan konteks aman seperti `localhost`.

## Halaman
- `index.html` — halaman utama Saku-in.
- `masuk.html` — halaman login dan register.
- `ringkasan.html` — dashboard utama.
- `transaksi.html` — pencatatan transaksi.
- `dompet.html` — pengelolaan dompet.
- `budget.html` — pengelolaan budget.
- `tabungan.html` — target tabungan dengan foto motivasi.

## Akun dan penyimpanan
- Registrasi: nama tampilan, email, username, password, dan konfirmasi password.
- Login menggunakan email atau username bersama password.
- Password di-hash menggunakan PBKDF2 + SHA-256 dengan salt acak sebelum disimpan.
- Data keuangan disimpan terpisah berdasarkan username di `localStorage`.
- Sesi login disimpan di browser dan dapat diakhiri melalui tombol Keluar.
- Gambar tujuan tabungan dikompres ke WebP sebelum disimpan.
- Tema terang/gelap tetap tersedia.

## Batasan keamanan penting
Ini **bukan autentikasi aman untuk produksi**. Karena tidak ada backend/database, data akun, hash password, sesi, dan data keuangan berada di penyimpanan browser yang dapat diakses oleh orang yang memiliki akses ke perangkat/browser tersebut. Hashing password membantu menghindari penyimpanan password teks biasa, tetapi tidak mengubah aplikasi ini menjadi sistem keamanan sungguhan. Jangan gunakan password yang sama dengan akun penting atau menyimpan data finansial sensitif. Untuk penggunaan nyata, pindahkan autentikasi dan data ke backend dengan database, validasi server, HTTPS, serta kontrol akses per pengguna.

## Catatan migrasi
Jika data prototype v2 tersimpan pada browser yang sama, data lama akan dipindahkan ke akun pertama yang didaftarkan pada browser tersebut. Akun berikutnya mendapat ruang data baru yang terpisah.

## Dependensi eksternal
- Google Fonts (DM Sans dan Plus Jakarta Sans).
- Chart.js dari jsDelivr untuk grafik.


## Akun demo

Gunakan akun berikut untuk mencoba login:

- Email: `demo@sakuin.id`
- Password: `Sakuin123!`

Akun demo dibuat otomatis di browser saat halaman login dibuka. Registrasi akun pribadi tetap tersedia. Data autentikasi dan aplikasi disimpan di `localStorage` browser, sehingga ini hanya cocok untuk prototipe/demo, bukan autentikasi produksi. Jalankan melalui Live Server atau localhost agar Web Crypto dapat digunakan.

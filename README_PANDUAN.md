# PARKWISE V5 — Panduan instalasi dari awal

Paket ini berisi website pengguna, tiket QR, navigasi skematis dengan voice guide perempuan (mengikuti suara perempuan Indonesia yang tersedia di browser), dashboard admin, API Vercel, SQL Supabase, dan firmware ESP32 untuk 3 sensor ultrasonik, servo, serta OLED.

## 1. Komponen
- ESP32 DevKit
- 3 HC-SR04
- 3 resistor 1 kΩ + 3 resistor 2 kΩ (pembagi tegangan untuk pin ECHO)
- 1 servo SG90 atau servo mini
- OLED I2C SSD1306 128x64
- Kabel jumper, breadboard, catu 5V untuk sensor dan catu 5V eksternal servo

## 2. Wiring ESP32
| Fungsi | GPIO ESP32 |
|---|---:|
| TRIG A1 / ECHO A1 | 13 / 34 |
| TRIG A2 / ECHO A2 | 14 / 35 |
| TRIG A3 / ECHO A3 | 25 / 32 |
| Servo signal | 27 |
| OLED SDA / SCL | 21 / 22 |

HC-SR04 ECHO menghasilkan 5V, sedangkan ESP32 tidak tahan input 5V. Untuk SETIAP sensor, rangkai: ECHO sensor -> resistor 1kΩ -> titik input GPIO; dari titik input GPIO pasang resistor 2kΩ menuju GND. GND semua modul harus tersambung bersama. HC-SR04 diberi 5V. Servo sebaiknya memakai sumber 5V eksternal yang cukup, jangan mengambil daya servo dari pin 3V3 ESP32. Satukan GND sumber servo dengan GND ESP32. Pastikan polaritas sebelum menyalakan.

## 3. Siapkan Supabase
1. Buat project di Supabase.
2. Buka SQL Editor, tempel seluruh isi `database_supabase.sql`, lalu Run.
3. Di Authentication > Users, buat user admin secara manual. Matikan sign-up publik jika tidak diperlukan.
4. Catat Project URL, anon/public key, dan service_role/secret key. Jangan bagikan secret key ke siapa pun.

## 4. Siapkan Vercel
1. Ekstrak ZIP ini.
2. Upload folder project ke GitHub sebagai repository baru.
3. Masuk Vercel, pilih Add New > Project, import repository tersebut.
4. Framework preset: Other. Build command dan output directory dapat dikosongkan.
5. Tambahkan Environment Variables berikut:
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_ANON_KEY` = anon/public key
   - `SUPABASE_SECRET_KEY` = service_role/secret key (server only, jangan gunakan awalan NEXT_PUBLIC)
   - `ADMIN_EMAIL` = email admin yang kamu buat di Supabase Auth
   - `DEVICE_API_KEY` = buat string acak panjang yang hanya kamu simpan sendiri
6. Deploy. Jika mengubah environment variable, lakukan redeploy.
7. Pastikan halaman utama dan `/api/status` dapat dibuka. Awalnya status sensor belum aktif, sehingga slot tidak dapat dipesan sampai ESP32 mengirim pembacaan valid.

## 5. Siapkan Arduino IDE
1. Pasang board package ESP32 by Espressif.
2. Install library: ArduinoJson, ESP32Servo, Adafruit GFX Library, Adafruit SSD1306.
3. Buka `esp32/PARKWISE_ESP32_V5.ino`.
4. Isi `WIFI_SSID`, `WIFI_PASSWORD`, `BASE_URL` dengan domain Vercel tanpa slash di belakang, dan `DEVICE_KEY` sama persis dengan `DEVICE_API_KEY`.
5. Pilih board ESP32 Dev Module dan port yang benar, lalu upload.
6. OLED menampilkan status tiga sensor. Buka Serial Monitor 115200 untuk pengecekan tambahan.

## 6. Akun admin
Buka `/admin-login`, masuk dengan email dan password user Supabase Auth yang sudah dibuat. Server akan memeriksa email harus sama dengan `ADMIN_EMAIL`. Tidak ada halaman pendaftaran admin publik.

## 7. Alur penggunaan
1. ESP32 mengirim jarak sensor ke API.
2. Slot yang valid dan kosong tampil hijau; setelah tiket dibuat, status menjadi kuning/dipesan.
3. Perintah servo OPEN dikirim ke ESP32.
4. QR berisi tautan tiket. Scan dengan HP untuk membuka navigasi dan voice guide.
5. Ketika jarak <= 20 cm, slot dianggap terisi/merah.
6. Ketika jarak kembali > 20 cm selama beberapa pembacaan, status kembali kosong.

## 8. Kalibrasi penting
- Ambang 20 cm hanyalah nilai awal. Sesuaikan dengan tinggi sensor, dimensi mobil miniatur, dan jarak sensor ke permukaan.
- Pasang sensor agar menghadap area kendaraan dan tidak saling mengganggu. Firmware membaca sensor bergantian.
- Pastikan area kosong menghasilkan jarak stabil yang valid. Timeout sensor tidak akan dianggap sebagai slot kosong.
- Jalur navigasi di `ticket.js` dan denah SVG di `ticket.html` adalah skema prototipe, bukan pemetaan GPS. Ubah koordinat jalur jika bentuk maket parkirmu berbeda.
- Browser hanya dapat menggunakan suara yang tersedia di perangkat. Tombol Dengarkan mengaktifkan suara setelah interaksi pengguna. Suara perempuan Indonesia dipilih jika tersedia; jika tidak, browser memakai suara Indonesia yang tersedia.

## 9. Batasan versi prototipe dan pengujian
Paket ini merupakan fondasi implementasi dan belum diuji pada perangkat fisik atau akun Vercel/Supabase milikmu. Uji satu per satu: database, API status, pembacaan sensor, servo, OLED, QR, navigasi, dan admin. Servo command memakai antrean sederhana; jika ESP32 mati saat command berstatus processing, periksa antrean di tabel `servo_commands` dan ubah command tersebut menjadi failed/done sebelum uji ulang. Firmware menggunakan `setInsecure()` untuk TLS agar mudah diuji pada prototipe; ini tidak ideal untuk produksi. Gunakan validasi sertifikat TLS sebelum dipakai secara publik.

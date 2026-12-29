# Persona 5 Royal — Tema Spicetify

> [!WARNING]
> **Masih dalam pengembangan.** Kemungkinan masih banyak bug, dan tampilan bisa berubah di setiap update. Menemukan bug? [Buka issue](https://github.com/mfayaadh/spicetify-persona5/issues) dan sertakan screenshot.

[English](README.md)

![Pratinjau tema Persona 5 Royal](preview.png)

Tema **Persona 5 Royal** tidak resmi untuk Spotify, dibuat dengan [Spicetify](https://spicetify.app). Merah, hitam dan putih, digunting dan ditempel seperti calling card.

> **Versi uji.** Versi ini dibagikan secara pribadi untuk dites. Kirim masukan (screenshot sangat membantu) ke orang yang memberikannya kepada Anda.

## Fitur

- **Library seperti menu battle.** Setiap playlist adalah tag hitam berbingkai putih yang sedikit miring. Playlist yang disorot mendapat shard merah, huruf pertama emas dan penunjuk putih.
- **Weakness hit saat play.** Tekan play atau skip, lalu judul lagu dan artis muncul merobek layar seperti weakness hit P5, sementara layar di belakangnya meredup. Saat pause, muncul **HOLD UP!**
- **Panel tengah seperti calling card.** Judul seksi berupa huruf ransom di balon ucapan. Kartu berupa foto yang ditempel miring dengan tag nama hitam. Daftar lagu berada di alas hitam solid supaya tetap mudah dibaca.
- **Panel Confidant.** Setiap bagian sidebar kanan berupa kotak profil berbingkai merah tebal. Cover album menjadi kartu Arcana di bawah player.
- **Kalender P5.** Menampilkan tanggal, waktu dan cuaca. Klik untuk ganti scene.
- **Delapan scene:** Royal, Tokyo Skyline, Shibuya Crossing, Phantom Billboards, Phantom, Mementos, Velvet Room dan Calling Card.
- **Pengaturan:** menu profil → **Persona 5 Royal**. Pilihannya: Album colors, Animations, Song cut-in dan Page transition. Animations off mempertahankan tampilan tapi menghentikan gerakan.

## Cara install

**Marketplace (paling mudah):** di Spotify buka **Marketplace** → **Themes**, cari **Persona 5 Royal**, lalu **Install**. Butuh [Spicetify](https://spicetify.app) dan [Marketplace](https://github.com/spicetify/marketplace) terlebih dahulu.

## Cara install (dari zip uji)

Butuh Spotify dari spotify.com (versi Microsoft Store tidak bisa diberi tema) dan [Spicetify](https://spicetify.app).

1. **Install Spicetify** kalau belum punya.
   - Windows, di PowerShell:
     ```powershell
     iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
     ```
   - macOS / Linux:
     ```sh
     curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
     ```
2. **Ekstrak** `spicetify-persona5-test.zip` di mana saja.
3. **Jalankan installer** dari folder hasil ekstrak.
   - Windows: buka PowerShell di folder itu lalu jalankan:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\install.ps1
     ```
   - macOS / Linux:
     ```sh
     ./install.sh
     ```
4. Spotify akan restart dengan tema ini.

## Kembali ke tema lama

```sh
spicetify config current_theme <nama tema lama>
spicetify apply
```

Kalau sebelumnya memakai Marketplace, nama tema lamanya `marketplace`. Untuk menghapus semua tema, jalankan `spicetify restore`.

## Kredit

- Persona 5 Royal © ATLUS / SEGA. Ini proyek fan tidak resmi, tidak berafiliasi dengan dan tidak didukung oleh ATLUS atau SEGA.
- Latar Shibuya Crossing: fan art bertanda "nono.".
- Font: Anton, Abril Fatface, Bowlby One dan Barlow Condensed (SIL Open Font License) serta Special Elite (Apache License 2.0), dimuat dari Google Fonts.
- Bintang, tepi sobek, pola, kalender dan cut-in digambar oleh skrip di `tools/`.

## Untuk developer

`Persona5/user.css` adalah file hasil build, jadi jangan diedit langsung. Edit `tools/build/user.tpl.css`, lalu jalankan:

```sh
python3 tools/build/build.py
```

Lihat `tools/art/README.md` untuk generator artwork.

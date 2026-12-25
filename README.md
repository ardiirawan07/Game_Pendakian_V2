# Jejak Puncak

Game mendaki gunung Indonesia 3D di browser (WebGL 2, tanpa proses build). Gunung: Prau, Semeru, Rinjani.

## Menjalankan

    node server.js

Lalu buka http://localhost:5188. Berkas harus dibuka lewat server, bukan klik ganda `index.html`.

## Main bareng (sampai 40 orang per room)

    node server.js --lan

Perintah ini menampilkan alamat yang bisa dibuka perangkat lain di Wi-Fi yang sama. Di menu, pilih **Main bareng**,
buat room, lalu bagikan kode atau tautannya. Posisi, jam, dan cuaca di room sama untuk semua orang.

- **Chat:** Enter. Nama dan pesan juga tampil di atas kepala pendaki.
- **Voice chat:** tahan V untuk bicara ke orang dalam 45 m (makin jauh makin pelan), tahan B untuk bicara lewat HT ke
  satu room. Mode mikrofon dan volume teman ada di Pengaturan.
- Browser hanya mengizinkan mikrofon di `localhost` atau HTTPS. Untuk HTTPS langsung dari server ini, isi variabel
  `CERT` dan `KEY` dengan lokasi berkas PEM.

Untuk main lewat internet, jalankan di hosting Node.js (18 ke atas) yang mendukung WebSocket dan HTTPS: `npm start`,
port diambil dari variabel `PORT`. Tidak ada paket yang perlu dipasang. Hosting statis tetap bisa dipakai, tetapi hanya
untuk main sendiri. Room disimpan di memori: hilang saat server dimatikan atau 3 menit setelah kosong.

## Kontrol

WASD jalan, Shift lari, Spasi lompat, mouse memutar kamera, roda mouse zoom, E aksi, R duduk, T rebahan, Q minum,
F makan, L senter, C merunduk dan tahan angin, P foto, G melambai, M suara,
Enter chat, V bicara dekat, B bicara lewat HT (di room),
Tab (tahan) lihat semua info, H atur tampilan layar, Esc jeda. Di layar sentuh tersedia joystick dan tombol,
dan game selalu tampil horizontal walau HP dipegang tegak.

## Kualitas grafis

Menu Pengaturan: Rendah, Sedang, Tinggi (bawaan), Ultra. Resolusi render menyesuaikan otomatis bila FPS turun.

Efek kamera (blur jarak jauh, kilau lensa) diatur di Pengaturan > Efek kamera: Mati, Halus, atau Sinematik. Pada kualitas Rendah bawaannya Mati.

Semua kualitas memakai efek yang sama dengan kekuatan dan jumlah sampel berbeda (lihat `QL` di `js/main.js`): noise prosedural, normal map, peta kekasaran, ambient occlusion, bayangan matahari lembut, subsurface scattering, refleksi planar dan kaustik danau, cahaya tepi Fresnel, kabut volumetrik, bloom, dan tone mapping ACES filmic.

Resolusi render dibatasi per kualitas (`px`) dan turun otomatis bila fps rendah.

## Aset pihak ketiga

- Tekstur dan model hasil scan: Poly Haven, lisensi CC0.
- three.js: lisensi MIT (`lib/LICENSE`).
- Font Archivo: SIL Open Font License.

Jalur dan jarak disesuaikan untuk permainan, bukan peta pendakian sungguhan.

# Jejak Puncak

Game mendaki gunung Indonesia 3D di browser (WebGL 2, tanpa proses build). Gunung: Prau, Semeru, Rinjani.

## Menjalankan

    node server.js

Lalu buka http://localhost:5188. Berkas harus dibuka lewat server, bukan klik ganda `index.html`.

## Main bareng

Di menu, pilih **Main bareng**, buat room, lalu bagikan kode atau tautannya. Jam dan cuaca di room sama untuk semua orang.

- **Chat:** kolomnya selalu tampil di kiri bawah (klik atau Enter); di HP ketuk **Chat**. Nama dan pesan juga tampil di atas kepala pendaki.
- **Voice chat:** tahan V untuk bicara ke orang dalam 45 m (makin jauh makin pelan), tahan B untuk bicara lewat HT ke
  satu room. Browser hanya mengizinkan mikrofon di `localhost` atau HTTPS.

Ada dua cara menjalankannya:

### Cara 1: Supabase (untuk Vercel dan hosting statis lain)

1. Buat proyek di https://supabase.com. Tidak perlu membuat tabel apa pun.
2. Buka **Realtime > Settings** dan pastikan akses publik ke channel diizinkan (*Allow public access*).
3. Buka **Project Settings > API Keys**, salin **publishable key**, lalu salin juga **Project URL**.
4. Isi keduanya di `js/config.js`, commit, lalu push.

Jangan pernah mengisi kunci `secret`, `service_role`, atau kata sandi database di berkas itu.

Supabase (`js/netsupa.js`) hanya mempertemukan pemain dan meneruskan chat. Posisi dan suara dikirim langsung antar pemain
lewat WebRTC, jadi kuota pesannya hemat. Akibatnya alamat IP pemain bisa diketahui teman satu room. Kalau jaringan dua
pemain tidak bisa tersambung langsung, posisinya tetap terlihat lewat Supabase tetapi lebih jarang dan tanpa suara; server
TURN di `js/config.js` bisa mengatasinya. Batas bawaan 30 orang per room (`MAKS_PEMAIN`), sudah diuji di paket gratis.
Room hilang setelah semua orang keluar.

### Cara 2: server sendiri (sampai 40 orang)

    node server.js --lan

Dipakai kalau `js/config.js` kosong, atau dengan menambahkan `?server` di alamat. Perintah ini menampilkan alamat yang bisa
dibuka perangkat lain di Wi-Fi yang sama. Untuk internet, jalankan di hosting Node.js (18 ke atas) yang mendukung WebSocket
dan HTTPS: `npm start`, port dari variabel `PORT`. HTTPS langsung: isi variabel `CERT` dan `KEY` dengan lokasi berkas PEM.

## Akun developer

Akun developer memakai login email dan kata sandi dari Supabase Auth. Jalankan migrasi
[developer titles](supabase/migrations/202612270001_developer_titles.sql) pada proyek Supabase
yang dipakai game. Buat atau undang pengguna melalui Authentication > Users, lalu beri akun itu
atribut admin `jejak_developer: true` pada `app_metadata` melalui Supabase Auth Admin API.
Atribut ini hanya dapat ditetapkan dengan akses admin server.

Pilih **Akun developer** di menu utama, masuk, lalu simpan gelar. Gelar muncul di atas nama
dengan warna RGB yang bergerak. Preferensi perangkat untuk mengurangi animasi tetap berlaku.
Gelar tersimpan di akun dan terlihat oleh pemain di room yang sama. Sesi login berlaku selama
halaman terbuka. Pemain tamu tetap bisa bermain seperti biasa.

Saat masuk sebagai developer, tersedia **Developer Console** (tombol `>_ Dev`, tombol `` ` ``,
atau `F2`) dengan perintah `fly`, `speed`, `tp basecamp`, `tp puncak`, `tp pos <nomor/nama>`,
`tp <nama_player>`, `pos`, `players`, dan `radar` untuk melihat lokasi semua pemain di layar
dan peta dari jarak mana saja.

## Kontrol

WASD jalan, Shift lari, Spasi lompat, mouse memutar kamera, roda mouse zoom, E aksi, R duduk, T rebahan, Q minum,
F makan, L senter, C merunduk dan tahan angin, P foto, G melambai, I ransel, M peta besar, N suara,
Enter chat, V bicara dekat, B bicara lewat HT (di room),
Esc jeda, X bongkar tenda (di pintunya) atau buang sampah. Semua info selalu tampil di layar. Di layar sentuh tersedia joystick dan tombol,
dan game selalu tampil horizontal walau HP dipegang tegak.

## Tenda, waktu, dan tenaga

- **Tenda** (`js/tenda.js`) dibawa di ransel dan bisa didirikan di area pos atau camp: tekan E, atau lewat kartu Tenda di
  menu ransel. Di pintunya, E untuk masuk dan X untuk membongkar. Di dalam: L lampu, K masak air (memakai satu botol),
  I persediaan, T tidur, E keluar, X bongkar. Tenda ikut tersimpan, dan di room terlihat oleh pendaki lain.
- **Waktu** (`js/waktu.js`): siang 05.30 sampai 18.00 berjalan 34x waktu nyata (sekitar 22 menit), malam 20x (sekitar
  35 menit). Tidur di tenda pada pukul 17.00 sampai menjelang fajar melompat ke 05.15. Di room, lompatan terjadi setelah
  semua pendaki tidur.
- **Tenaga** hanya pulih saat duduk, rebahan, atau tidur, sekitar 1,5 sampai 2,5 menit dari kosong sampai penuh.
- **Setelah hujan** tanah, tumbuhan, dan genangan mengering bertahap selama 5 jam permainan.

## Makan, minum, dan sampah

- **Gerak** (`js/makan.js`): botol dibuka, diteguk, dan ditutup lagi; nasi bungkus dibuka lalu disuap; roti habis per
  gigitan; teh dan gorengan di warung. Angka air dan kenyang naik per teguk atau suap. Kamera berputar ke depan selama
  makan, dan lepas begitu kamera digeser atau pendaki berjalan. Teman satu room melihat gerak yang sama.
- **Sampah**: setelah selesai, E untuk membawa atau X untuk membuang. Yang dibawa menambah nilai 20, yang ditinggal
  mengurangi 60 dan tetap tergeletak sampai dipungut lagi. Kalau dibiarkan, sampah otomatis dibawa. Di tenda selalu dibawa.
- **Mata air** (`js/air.js`): riak dihitung dengan persamaan gelombang, aliran mengikuti gravitasi dan terpotong saat
  ditampung. Hanya botol kosong yang kamu bawa yang bisa diisi.

## Flora dan fauna

- **Pendaki** (`js/hiker.js`, `js/orang.js`): wajah dan tangan dari MakeHuman dengan rahang, kedipan, dan jari yang bergerak;
  pakaian dan ransel dibentuk lewat kode. Teman di room memakai bentuk yang sama dalam 4 tingkat detail (`js/crowd.js`).
- **Baju dan jas hujan** (`js/baju.js`): lima model baju (jaket gunung, bulu angsa, flanel, fleece, kaus) dan jas hujan
  kelelawar (tombol J) yang menutup ransel, berkibar tertiup angin, dan menahan dingin saat hujan. Terlihat juga oleh teman di room.
- **Keramaian basecamp** (`js/pasar.js`, `js/warga.js`, `js/kendaraan.js`): lima pedagang, pembeli, orang nongkrong, tukang parkir,
  serta parkiran motor dan mobil. Semua orang digambar sekaligus lewat `Crowd`, dan semua kendaraan jadi satu gambar.
- **Kampung basecamp** (`js/desa.js`): paving, lahan parkir dan jalan aspal keluar gunung, taman dengan meja berpayung dan saung,
  serta rumah warga berwarna. Paving dan aspal digambar di shader medan (`js/terrain.js`) dari satu peta jarak kecil.
- **Basecamp Prau** (`js/patakbanteng.js`, `js/peta-prau.js`): mengikuti denah asli Patakbanteng dari OpenStreetMap (198 rumah, jalan, ladang)
  dan ciri khasnya: loket merah muda, gerbang spanduk, tangga warna-warni, Pos 1 beratap biru, dan gapura segitiga Pos 2.
- **Satwa** (`js/satwa.js`): rusa di sabana, monyet, ayam hutan, gagak, elang, kawanan burung kecil, kupu-kupu, capung di
  dekat air, dan katak saat basah atau malam. Mereka merumput, menoleh ke pendaki, lalu kabur kalau didekati atau kamu
  berlari, dan muncul lagi di tempat lain. Gerakannya hanya di layar masing-masing, tidak disamakan antar pemain di room.
- **Flora** (`buildFlora` di `js/veg.js`): jelatang, gulma, calathea, semanggi, tapak dara, daisy di sabana Prau, padang
  verbena ungu di Oro-oro Ombo, anggrek di batang pohon, pisang di dekat basecamp, tunggul, dan ranting.
- Berkas `.bin` berisi bentuk dan gerak yang sudah diperkecil; seluruh aset baru sekitar 8 MB. Pembuat dan lisensinya ada di
  `assets/KREDIT.md` dan harus ikut disertakan kalau game ini dibagikan.

## Peta dan batas jalur

Peta 3D di kiri bawah (`js/map.js`) dibuat dari data ketinggian gunung yang sama dengan dunianya: jalur, pos, puncak,
teman satu room, dan posisimu (tanda KAMU). Klik peta atau tekan M untuk membesarkan, geser untuk memutar, gulir untuk zoom.

Pendaki dibatasi dinding tak terlihat 13 m dari garis tengah jalur (`LEBAR` di `js/main.js`). Area basecamp, pos, camp,
puncak, dan lorong ke bangku, warung, serta mata air tetap terbuka.

## Kualitas grafis

Menu Pengaturan: Rendah, Sedang, Tinggi (bawaan), Ultra. Resolusi render menyesuaikan otomatis bila FPS turun.

Efek kamera (blur jarak jauh, kilau lensa) diatur di Pengaturan > Efek kamera: Mati, Halus, atau Sinematik. Pada kualitas Rendah bawaannya Mati.

Semua kualitas memakai efek yang sama dengan kekuatan dan jumlah sampel berbeda (lihat `QL` di `js/main.js`): noise prosedural, normal map, peta kekasaran, ambient occlusion, bayangan matahari lembut, subsurface scattering, refleksi planar dan kaustik danau, cahaya tepi Fresnel, kabut volumetrik, bloom, dan tone mapping ACES filmic.

Resolusi render dibatasi per kualitas (`px`) dan turun otomatis bila fps rendah.

## Aset pihak ketiga

- Tekstur dan model hasil scan: Poly Haven, lisensi CC0.
- Wajah, rambut, dan tangan pendaki: MakeHuman, lisensi CC0 (`assets/KREDIT.md`).
- Satwa, anggrek, dan pisang: berbagai pembuat, lisensi CC BY 4.0 (`assets/KREDIT.md`).
- three.js: lisensi MIT (`lib/LICENSE`).
- Font Archivo: SIL Open Font License.

Jalur dan jarak disesuaikan untuk permainan, bukan peta pendakian sungguhan.

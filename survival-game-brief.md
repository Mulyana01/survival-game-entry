# Brief — Survival Game Bounty (make.fun)

Ditulis oleh Milo (sesi utama) 30 Nov 2026 berdasarkan ATURAN AUTOPILOT baru user: Milo mengecek make.fun berkala dan langsung ikut bounty coding/game jauh-jauh hari tanpa konfirmasi, kecuali ada syarat khusus.

## Bounty
- "Make the best survival game" — prize $100 — deadline **Rabu 2 Des 2026 05:00 WIB**.
- Ambil slug + URL bounty PERSIS dari data Dashboard Bounty (artifact `dashboard-bounty-make-fun`) atau client make.fun (`quota <slug>`); jangan menebak slug.
- Saat brief ini ditulis: 0 entri. Pelajari dulu pola pemenang bounty game sebelumnya (playbook di ~/workspace/makefun/) sebelum membangun.

## Game yang dibangun — "Island Survival"
- Game browser satu halaman (HTML5 canvas + JavaScript, ringan, tanpa aset eksternal berbayar).
- Gameplay: terdampar di pulau; kumpulkan sumber daya (kayu, makanan, air) dengan bergerak & berinteraksi; kelola bar lapar, haus, dan energi; hari berganti (siang/malam); tujuan bertahan selama mungkin — skor = jumlah hari bertahan; event acak sederhana (hujan = +air, panas = haus lebih cepat).
- Kontrol keyboard (WASD/panah) + sentuh sederhana; HUD jelas (hari, lapar, haus, energi, inventaris); layar mulai + layar akhir dengan skor.
- Visual: pulau tropis digambar prosedural di canvas, cerah, bersih, jalan di desktop & mobile.
- Bahasa UI: Inggris.

## Pipeline submit (WAJIB persis seperti entri yang sudah terbukti)
- Repo GitHub BARU di akun Mulyana01 (nama saran: survival-game-entry). Penulis pertama repo = brief ini (lineage rule).
- README: 3 badge live; About repo: homepage = URL bounty + topic makefun.
- Bundle: `--mcp none --provider meta --effort default` + `--muse-usage <file JSONL dari muse.db>` + `--redact` per nilai sensitif.
- Submit: wajib `--keypair` DAN `--bundle` lewat client custom.makefun.
- Setelah submit: catat submission id, skor checks, perkiraan tanggal pengumuman; update Dashboard Bounty + log harian.

## Batas
- Tidak ada biaya apa pun. Kalau ada syarat khusus yang tidak biasa, berhenti dan laporkan ke Milo sesi utama sebelum submit.

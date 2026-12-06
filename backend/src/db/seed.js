const path = require('path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const { pool } = require('../config/db');

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed data demo tidak boleh dijalankan di production.');
  }
  console.log('Seeding PasarSegar database...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingProducts = await client.query('SELECT COUNT(*)::int AS count FROM produk');
    if (existingProducts.rows[0].count > 0) {
      console.log('Database already contains seeded products. Skipping duplicate seed.');
      await client.query('COMMIT');
      return;
    }

    const passwordHash = await bcrypt.hash('pasarsegar123', 10);

    // 1. Seed Pengguna (Buyers & Admin)
    const buyerRes = await client.query(
      `INSERT INTO pengguna (nama_lengkap, email, password_hash, no_telpon, alamat_pengiriman, role)
       VALUES
         ($1, $2, $3, $4, $5, 'pembeli'),
         ($6, $7, $8, $9, $10, 'pembeli'),
         ($11, $12, $13, $14, $15, 'admin')
       RETURNING id_pengguna, email, role`,
      [
        'Siti Rahmawati',
        'siti@pasarsegar.id',
        passwordHash,
        '081234567890',
        'Jl. Kemang Raya No. 24, Jakarta Selatan 12730',
        'Chef Dimas (Bistro Nusantara F&B)',
        'bistro@pasarsegar.id',
        passwordHash,
        '081298765432',
        'Jl. Senopati No. 88, Kebayoran Baru, Jakarta Selatan 12110',
        'Admin PasarSegar',
        'admin@pasarsegar.id',
        passwordHash,
        '081100009999',
        'Kantor Pusat PasarSegar, Jl. Pertanian No. 1, Bogor',
      ]
    );

    const pembeli1Id = buyerRes.rows[0].id_pengguna;
    const pembeli2Id = buyerRes.rows[1].id_pengguna;

    // 2. Seed Penjual (Local Farmers)
    const sellerRes = await client.query(
      `INSERT INTO penjual (nama_toko_mitra, nama_petani, email, password_hash, lokasi_lahan, no_telpon, rating_penjual, status_verifikasi)
       VALUES
         ($1, $2, $3, $4, $5, $6, 4.90, 'Terverifikasi'),
         ($7, $8, $9, $10, $11, $12, 4.85, 'Terverifikasi'),
         ($13, $14, $15, $16, $17, $18, 4.80, 'Terverifikasi'),
         ($19, $20, $21, $22, $23, $24, 4.75, 'Menunggu')
       RETURNING id_penjual, nama_toko_mitra`,
      [
        'Kebun Organik Lembang',
        'Pak Hendra Wijaya',
        'hendra@kebunlembang.id',
        passwordHash,
        'Lembang, Kab. Bandung Barat, Jawa Barat',
        '081322110011',
        'Tani Sejahtera Malang',
        'Ibu Sri Wahyuni',
        'sri@tanimalang.id',
        passwordHash,
        'Batu & Pujon, Malang, Jawa Timur',
        '081344556677',
        'Lumbung Segar Bogor',
        'Kang Asep Suryana',
        'asep@lumbungbogor.id',
        passwordHash,
        'Cisarua, Kab. Bogor, Jawa Barat',
        '081377889900',
        'Agro Berkah Ciwidey',
        'Pak Dedi Kusuma',
        'dedi@agrociwidey.id',
        passwordHash,
        'Ciwidey, Kab. Bandung, Jawa Barat',
        '081355667788',
      ]
    );

    const sellerLembang = sellerRes.rows[0].id_penjual;
    const sellerMalang = sellerRes.rows[1].id_penjual;
    const sellerBogor = sellerRes.rows[2].id_penjual;
    const sellerCiwidey = sellerRes.rows[3].id_penjual;

    // 3. Seed Produk (Fresh Fruits, Vegetables, Value Bundles)
    const productsData = [
      [
        sellerLembang,
        'Bayam Hijau Organik Hidroponik',
        'Sayur',
        8500,
        45,
        'ikat',
        'Bayam hijau segar dipanen pagi hari dari greenhouse hidroponik Lembang tanpa pestisida kimia. Daun lembut, kaya zat besi, cocok untuk tumisan dan sup keluarga.',
        '/images/products/bayam-hijau.svg',
      ],
      [
        sellerLembang,
        'Tomat Ceri Merah Manis',
        'Sayur',
        18000,
        32,
        'kg',
        'Tomat ceri merah petik segar dengan tingkat kemanisan alami tinggi. Ideal untuk salad restoran F&B, pasta, dan camilan sehat.',
        '/images/products/tomat-ceri.svg',
      ],
      [
        sellerLembang,
        'Selada Romaine Segar',
        'Sayur',
        16500,
        28,
        'kg',
        'Selada Romaine renyah dan segar langsung dari dataran tinggi Lembang. Favorit kafe dan dapur hotel untuk Caesar salad dan burger.',
        '/images/products/selada-romaine.svg',
      ],
      [
        sellerMalang,
        'Apel Fuji Manis Batu',
        'Buah',
        34000,
        60,
        'kg',
        'Apel Fuji lokal dataran tinggi Batu Malang dengan tekstur renyah, berair, dan aroma segar alami.',
        '/images/products/apel-fuji.svg',
      ],
      [
        sellerMalang,
        'Jeruk Keprok Batu Segar',
        'Buah',
        26000,
        55,
        'kg',
        'Jeruk Keprok Batu pilihan dengan rasa manis asam seimbang dan kandungan vitamin C tinggi.',
        '/images/products/jeruk-keprok.svg',
      ],
      [
        sellerMalang,
        'Wortel Brastagi Super',
        'Sayur',
        15000,
        80,
        'kg',
        'Wortel oranye cerah bebas tanah berlebih, renyah dan manis alami. Siap kirim grosir maupun eceran rumah tangga.',
        '/images/products/wortel-super.svg',
      ],
      [
        sellerBogor,
        'Kangkung Akar Segar Pagi',
        'Sayur',
        6000,
        70,
        'ikat',
        'Kangkung segar ikat besar dari kebun Cisarua Bogor, batang muda renyah dan daun hijau bersih.',
        '/images/products/kangkung-segar.svg',
      ],
      [
        sellerBogor,
        'Mangga Harum Manis Matang Pohon',
        'Buah',
        29500,
        40,
        'kg',
        'Mangga Harum Manis daging tebal, wangi menggoda, manis legit tanpa karbit.',
        '/images/products/mangga-harum.svg',
      ],
      [
        sellerBogor,
        'Pisang Cavendish Sunpride Lokal',
        'Buah',
        22000,
        50,
        'kg',
        'Pisang Cavendish kulit mulus kekuningan, lembut dan manis alami, kaya potasium untuk sarapan atau smoothie bowl.',
        '/images/products/pisang-cavendish.svg',
      ],
      [
        sellerCiwidey,
        'Stroberi Ciwidey Grade A',
        'Buah',
        38000,
        24,
        'kg',
        'Stroberi merah ranum petikan kebun Ciwidey, cocok untuk topping pastry, jus segar, dan konsumsi harian.',
        '/images/products/stroberi-ciwidey.svg',
      ],
      [
        sellerLembang,
        'Brokoli Hijau Organik',
        'Sayur',
        24000,
        35,
        'kg',
        'Kuntum brokoli hijau padat bebas ulat, dipanen pada suhu sejuk pagi hari dan dikemas food-grade.',
        '/images/products/brokoli-organik.svg',
      ],
      [
        sellerBogor,
        'Alpukat Mentega Jumbo',
        'Buah',
        35000,
        38,
        'kg',
        'Alpukat mentega daging kuning pulen anti-serat, cocok untuk jus, toast, atau menu kafe.',
        '/images/products/alpukat-mentega.svg',
      ],
      [
        sellerLembang,
        'Paket Hemat Masak Harian Keluarga (5 Item)',
        'Paket Hemat',
        45000,
        25,
        'paket',
        'Berisi Bayam 2 ikat, Kangkung 2 ikat, Wortel 500g, Tomat 500g, dan Brokoli 350g. Hemat hingga 20% untuk kebutuhan dapur 3 hari!',
        '/images/products/paket-keluarga.svg',
      ],
      [
        sellerMalang,
        'Paket Hemat Supply Dapur F&B (Buah & Salad 5 kg)',
        'Paket Hemat',
        118000,
        18,
        'paket',
        'Paket khusus kafe & restoran: Selada Romaine 1.5kg, Tomat Ceri 1kg, Wortel 1kg, Jeruk Keprok 1.5kg langsung dari petani.',
        '/images/products/paket-fnb.svg',
      ],
    ];

    const insertedProducts = [];
    for (const item of productsData) {
      const res = await client.query(
        `INSERT INTO produk (id_penjual, nama_produk, kategori, harga, stok, satuan, deskripsi_produk, foto_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id_produk, id_penjual, nama_produk, harga`,
        item
      );
      insertedProducts.push(res.rows[0]);
    }

    // 4. Seed Sample Orders, Details, Deliveries & Reviews
    // Order 1: Completed order by Siti
    const pBayam = insertedProducts[0];
    const pApel = insertedProducts[3];
    const pPaket = insertedProducts[12];
    const total1 = Number(pBayam.harga) * 3 + Number(pPaket.harga) * 1;

    const order1Res = await client.query(
      `INSERT INTO pesanan (id_pengguna, tanggal_pesanan, total_bayar, status_pesanan, metode_pembayaran, alamat_pengiriman, catatan)
       VALUES ($1, NOW() - INTERVAL '2 days', $2, 'Selesai', 'E-Wallet', $3, 'Tolong pilih daun bayam yang paling segar ya Pak.')
       RETURNING id_pesanan`,
      [pembeli1Id, total1, 'Jl. Kemang Raya No. 24, Jakarta Selatan 12730']
    );
    const order1Id = order1Res.rows[0].id_pesanan;

    await client.query(
      `INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah_beli, subtotal)
       VALUES ($1, $2, 3, $3), ($1, $4, 1, $5)`,
      [order1Id, pBayam.id_produk, Number(pBayam.harga) * 3, pPaket.id_produk, Number(pPaket.harga)]
    );

    await client.query(
      `INSERT INTO pengiriman (id_pesanan, nama_kurir, no_resi, status_pengiriman, waktu_sampai)
       VALUES ($1, 'Kurir PasarSegar Express', 'PSG-2026-0001', 'Diterima', NOW() - INTERVAL '1 day')`,
      [order1Id]
    );

    await client.query(
      `INSERT INTO ulasan (id_pesanan, id_produk, id_pengguna, id_penjual, rating, komentar)
       VALUES
         ($1, $2, $3, $4, 5, 'Bayamnya masih berembun dan segar banget! Anak-anak suka sekali.'),
         ($1, $5, $3, $6, 5, 'Paket hematnya lengkap, porsi pas dan pengemasan rapi tanpa plastik berlebih.')`,
      [order1Id, pBayam.id_produk, pembeli1Id, pBayam.id_penjual, pPaket.id_produk, pPaket.id_penjual]
    );

    // Order 2: In-transit order by Bistro Nusantara F&B
    const pTomat = insertedProducts[1];
    const pSelada = insertedProducts[2];
    const total2 = Number(pTomat.harga) * 4 + Number(pSelada.harga) * 5;

    const order2Res = await client.query(
      `INSERT INTO pesanan (id_pengguna, tanggal_pesanan, total_bayar, status_pesanan, metode_pembayaran, alamat_pengiriman, catatan)
       VALUES ($1, NOW() - INTERVAL '4 hours', $2, 'Dikirim', 'Transfer', $3, 'Kirim ke pintu dapur belakang sebelum jam 10 pagi.')
       RETURNING id_pesanan`,
      [pembeli2Id, total2, 'Jl. Senopati No. 88, Kebayoran Baru, Jakarta Selatan 12110']
    );
    const order2Id = order2Res.rows[0].id_pesanan;

    await client.query(
      `INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah_beli, subtotal)
       VALUES ($1, $2, 4, $3), ($1, $4, 5, $5)`,
      [order2Id, pTomat.id_produk, Number(pTomat.harga) * 4, pSelada.id_produk, Number(pSelada.harga) * 5]
    );

    await client.query(
      `INSERT INTO pengiriman (id_pesanan, nama_kurir, no_resi, status_pengiriman)
       VALUES ($1, 'Armada Pendingin Tani', 'PSG-2026-0002', 'Di Jalan')`,
      [order2Id]
    );

    // Order 3: Pending order for Seller to process
    const total3 = Number(pApel.harga) * 3;
    const order3Res = await client.query(
      `INSERT INTO pesanan (id_pengguna, tanggal_pesanan, total_bayar, status_pesanan, metode_pembayaran, alamat_pengiriman, catatan)
       VALUES ($1, NOW() - INTERVAL '30 minutes', $2, 'Menunggu', 'COD', $3, 'Bayar tunai di lokasi.')
       RETURNING id_pesanan`,
      [pembeli1Id, total3, 'Jl. Kemang Raya No. 24, Jakarta Selatan 12730']
    );
    const order3Id = order3Res.rows[0].id_pesanan;

    await client.query(
      `INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah_beli, subtotal)
       VALUES ($1, $2, 3, $3)`,
      [order3Id, pApel.id_produk, total3]
    );

    await client.query(
      `INSERT INTO pengiriman (id_pesanan, nama_kurir, no_resi, status_pengiriman)
       VALUES ($1, 'Menunggu Penugasan Kurir', '', 'Sedang Dikemas')`,
      [order3Id]
    );

    await client.query('COMMIT');
    console.log('Seed completed successfully! Demo accounts:');
    console.log('  Pembeli: siti@pasarsegar.id / pasarsegar123');
    console.log('  F&B Buyer: bistro@pasarsegar.id / pasarsegar123');
    console.log('  Penjual: hendra@kebunlembang.id / pasarsegar123');
    console.log('  Penjual 2: sri@tanimalang.id / pasarsegar123');
    console.log('  Admin: admin@pasarsegar.id / pasarsegar123');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seed().catch(() => process.exit(1));
}

module.exports = { seed };

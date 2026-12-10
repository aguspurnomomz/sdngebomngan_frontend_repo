import {
  ShieldAlert,
  Copyright,
  FileImage,
  HardDrive,
//   Trash2,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react'

export default function ExamImageTermsPage() {
  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      window.close()
    }
  }

  return (
    <div className="min-h-screen bg-tp-bg px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 rounded-xl border border-tp-border bg-white px-3.5 py-2 text-xs font-medium text-tp-muted hover:border-tp-green hover:text-tp-green"
          >
            <ArrowLeft size={14} /> Kembali
          </button>
          <span className="text-xs text-tp-muted">Pembaruan: Desember 2026</span>
        </div>

        {/* Header */}
        <div className="rounded-2xl border border-tp-border bg-white p-6 shadow-sm sm:p-8">
          <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-tp-green">
            Ketentuan Layanan Media Ujian
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-tp-text">
            Ketentuan & Pedoman Unggah Gambar Ujian
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-tp-muted">
            Pedoman ini mengatur standar konten, hak cipta, spesifikasi teknis, serta penggunaan
            kuota penyimpanan saat mengunggah dan mengelola aset gambar untuk keperluan evaluasi dan
            soal ujian di SkoolaGo.
          </p>
        </div>

        {/* 1. Larangan Konten */}
        <section className="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert size={18} />
            </div>
            <h2 className="text-base font-bold text-tp-text">
              1. Konten yang Dilarang
            </h2>
          </div>
          <p className="mt-3 text-sm text-tp-muted">
            Pengunggah (guru maupun admin sekolah) dilarang keras mengunggah gambar yang:
          </p>
          <ul className="mt-3 space-y-2 text-sm text-tp-text">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
              <span>
                Mengandung unsur <strong>SARA</strong> (Suku, Agama, Ras, dan Antargolongan),
                ujaran kebencian, diskriminasi, atau provokasi.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
              <span>
                Memuat konten pornografi, kekerasan eksplisit, perundungan, atau visual yang tidak
                pantas bagi peserta didik.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
              <span>
                Berisi promosi komersial, tautan spam, atau materi yang tidak berkaitan dengan
                kegiatan pembelajaran dan evaluasi ujian.
              </span>
            </li>
          </ul>
        </section>

        {/* 2. Hak Cipta & Sumber Gambar */}
        <section className="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <Copyright size={18} />
            </div>
            <h2 className="text-base font-bold text-tp-text">
              2. Hak Cipta & Tanggung Jawab Pengunggah
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-tp-text">
            <li className="flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-tp-green" />
              <span>
                Pastikan gambar merupakan karya pribadi, ilustrasi buatan sendiri, aset berlisensi
                bebas (seperti Creative Commons / domain publik), atau digunakan secara sah untuk
                keperluan evaluasi pendidikan.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-tp-green" />
              <span>
                Tidak diperkenankan mengunggah gambar berhak cipta secara tanpa izin atau gambar
                ber-watermark berbayar yang melanggar ketentuan pemegang hak cipta.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-tp-green" />
              <span>
                Tanggung jawab hukum atas keabsahan dan lisensi materi visual yang diunggah
                sepenuhnya berada pada pihak pengunggah dan institusi terkait.
              </span>
            </li>
          </ul>
        </section>

        {/* 3. Spesifikasi Teknis & Ukuran File */}
        <section className="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-tp-green">
              <FileImage size={18} />
            </div>
            <h2 className="text-base font-bold text-tp-text">
              3. Aturan Format & Ukuran Gambar
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-tp-border bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-tp-muted">Format Didukung</p>
              <p className="mt-1 text-sm font-bold text-tp-text">JPG, PNG, WebP, GIF</p>
            </div>
            <div className="rounded-xl border border-tp-border bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-tp-muted">Ukuran File Awal (Maksimal)</p>
              <p className="mt-1 text-sm font-bold text-tp-text">Maks. 10 MB sebelum kompresi</p>
            </div>
            <div className="rounded-xl border border-tp-border bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-tp-muted">Dimensi & Kompresi Otomatis</p>
              <p className="mt-1 text-sm font-bold text-tp-text">
                Sisi terpanjang maks. 1600 px (WebP)
              </p>
            </div>
            <div className="rounded-xl border border-tp-border bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-tp-muted">Ukuran Akhir Tersimpan</p>
              <p className="mt-1 text-sm font-bold text-tp-text">
                Target ≤ 500 KB (batas sistem 2 MB)
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-tp-muted">
            Sistem secara otomatis mengubah ukuran dan mengonversi gambar ke format WebP agar cepat
            dimuat oleh siswa saat ujian berlangsung. Jika gambar terlalu kompleks dan hasil
            kompresinya tetap melebihi 500 KB, unggahan akan ditolak dan perlu dikecilkan terlebih
            dahulu.
          </p>
        </section>

        {/* 4. Kuota Penyimpanan & Penghapusan */}
        <section className="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-sky-50 text-sky-600">
              <HardDrive size={18} />
            </div>
            <h2 className="text-base font-bold text-tp-text">
              4. Kuota Penyimpanan Sekolah & Penghapusan Aset
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-tp-text">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tp-green" />
              <span>
                Setiap gambar yang diunggah mengurangi sisa kuota penyimpanan sekolah aktif (kuota
                bawaan <strong>1 GB per sekolah</strong>, atau sesuai alokasi paket institusi).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tp-green" />
              <span>
                Gunakan kembali gambar yang sudah ada di tab <strong>Gambar saya</strong> atau{' '}
                <strong>Gambar sekolah</strong> untuk menghindari duplikasi dan menghemat kuota.
              </span>
            </li>
            <li className="flex items-start gap-2">
              {/* <Trash2 size={15} className="mt-0.5 shrink-0 text-tp-muted" /> */}
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tp-green" />
              <span>
                Gambar hanya dapat dihapus oleh pengunggah aslinya dan apabila{' '}
                <strong>tidak sedang digunakan di dalam soal ujian</strong>. Setelah dihapus,
                kapasitas penyimpanan sekolah otomatis berkurang sesuai ukuran file tersebut.
              </span>
            </li>
          </ul>
        </section>

        {/* Footer */}
        <div className="rounded-2xl border border-tp-border bg-white px-6 py-4 text-center text-xs text-tp-muted">
          Dengan mengunggah gambar ke pustaka media ujian, Anda menyatakan telah membaca dan
          menyetujui ketentuan di atas.
        </div>
      </div>
    </div>
  )
}
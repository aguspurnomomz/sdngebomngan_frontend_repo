import { useCallback, useEffect, useRef, useState } from 'react'
import { X, Search, Upload, Trash2, Check, ImageOff, Loader2 } from 'lucide-react'
import {
  listLibraryImages,
  deleteLibraryImage,
  getStorageUsage,
  type LibraryImage,
  type LibraryScope,
  type StorageUsage,
} from './imageLibraryApi'
import { uploadImage, validateImageFile } from './imageUploadHelper'

type Props = {
  open: boolean
  onClose: () => void
  /** Dipanggil dengan URL publik gambar yang dipilih. */
  onSelect: (url: string, image: LibraryImage) => void
  /** Sembunyikan tab "Sekolah" jika user tidak punya sekolah aktif. */
  allowSchoolTab?: boolean
}

const PAGE_SIZE = 24

const formatSize = (b: number) => {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`
  return `${Math.max(1, Math.round(b / 1024))} KB`
}

export default function ImageLibraryModal({
  open,
  onClose,
  onSelect,
  allowSchoolTab = true,
}: Props) {
  const [scope, setScope] = useState<LibraryScope>('mine')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [items, setItems] = useState<LibraryImage[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<LibraryImage | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [uploadingCount, setUploadingCount] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [usage, setUsage] = useState<StorageUsage | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)

  // debounce pencarian
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(
    async (p: number, replace: boolean) => {
      const rid = ++requestId.current
      setLoading(true)
      setError('')
      try {
        const res = await listLibraryImages({
          scope,
          q: debouncedSearch,
          page: p,
          limit: PAGE_SIZE,
        })
        if (rid !== requestId.current) return // respons usang
        setItems((prev) => (replace ? res.items : [...prev, ...res.items]))
        setHasMore(res.has_more)
        setPage(p)
      } catch (e: any) {
        if (rid === requestId.current) setError(e.message || 'Gagal memuat gambar')
      } finally {
        if (rid === requestId.current) setLoading(false)
      }
    },
    [scope, debouncedSearch]
  )

  const loadUsage = useCallback(() => {
    getStorageUsage()
      .then(setUsage)
      .catch(() => {}) // bar kuota bersifat tambahan, jangan ganggu modal
  }, [])

  useEffect(() => {
    if (open) loadUsage()
  }, [open, loadUsage])

  // muat ulang saat modal dibuka / tab / pencarian berubah
  useEffect(() => {
    if (!open) return
    setSelected(null)
    setConfirmDeleteId(null)
    load(1, true)
  }, [open, load])

  // tutup dengan Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files)
    if (!list.length) return
    setError('')
    const errors: string[] = []

    for (const file of list) {
      const invalid = validateImageFile(file)
      if (invalid) {
        errors.push(`${file.name}: ${invalid}`)
        continue
      }
      setUploadingCount((n) => n + 1)
      try {
        await uploadImage(file) // sudah otomatis terdaftar di library
      } catch (e: any) {
        errors.push(`${file.name}: ${e.message || 'gagal upload'}`)
      } finally {
        setUploadingCount((n) => n - 1)
      }
    }

    if (errors.length) setError(errors.join('\n'))
    loadUsage()
    if (scope !== 'mine') setScope('mine') // gambar baru ada di "Gambar saya"
    else load(1, true)
  }

  const handleDelete = async (img: LibraryImage) => {
    setDeletingId(img.id)
    setError('')
    try {
      await deleteLibraryImage(img.id)
      setItems((prev) => prev.filter((i) => i.id !== img.id))
      if (selected?.id === img.id) setSelected(null)
      loadUsage()
    } catch (e: any) {
      setError(e.message || 'Gagal menghapus gambar')
    } finally {
      setDeletingId(null)
      setConfirmDeleteId(null)
    }
  }

  const insert = (img: LibraryImage) => {
    onSelect(img.url, img)
    onClose()
  }

  if (!open) return null

  const quotaUsed = usage?.used_bytes ?? 0
  const quotaMax = usage?.quota_bytes ?? 0
  const quotaPct =
    usage?.has_quota && quotaMax > 0 ? Math.min(100, Math.round((quotaUsed / quotaMax) * 100)) : 0
  const quotaFull = !!usage?.has_quota && quotaMax > 0 && quotaUsed >= quotaMax

  const tabs: { key: LibraryScope; label: string }[] = [
    { key: 'mine', label: 'Gambar saya' },
    ...(allowSchoolTab ? [{ key: 'school' as const, label: 'Gambar sekolah' }] : []),
  ]

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Pustaka gambar"
    >
      <div
        className="relative flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:h-[80vh] sm:rounded-2xl"
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-tp-border px-5 py-3.5">
          <h2 className="text-sm font-semibold text-tp-text">Sisipkan gambar</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-tp-muted hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab + pencarian + upload */}
        <div className="flex flex-wrap items-center gap-3 border-b border-tp-border px-5 py-3">
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setScope(t.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  scope === t.key
                    ? 'bg-white text-tp-text shadow-sm'
                    : 'text-tp-muted hover:text-tp-text'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[160px] flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tp-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama file..."
              className="w-full rounded-lg border border-tp-border py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-tp-green/20"
            />
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) handleFiles(e.target.files)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingCount > 0 || quotaFull}
            className="inline-flex items-center gap-1.5 rounded-lg bg-tp-green px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {uploadingCount > 0 ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {uploadingCount > 0 ? `Mengunggah ${uploadingCount}...` : 'Unggah baru'}
          </button>
        </div>

        {usage?.has_quota && quotaMax > 0 && (
          <div className="border-b border-tp-border px-5 py-2.5">
            <div className="mb-1 flex items-center justify-between text-[11px] text-tp-muted">
              <span>Penyimpanan sekolah</span>
              <span>
                {formatSize(quotaUsed)} dari {formatSize(quotaMax)}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  quotaPct >= 90 ? 'bg-rose-500' : quotaPct >= 70 ? 'bg-amber-500' : 'bg-tp-green'
                }`}
                style={{ width: `${quotaPct}%` }}
              />
            </div>
            {quotaFull && (
              <p className="mt-1 text-[11px] text-rose-600">
                Penyimpanan penuh. Hapus gambar yang tidak dipakai atau hubungi admin untuk menambah kuota.
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="whitespace-pre-line border-b border-rose-100 bg-rose-50 px-5 py-2 text-xs text-rose-600">
            {error}
          </div>
        )}

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 && !loading ? (
            <div className="grid h-full place-items-center text-center">
              <div>
                <ImageOff size={28} className="mx-auto mb-2 text-tp-muted" />
                <p className="text-sm font-medium text-tp-text">
                  {debouncedSearch
                    ? 'Tidak ada gambar yang cocok'
                    : scope === 'mine'
                      ? 'Kamu belum mengunggah gambar'
                      : 'Belum ada gambar di sekolah ini'}
                </p>
                <p className="mt-1 text-xs text-tp-muted">
                  Seret gambar ke sini atau klik “Unggah baru”.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {items.map((img) => {
                  const isSel = selected?.id === img.id
                  const asking = confirmDeleteId === img.id
                  return (
                    <div
                      key={img.id}
                      className={`group relative aspect-square overflow-hidden rounded-xl border-2 bg-slate-50 transition-colors ${
                        isSel ? 'border-tp-green' : 'border-transparent hover:border-tp-green/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelected(img)}
                        onDoubleClick={() => insert(img)}
                        className="block h-full w-full"
                        title={img.original_name || 'Gambar'}
                      >
                        <img
                          src={img.url}
                          alt={img.original_name || ''}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>

                      {isSel && (
                        <span className="absolute left-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-tp-green text-white">
                          <Check size={12} />
                        </span>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-6 text-[10px] text-white">
                        <p className="truncate">{img.original_name || 'Tanpa nama'}</p>
                        <p className="opacity-80">{formatSize(img.size_bytes)}</p>
                      </div>

                      {/* Hapus: hanya untuk pemilik */}
                      {img.is_owner && !asking && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(img.id)}
                          className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-rose-500 opacity-100 shadow-sm hover:bg-rose-50 sm:opacity-0 sm:group-hover:opacity-100"
                          aria-label="Hapus gambar"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}

                      {asking && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95 p-3 text-center">
                          <p className="text-xs font-medium text-tp-text">Hapus gambar ini?</p>
                          <p className="text-[10px] text-tp-muted">
                            File dihapus permanen dari penyimpanan.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-tp-border px-2.5 py-1 text-[11px] font-medium text-tp-muted hover:bg-slate-50"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(img)}
                              disabled={deletingId === img.id}
                              className="inline-flex items-center gap-1 rounded-md bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                            >
                              {deletingId === img.id && (
                                <Loader2 size={11} className="animate-spin" />
                              )}
                              Hapus
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {hasMore && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => load(page + 1, false)}
                    disabled={loading}
                    className="rounded-lg border border-tp-border px-4 py-2 text-xs font-medium text-tp-muted hover:border-tp-green hover:text-tp-green disabled:opacity-60"
                  >
                    {loading ? 'Memuat...' : 'Muat lebih banyak'}
                  </button>
                </div>
              )}
            </>
          )}

          {loading && items.length === 0 && (
            <div className="grid h-full place-items-center">
              <Loader2 size={22} className="animate-spin text-tp-muted" />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-tp-border px-5 py-3">
          <p className="min-w-0 truncate text-xs text-tp-muted">
            {selected
              ? selected.original_name || 'Gambar dipilih'
              : 'Klik gambar untuk memilih, klik dua kali untuk langsung menyisipkan.'}
          </p>
          <a
            href="/exam-image-terms"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-0.5 inline-block text-[11px] font-medium text-tp-green hover:underline"
          >
            Baca syarat dan ketentuan unggah gambar
          </a>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-tp-border px-4 py-2 text-xs font-medium text-tp-muted hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => selected && insert(selected)}
              disabled={!selected}
              className="rounded-lg bg-tp-green px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sisipkan
            </button>
          </div>
        </div>

        {/* Overlay drag & drop */}
        {dragging && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center border-2 border-dashed border-tp-green bg-tp-green/10">
            <p className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-tp-green shadow">
              Lepaskan untuk mengunggah
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

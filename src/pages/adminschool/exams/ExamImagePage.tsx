import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Search,
  Upload,
  Trash2,
  Copy,
  Check,
  ImageOff,
  Loader2,
  Code2,
} from 'lucide-react'
import {
  listLibraryImages,
  deleteLibraryImage,
  getStorageUsage,
  type LibraryImage,
  type LibraryScope,
  type StorageUsage,
} from '../../../pages/adminschool/exams/components/imageLibraryApi' 
import {
  uploadImage,
  validateImageFile,
} from '../../../pages/adminschool/exams/components/imageUploadHelper' 

const PAGE_SIZE = 24

const formatSize = (b: number) => {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`
  return `${Math.max(1, Math.round(b / 1024))} KB`
}

export default function ExamImagesPage() {
  const [scope, setScope] = useState<LibraryScope>('mine')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [items, setItems] = useState<LibraryImage[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploadingCount, setUploadingCount] = useState(0)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [usage, setUsage] = useState<StorageUsage | null>(null)

  const fileRef = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const loadUsage = useCallback(() => {
    getStorageUsage()
      .then(setUsage)
      .catch(() => {})
  }, [])

  const loadImages = useCallback(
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
        if (rid !== requestId.current) return
        setItems((prev) => (replace ? res.items : [...prev, ...res.items]))
        setHasMore(res.has_more)
        setPage(p)
      } catch (e: any) {
        if (rid === requestId.current) {
          setError(e.message || 'Gagal memuat daftar gambar ujian')
        }
      } finally {
        if (rid === requestId.current) setLoading(false)
      }
    },
    [scope, debouncedSearch]
  )

  useEffect(() => {
    loadUsage()
  }, [loadUsage])

  useEffect(() => {
    setConfirmDeleteId(null)
    loadImages(1, true)
  }, [loadImages])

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
        await uploadImage(file)
      } catch (e: any) {
        errors.push(`${file.name}: ${e.message || 'Gagal mengunggah'}`)
      } finally {
        setUploadingCount((n) => n - 1)
      }
    }

    if (errors.length) setError(errors.join('\n'))
    loadUsage()
    if (scope !== 'mine') setScope('mine')
    else loadImages(1, true)
  }

  const handleDelete = async (img: LibraryImage) => {
    setDeletingId(img.id)
    setError('')
    try {
      await deleteLibraryImage(img.id)
      setItems((prev) => prev.filter((i) => i.id !== img.id))
      loadUsage()
    } catch (e: any) {
      setError(e.message || 'Gagal menghapus gambar')
    } finally {
      setDeletingId(null)
      setConfirmDeleteId(null)
    }
  }

  const copyValue = async (text: string, marker: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(marker)
      setTimeout(() => setCopiedKey((prev) => (prev === marker ? null : prev)), 1500)
    } catch {
      setError('Gagal menyalin ke clipboard')
    }
  }

  const quotaUsed = usage?.used_bytes ?? 0
  const quotaMax = usage?.quota_bytes ?? 0
  const quotaPct =
    usage?.has_quota && quotaMax > 0
      ? Math.min(100, Math.round((quotaUsed / quotaMax) * 100))
      : 0
  const quotaFull = !!usage?.has_quota && quotaMax > 0 && quotaUsed >= quotaMax

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-tp-text">Gambar Ujian</h1>
           <p className="text-xs text-tp-muted">
                Kelola aset gambar dan salin URL atau tag HTML untuk ditempelkan ke soal ujian.{' '}
                <a
                    href="/exam-image-terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-tp-green hover:underline"
                >
                    Baca syarat dan ketentuan unggah gambar
                </a>
            </p>
        </div>

        <div>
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-tp-green px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {uploadingCount > 0 ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {uploadingCount > 0 ? `Mengunggah ${uploadingCount}...` : 'Unggah gambar'}
          </button>
        </div>
      </div>

      {usage?.has_quota && quotaMax > 0 && (
        <div className="rounded-2xl border border-tp-border bg-white p-4 shadow-sm">
          <div className="mb-1.5 flex items-center justify-between text-xs text-tp-muted">
            <span>Penyimpanan gambar sekolah</span>
            <span className="font-medium text-tp-text">
              {formatSize(quotaUsed)} dari {formatSize(quotaMax)} ({quotaPct}%)
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                quotaPct >= 90
                  ? 'bg-rose-500'
                  : quotaPct >= 70
                    ? 'bg-amber-500'
                    : 'bg-tp-green'
              }`}
              style={{ width: `${quotaPct}%` }}
            />
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-tp-border bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                scope === 'mine'
                  ? 'bg-white text-tp-text shadow-sm'
                  : 'text-tp-muted hover:text-tp-text'
              }`}
            >
              Gambar saya
            </button>
            <button
              type="button"
              onClick={() => setScope('school')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                scope === 'school'
                  ? 'bg-white text-tp-text shadow-sm'
                  : 'text-tp-muted hover:text-tp-text'
              }`}
            >
              Gambar sekolah
            </button>
          </div>

          <div className="relative min-w-[200px] flex-1">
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
        </div>

        {error && (
          <div className="mb-4 whitespace-pre-line rounded-xl border border-rose-100 bg-rose-50 px-4 py-2.5 text-xs text-rose-600">
            {error}
          </div>
        )}

        {items.length === 0 && !loading ? (
          <div className="py-14 text-center">
            <ImageOff size={28} className="mx-auto mb-2 text-tp-muted" />
            <p className="text-sm font-medium text-tp-text">Belum ada gambar</p>
            <p className="mt-1 text-xs text-tp-muted">
              Klik “Unggah gambar” untuk menambahkan aset gambar ujian.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {items.map((img) => {
                const asking = confirmDeleteId === img.id
                const imgTag = `<img src="${img.url}" alt="${img.original_name || 'Gambar soal'}" />`
                return (
                  <div
                    key={img.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-tp-border bg-slate-50/40"
                  >
                    <div className="relative aspect-video bg-slate-100">
                      <img
                        src={img.url}
                        alt={img.original_name || ''}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      {img.is_owner && !asking && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(img.id)}
                          className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-rose-500 shadow-sm hover:bg-rose-50"
                          aria-label="Hapus gambar"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                      {asking && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95 p-3 text-center">
                          <p className="text-xs font-medium text-tp-text">
                            Hapus gambar ini?
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-tp-border px-2.5 py-1 text-[11px]"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(img)}
                              disabled={deletingId === img.id}
                              className="rounded-md bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              {deletingId === img.id ? 'Menghapus...' : 'Hapus'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-3 bg-white p-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-tp-text">
                          {img.original_name || 'Tanpa nama'}
                        </p>
                        <p className="text-[11px] text-tp-muted">
                          {formatSize(img.size_bytes)}
                        </p>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyValue(img.url, `url-${img.id}`)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-tp-border px-2 py-1.5 text-[11px] font-medium text-tp-text hover:border-tp-green hover:text-tp-green"
                        >
                          {copiedKey === `url-${img.id}` ? (
                            <>
                              <Check size={12} /> URL disalin
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> Salin URL
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyValue(imgTag, `tag-${img.id}`)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-tp-border px-2.5 py-1.5 text-[11px] font-medium text-tp-muted hover:border-tp-green hover:text-tp-green"
                          title="Salin tag HTML <img>"
                        >
                          {copiedKey === `tag-${img.id}` ? (
                            <Check size={12} />
                          ) : (
                            <Code2 size={12} />
                          )}
                          HTML
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {hasMore && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => loadImages(page + 1, false)}
                  disabled={loading}
                  className="rounded-lg border border-tp-border px-4 py-2 text-xs font-medium text-tp-muted hover:border-tp-green hover:text-tp-green"
                >
                  {loading ? 'Memuat...' : 'Muat lebih banyak'}
                </button>
              </div>
            )}
          </>
        )}

        {loading && items.length === 0 && (
          <div className="grid place-items-center py-12">
            <Loader2 size={22} className="animate-spin text-tp-muted" />
          </div>
        )}
      </div>
    </div>
  )
}
// Letakkan di folder yang SAMA dengan SuperAdminSchools.tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../lib/axios'
import { RefreshCw, HardDrive, Pencil, Check, X, Search } from 'lucide-react'

type StorageItem = { school_id: string; used_bytes: number; quota_bytes: number }

type Row = {
  id: string
  name: string
  used: number
  quota: number
  custom: boolean // true jika kuota sudah diubah dari default
}

const GB = 1024 ** 3

const fmt = (b: number) => {
  const nf = (n: number, d: number) => n.toLocaleString('id-ID', { maximumFractionDigits: d })
  if (b >= GB) return `${nf(b / GB, 2)} GB`
  if (b >= 1024 ** 2) return `${nf(b / 1024 ** 2, 1)} MB`
  if (b >= 1024) return `${nf(b / 1024, 0)} KB`
  return `${b} B`
}

const barColor = (pct: number) =>
  pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-tp-green'

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('superadmin_token')}` },
})

// Bentuk respons /api/superadmin/schools belum saya lihat, jadi dibaca longgar.
const schoolId = (s: any): string => String(s.id ?? s.school_id ?? '')
const schoolName = (s: any): string =>
  s.name ?? s.nama_sekolah ?? s.school_name ?? s.nama ?? 'Sekolah tanpa nama'

export default function SuperAdminStorage() {
  const [rows, setRows] = useState<Row[]>([])
  const [defaultQuota, setDefaultQuota] = useState(GB)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [gbInput, setGbInput] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [stRes, scRes] = await Promise.all([
        api.get('/api/superadmin/storage', authHeaders()),
        api.get('/api/superadmin/schools', authHeaders()),
      ])
      const def: number = stRes.data.default_quota_bytes || GB
      const items: StorageItem[] = stRes.data.items || []
      const byId = new Map(items.map((i) => [i.school_id, i]))

      const raw = scRes.data
      const schools: any[] = Array.isArray(raw) ? raw : raw?.schools || raw?.data || []

      const merged: Row[] = schools
        .filter((s) => schoolId(s))
        .map((s) => {
          const st = byId.get(schoolId(s))
          byId.delete(schoolId(s))
          return {
            id: schoolId(s),
            name: schoolName(s),
            used: st?.used_bytes ?? 0,
            quota: st?.quota_bytes ?? def,
            custom: !!st && st.quota_bytes !== def,
          }
        })

      // sekolah yang punya data penyimpanan tapi tidak ada di daftar sekolah
      byId.forEach((st) =>
        merged.push({
          id: st.school_id,
          name: '(sekolah tidak dikenal)',
          used: st.used_bytes,
          quota: st.quota_bytes,
          custom: st.quota_bytes !== def,
        })
      )

      merged.sort((a, b) => b.used - a.used || a.name.localeCompare(b.name))
      setDefaultQuota(def)
      setRows(merged)
    } catch (e: any) {
      if (e.name !== 'CanceledError' && e.code !== 'ERR_CANCELED') {
        setError('Gagal memuat data penyimpanan.')
        console.error(e)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows
  }, [rows, search])

  const totals = useMemo(
    () => ({
      used: rows.reduce((s, r) => s + r.used, 0),
      near: rows.filter((r) => r.quota > 0 && r.used / r.quota >= 0.9).length,
    }),
    [rows]
  )

  const startEdit = (r: Row) => {
    setEditingId(r.id)
    setGbInput(String(Math.round((r.quota / GB) * 100) / 100))
    setError('')
  }

  const save = async (r: Row) => {
    const gb = Number(gbInput.replace(',', '.'))
    if (!Number.isFinite(gb) || gb <= 0) {
      setError('Isi kuota dengan angka GB yang lebih dari 0.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api.put(
        `/api/superadmin/schools/${r.id}/storage-quota`,
        { quota_mb: Math.round(gb * 1024) },
        authHeaders()
      )
      setEditingId(null)
      await load()
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Gagal menyimpan kuota.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-tp-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-tp-muted">Total Terpakai</p>
          <p className="mt-2 text-2xl font-bold text-tp-text">{fmt(totals.used)}</p>
        </div>
        <div className="rounded-2xl border border-tp-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-tp-muted">Kuota Default</p>
          <p className="mt-2 text-2xl font-bold text-tp-text">{fmt(defaultQuota)}</p>
          <p className="mt-0.5 text-[11px] text-tp-muted">per sekolah</p>
        </div>
        <div className="rounded-2xl border border-tp-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-tp-muted">Hampir Penuh (≥90%)</p>
          <p className={`mt-2 text-2xl font-bold ${totals.near ? 'text-rose-600' : 'text-tp-text'}`}>
            {totals.near} <span className="text-sm font-medium text-tp-muted">sekolah</span>
          </p>
        </div>
      </div>

      {/* Tabel */}
      <div className="rounded-2xl border border-tp-border bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-tp-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <HardDrive size={16} className="text-tp-green" />
            <h3 className="text-sm font-semibold text-tp-text">Penyimpanan per Sekolah</h3>
          </div>
          <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tp-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari sekolah..."
              className="w-full rounded-lg border border-tp-border py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-tp-green/20"
            />
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-tp-border px-3 py-2 text-xs font-medium text-tp-muted hover:border-tp-green hover:text-tp-green disabled:opacity-60"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Muat ulang
          </button>
        </div>

        {error && (
          <div className="border-b border-rose-100 bg-rose-50 px-5 py-2 text-xs text-rose-600">{error}</div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-tp-border text-[11px] uppercase tracking-wide text-tp-muted">
                <th className="px-5 py-3 font-semibold">Sekolah</th>
                <th className="px-3 py-3 font-semibold">Terpakai</th>
                <th className="px-3 py-3 font-semibold">Kuota</th>
                <th className="w-48 px-3 py-3 font-semibold">Penggunaan</th>
                <th className="px-5 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-tp-muted">
                    {search ? 'Tidak ada sekolah yang cocok.' : 'Belum ada data sekolah.'}
                  </td>
                </tr>
              )}
              {filtered.map((r) => {
                const pct = r.quota > 0 ? Math.min(100, Math.round((r.used / r.quota) * 100)) : 0
                const editing = editingId === r.id
                return (
                  <tr key={r.id} className="border-b border-tp-border/60 last:border-0">
                    <td className="px-5 py-3">
                      <p className="font-medium text-tp-text">{r.name}</p>
                      {r.custom && (
                        <span className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Kuota khusus
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-tp-text">{fmt(r.used)}</td>
                    <td className="px-3 py-3">
                      {editing ? (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={gbInput}
                              onChange={(e) => setGbInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') save(r)
                                if (e.key === 'Escape') setEditingId(null)
                              }}
                              autoFocus
                              className="w-20 rounded-lg border border-tp-border px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-tp-green/20"
                            />
                            <span className="text-xs text-tp-muted">GB</span>
                          </div>
                          <div className="flex gap-1">
                            {[1, 2, 5, 10].map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() => setGbInput(String(g))}
                                className="rounded border border-tp-border px-1.5 py-0.5 text-[10px] font-medium text-tp-muted hover:border-tp-green hover:text-tp-green"
                              >
                                {g} GB
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <span className="text-tp-text">{fmt(r.quota)}</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${barColor(pct)}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-[11px] text-tp-muted">{pct}%</p>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {editing ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => save(r)}
                            disabled={saving}
                            className="grid h-8 w-8 place-items-center rounded-lg bg-tp-green text-white hover:opacity-90 disabled:opacity-60"
                            aria-label="Simpan"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-tp-border text-tp-muted hover:bg-slate-50"
                            aria-label="Batal"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(r)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-tp-border px-3 py-1.5 text-xs font-medium text-tp-muted hover:border-tp-green hover:text-tp-green"
                        >
                          <Pencil size={12} /> Ubah kuota
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <p className="border-t border-tp-border px-5 py-3 text-[11px] text-tp-muted">
          Menurunkan kuota di bawah pemakaian tidak menghapus gambar, tetapi sekolah tidak bisa upload baru
          sampai pemakaiannya turun.
        </p>
      </div>
    </div>
  )
}

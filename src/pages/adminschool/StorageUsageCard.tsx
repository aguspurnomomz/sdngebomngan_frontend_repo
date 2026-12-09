// Letakkan di folder yang SAMA dengan SchoolDashboardOverview.tsx
// (path import supabaseClient di bawah mengikuti file itu).
import { useCallback, useEffect, useState } from 'react'
import { HardDrive } from 'lucide-react'
import axios from 'axios'
import { supabase } from '../../lib/supabaseClient'

type Usage = {
  has_quota: boolean
  used_bytes?: number
  quota_bytes?: number
}

type Props = {
  /** 'card' = kartu besar untuk dashboard, 'compact' = satu baris kecil untuk header halaman */
  variant?: 'card' | 'compact'
  /** Ubah nilainya (mis. naikkan counter) untuk memuat ulang data. */
  refreshKey?: number
}

export function formatBytes(b: number): string {
  const nf = (n: number, d: number) =>
    n.toLocaleString('id-ID', { maximumFractionDigits: d })
  if (b >= 1024 ** 3) return `${nf(b / 1024 ** 3, 2)} GB`
  if (b >= 1024 ** 2) return `${nf(b / 1024 ** 2, 1)} MB`
  if (b >= 1024) return `${nf(b / 1024, 0)} KB`
  return `${b} B`
}

const barColor = (pct: number) =>
  pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-tp-green'

export default function StorageUsageCard({ variant = 'card', refreshKey = 0 }: Props) {
  const [usage, setUsage] = useState<Usage | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const API_URL = import.meta.env.VITE_API_URL

  const load = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return
      const res = await axios.get(`${API_URL}/api/upload/storage-usage`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      setUsage(res.data)
      setFailed(false)
    } catch (e) {
      console.error('Gagal memuat penyimpanan:', e)
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [API_URL])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const active = !!usage?.has_quota && (usage.quota_bytes ?? 0) > 0
  const used = usage?.used_bytes ?? 0
  const quota = usage?.quota_bytes ?? 0
  const pct = active ? Math.min(100, Math.round((used / quota) * 100)) : 0
  const remaining = Math.max(0, quota - used)

  // ---------- compact ----------
  if (variant === 'compact') {
    if (loading || failed || !active) return null
    return (
      <div
        className="inline-flex items-center gap-2.5 rounded-xl border border-tp-border bg-white px-3 py-2"
        title={`Sisa ${formatBytes(remaining)}`}
      >
        <HardDrive size={14} className="text-tp-muted" />
        <div className="text-[11px] leading-tight">
          <p className="font-semibold text-tp-text">
            {formatBytes(used)} <span className="font-normal text-tp-muted">/ {formatBytes(quota)}</span>
          </p>
          <p className="text-tp-muted">Sisa {formatBytes(remaining)}</p>
        </div>
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${barColor(pct)}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    )
  }

  // ---------- card ----------
  return (
    <div className="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase text-tp-muted">Penyimpanan Gambar</span>
        <HardDrive size={20} className="text-tp-green" />
      </div>

      {loading ? (
        <h2 className="text-3xl font-bold text-tp-text">...</h2>
      ) : failed ? (
        <p className="text-xs text-rose-500">Gagal memuat data penyimpanan.</p>
      ) : !active ? (
        <>
          <h2 className="text-xl font-bold text-tp-muted">-</h2>
          <p className="mt-1 text-xs text-tp-muted">Kuota penyimpanan belum aktif untuk akun ini.</p>
        </>
      ) : (
        <>
          <h2 className="text-3xl font-bold text-tp-text">{formatBytes(used)}</h2>
          <p className="mt-1 text-xs text-tp-muted">
            dari {formatBytes(quota)} · sisa {formatBytes(remaining)}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${barColor(pct)}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-tp-faint">{pct}% terpakai</p>
          {pct >= 90 && (
            <p className="mt-1 text-[11px] text-rose-600">
              Hampir penuh. Hapus gambar yang tidak dipakai atau hubungi admin untuk menambah kuota.
            </p>
          )}
        </>
      )}
    </div>
  )
}

// Letakkan di folder yang SAMA dengan imageUploadHelper.ts
// (supaya path import supabaseClient di bawah ini tetap benar)
import { supabase } from '../../../../lib/supabaseClient'

const API_URL = import.meta.env.VITE_API_URL

export type LibraryScope = 'mine' | 'school'

export type LibraryImage = {
  id: string
  object_key: string
  url: string
  original_name: string
  size_bytes: number
  created_at: string
  is_owner: boolean
}

async function authFetch(path: string, init: RequestInit = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sesi tidak valid. Silakan login ulang.')
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
      Authorization: `Bearer ${session.access_token}`,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Permintaan gagal (${res.status})`)
  }
  return res.json()
}

export async function listLibraryImages(params: {
  scope: LibraryScope
  q?: string
  page?: number
  limit?: number
}): Promise<{ items: LibraryImage[]; has_more: boolean }> {
  const qs = new URLSearchParams({
    scope: params.scope,
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 24),
  })
  if (params.q) qs.set('q', params.q)
  return authFetch(`/api/upload/images?${qs.toString()}`)
}

export async function deleteLibraryImage(id: string): Promise<void> {
  await authFetch(`/api/upload/images/${id}`, { method: 'DELETE' })
}

// Dipanggil dari uploadImage() setelah PUT ke R2 sukses.
export async function confirmUpload(input: {
  objectKey: string
  originalName?: string
}): Promise<LibraryImage> {
  return authFetch('/api/upload/images/confirm', {
    method: 'POST',
    body: JSON.stringify({
      object_key: input.objectKey,
      original_name: input.originalName || '',
    }),
  })
}

export type StorageUsage = {
  has_quota: boolean
  used_bytes?: number
  quota_bytes?: number
}

// Pemakaian & kuota penyimpanan sekolah user yang sedang login.
export async function getStorageUsage(): Promise<StorageUsage> {
  return authFetch('/api/upload/storage-usage')
}

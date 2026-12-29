'use client'

import { useRef, useState, useTransition } from 'react'
import { setCategoryImageAction, setCategoryVisibleAction } from './actions'

export function CategoryImage({ id, name, image }: { id: number; name: string; image: string | null }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()
  const busy = uploading || isPending

  const save = (url: string | null) =>
    startTransition(async () => {
      const result = await setCategoryImageAction(id, url)
      if (result.error) setError(result.error)
    })

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (file.size > 4 * 1024 * 1024) { setError('Máximo 4 MB'); return }

    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('bucket', 'banner-images')
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error ?? 'Error al subir')
      save(data.url)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al subir')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center justify-center w-14 h-14 overflow-hidden rounded-full bg-[#F2F3F8] shrink-0 text-[10px] text-dark-3 text-center leading-tight">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="object-cover w-full h-full" />
        ) : 'Ícono'}
      </div>
      <div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        <div className="flex gap-3 text-xs font-medium">
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} aria-label={`${image ? 'Cambiar' : 'Subir'} ilustración de ${name}`} className="underline text-dark disabled:opacity-50">
            {busy ? 'Guardando...' : image ? 'Cambiar' : 'Subir'}
          </button>
          {image && !busy && (
            <button type="button" onClick={() => save(null)} aria-label={`Quitar ilustración de ${name}`} className="underline text-red">
              Quitar
            </button>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-red">{error}</p>}
      </div>
    </div>
  )
}

export function CategoryVisible({ id, name, visible }: { id: number; name: string; visible: boolean }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={visible}
        aria-label={`Mostrar ${name} en la página principal`}
        disabled={isPending}
        onClick={() => {
          setError('')
          startTransition(async () => {
            const result = await setCategoryVisibleAction([id], !visible)
            if (result.error) setError(result.error)
          })
        }}
        className={`relative inline-block w-11 h-6 rounded-full transition-colors align-middle disabled:opacity-50 ${visible ? 'bg-green' : 'bg-gray-4'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-1 transition-transform ${visible ? 'translate-x-5' : ''}`} />
      </button>
      {error && <p className="mt-1 text-xs text-red">{error}</p>}
    </div>
  )
}

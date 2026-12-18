'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { searchProductsAction, type PickerProduct } from './productSearch'

interface Props {
  /** Nombre del campo que se envía en el formulario */
  name: string
  /** Qué valor del producto se envía: su id o su slug */
  valueField: 'id' | 'slug'
  /** Producto ya elegido (al editar) */
  initial?: PickerProduct | null
  /** Texto cuando no hay nada elegido */
  emptyLabel?: string
  /** Si existe este input y está vacío, se completa con el nombre del producto elegido */
  fillTitleInputId?: string
  /** Muestra miniatura y botón "Editar / fotos" del producto elegido */
  showProductLinks?: boolean
}

const Thumb = ({ image, name }: { image: string | null; name: string }) =>
  image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt={name} className="w-10 h-10 rounded-lg object-cover border border-gray-3 shrink-0" />
  ) : (
    <div className="w-10 h-10 rounded-lg bg-gray-2 border border-gray-3 shrink-0 flex items-center justify-center text-[9px] text-dark-4 text-center leading-tight">
      Sin<br />imagen
    </div>
  )

export default function ProductPicker({
  name,
  valueField,
  initial = null,
  emptyLabel = '— Sin vincular —',
  fillTitleInputId,
  showProductLinks = false,
}: Props) {
  const [selected, setSelected] = useState<PickerProduct | null>(initial)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PickerProduct[]>([])
  const [isPending, startTransition] = useTransition()
  const searchRef = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)

  // Búsqueda con un pequeño retardo mientras se escribe
  useEffect(() => {
    if (!open) return
    const id = ++requestId.current
    const t = setTimeout(() => {
      startTransition(async () => {
        const found = await searchProductsAction(query)
        if (id === requestId.current) setResults(found)
      })
    }, 250)
    return () => clearTimeout(t)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    searchRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const pick = (p: PickerProduct) => {
    setSelected(p)
    setOpen(false)
    if (fillTitleInputId) {
      const input = document.getElementById(fillTitleInputId) as HTMLInputElement | null
      if (input && !input.value.trim()) input.value = p.name
    }
  }

  const value = selected ? String(valueField === 'id' ? selected.id : selected.slug) : ''

  return (
    <div className="flex items-center gap-2 min-w-0 flex-1">
      <input type="hidden" name={name} value={value} />

      {showProductLinks && (selected ? <Thumb image={selected.image} name={selected.name} /> : <div className="w-10 h-10 shrink-0" />)}

      <button
        type="button"
        onClick={() => { setQuery(''); setOpen(true) }}
        className="flex-1 min-w-0 text-left border border-gray-3 rounded-lg px-3 py-2 text-sm text-dark hover:border-blue focus:outline-none focus:border-blue ease-out duration-200 flex items-center justify-between gap-2"
      >
        <span className={`truncate ${selected ? '' : 'text-dark-4'}`}>
          {selected ? selected.name : emptyLabel}
        </span>
        <svg className="shrink-0 text-dark-4" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
      </button>

      {selected && (
        <button
          type="button"
          onClick={() => setSelected(null)}
          title="Quitar producto"
          className="text-xs text-dark-3 hover:text-red border border-gray-3 rounded-lg px-2 py-1.5 ease-out duration-200"
        >
          ✕
        </button>
      )}

      {showProductLinks && selected && (
        <Link
          href={`/admin/productos/${selected.id}`}
          className="text-xs text-dark-3 hover:text-dark border border-gray-3 rounded-lg px-2 sm:px-2.5 py-1.5 whitespace-nowrap ease-out duration-200"
        >
          <span className="hidden sm:inline">Editar / </span>Fotos
        </Link>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[999] bg-dark/50 flex items-end sm:items-start justify-center sm:p-4 sm:pt-[10vh]"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-t-2xl sm:rounded-xl shadow-2 w-full max-w-lg overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Elegir producto"
          >
            <div className="p-4 border-b border-gray-3">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-dark text-sm">Elegir producto</p>
                <button type="button" onClick={() => setOpen(false)} className="text-dark-4 hover:text-dark text-sm">
                  Cerrar ✕
                </button>
              </div>
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Escribí nombre, código o parte del nombre (ej: horno gas)"
                className="w-full border border-gray-3 rounded-lg px-3 py-2.5 sm:py-2 text-base sm:text-sm focus:outline-none focus:border-blue"
              />
            </div>

            <ul className="flex-1 min-h-0 max-h-[60vh] sm:max-h-[50vh] overflow-y-auto overscroll-contain divide-y divide-gray-3">
              {isPending && results.length === 0 && (
                <li className="px-4 py-3 text-sm text-dark-4">Buscando…</li>
              )}
              {!isPending && results.length === 0 && (
                <li className="px-4 py-3 text-sm text-dark-4">No se encontraron productos.</li>
              )}
              {results.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => pick(p)}
                    className={`w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-gray-1 ease-out duration-150 ${selected?.id === p.id ? 'bg-blue/20' : ''}`}
                  >
                    <Thumb image={p.image} name={p.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-dark truncate">{p.name}</span>
                      <span className="block text-xs text-dark-4">
                        {p.sku ? `Cód. ${p.sku} · ` : ''}
                        {p.stock > 0 ? `Stock: ${p.stock}` : 'Sin stock'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {results.length === 40 && (
              <p className="px-4 py-2 text-xs text-dark-4 border-t border-gray-3">
                Se muestran los primeros 40 resultados. Escribí más para afinar la búsqueda.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

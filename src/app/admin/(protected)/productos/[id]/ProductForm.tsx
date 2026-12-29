'use client'

import { useState, useTransition } from 'react'
import { updateProductAction } from './actions'

// Se envía con onSubmit (y no con <form action>) porque React reinicia el formulario
// después de una action y los <select> volvían al valor anterior aunque se hubiera guardado.
export default function ProductForm({ productId, children }: { productId: number; children: React.ReactNode }) {
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        const { error } = await updateProductAction(productId, formData)
        setMessage(error ? { ok: false, text: error } : { ok: true, text: 'Cambios guardados correctamente.' })
      } catch {
        setMessage({ ok: false, text: 'No se pudo guardar. Probá de nuevo.' })
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-1 border border-gray-3 p-6 space-y-5">
      {children}

      {message && (
        <p
          role="status"
          className={`text-sm rounded-lg px-4 py-2.5 border ${
            message.ok ? 'text-green bg-green/5 border-green/20' : 'text-red bg-red/5 border-red/20'
          }`}
        >
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="bg-blue text-dark font-semibold px-6 py-2.5 rounded-lg hover:bg-blue-dark disabled:opacity-50 ease-out duration-200"
      >
        {isPending ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </form>
  )
}

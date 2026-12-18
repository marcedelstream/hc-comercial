'use client'

import { useActionState } from 'react'
import { createStockAlertAction, type StockAlertState } from './stockAlertActions'

export default function StockAlertForm({ productId }: { productId: number }) {
  const [state, formAction, pending] = useActionState<StockAlertState, FormData>(
    createStockAlertAction.bind(null, productId),
    null,
  )

  if (state?.ok) {
    return (
      <div id="avisar" className="p-4 rounded-xl border border-green/30 bg-green/5 text-sm text-dark">
        ✅ {state.message}
      </div>
    )
  }

  return (
    <form id="avisar" action={formAction} className="p-4 rounded-xl border border-gray-3 bg-gray-1 space-y-3">
      <div>
        <p className="font-semibold text-dark text-sm">Sin stock por el momento</p>
        <p className="text-xs text-dark-4 mt-0.5">Dejanos tu contacto y te avisamos cuando vuelva a estar disponible.</p>
      </div>
      {/* Campo trampa para bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          name="name"
          placeholder="Tu nombre"
          maxLength={80}
          className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue"
        />
        <input
          name="contact"
          required
          maxLength={120}
          placeholder="WhatsApp o email"
          className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue"
        />
      </div>
      {state && !state.ok && <p className="text-xs text-red">{state.message}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full py-3 px-4 font-semibold text-dark text-sm bg-blue hover:bg-blue-dark rounded-lg ease-out duration-200 disabled:opacity-50"
      >
        {pending ? 'Enviando…' : 'Avisarme cuando haya stock'}
      </button>
    </form>
  )
}

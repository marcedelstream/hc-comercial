'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import type Quill from 'quill'
import 'quill/dist/quill.snow.css'
import type { LegalSlug } from '@/lib/legal'
import { saveLegalPageAction } from './actions'

export default function LegalEditor({ slug, title, initialHtml }: { slug: LegalSlug; title: string; initialHtml: string }) {
  const holderRef = useRef<HTMLDivElement>(null)
  const quillRef = useRef<Quill | null>(null)
  const [ready, setReady] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    const holder = holderRef.current
    if (!holder) return
    let cancelled = false
    import('quill').then(({ default: QuillEditor }) => {
      if (cancelled) return
      const quill = new QuillEditor(holder.appendChild(document.createElement('div')), {
        theme: 'snow',
        placeholder: 'Escribí o pegá el texto acá…',
        modules: {
          toolbar: [
            [{ header: [2, 3, false] }],
            ['bold', 'italic', 'underline', 'link'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            ['clean'],
          ],
        },
      })
      quill.setContents(quill.clipboard.convert({ html: initialHtml }), 'silent')
      quillRef.current = quill
      setReady(true)
    })
    return () => {
      cancelled = true
      quillRef.current = null
      holder.innerHTML = ''
    }
    // El texto inicial se carga una sola vez, para no pisar lo que se está escribiendo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function save() {
    const quill = quillRef.current
    if (!quill) return
    setMessage(null)
    // getSemanticHTML cambia todos los espacios por &nbsp; y el texto no cortaría de línea
    const html = quill.getText().trim() ? quill.getSemanticHTML().replace(/&nbsp;|\u00a0/g, ' ') : ''
    startTransition(async () => {
      try {
        const { error } = await saveLegalPageAction(slug, html)
        setMessage(error ? { ok: false, text: error } : { ok: true, text: 'Página guardada y publicada.' })
      } catch {
        setMessage({ ok: false, text: 'No se pudo guardar. Probá de nuevo.' })
      }
    })
  }

  return (
    <section className="bg-white border shadow-1 rounded-xl border-gray-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-gray-3">
        <h2 className="font-semibold text-dark">{title}</h2>
        <a href={`/${slug}`} target="_blank" rel="noopener noreferrer" className="text-sm underline text-dark-3 hover:text-dark">
          Ver página
        </a>
      </div>
      <div className="p-5">
        <div ref={holderRef} className="text-dark [&_.ql-container]:h-auto! [&_.ql-editor]:min-h-[260px] [&_.ql-editor]:max-h-[480px] [&_.ql-editor]:overflow-y-auto [&_.ql-editor]:font-body" />
        {message && (
          <p role="status" className={`mt-4 text-sm rounded-lg px-4 py-2.5 border ${message.ok ? 'text-green bg-green/5 border-green/20' : 'text-red bg-red/5 border-red/20'}`}>
            {message.text}
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!ready || isPending}
          className="mt-4 bg-blue text-dark font-semibold px-6 py-2.5 rounded-lg hover:bg-blue-dark disabled:opacity-50 ease-out duration-200"
        >
          {isPending ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </section>
  )
}

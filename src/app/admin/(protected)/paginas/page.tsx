import { getLegalContent, LEGAL_PAGES } from '@/lib/legal'
import LegalEditor from './LegalEditor'

export const dynamic = 'force-dynamic'

export default async function PaginasPage() {
  const pages = await Promise.all(
    LEGAL_PAGES.map(async (p) => ({ ...p, content: await getLegalContent(p.slug) }))
  )

  return (
    <div className="max-w-3xl p-4 space-y-8 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-dark">Política y Términos</h1>
        <p className="mt-1 text-sm text-dark-3">
          Textos enlazados al pie de la tienda. La fecha de &quot;Última actualización&quot; cambia sola al guardar.
        </p>
      </div>
      {pages.map((p) => (
        <LegalEditor key={p.slug} slug={p.slug} title={p.title} initialHtml={p.content.html} />
      ))}
    </div>
  )
}

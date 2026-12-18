import { supabaseAdmin } from '@/lib/supabase-admin'
import { parseBool, parseIdList } from '@/lib/storefront-data'
import ProductPicker from '../_components/ProductPicker'
import {
  setShowAllWithoutStockAction,
  addVisibleProductAction,
  removeVisibleProductAction,
  markAlertNotifiedAction,
  deleteAlertAction,
} from './actions'
import Link from 'next/link'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://hccomercial.com.py'

type AlertRow = {
  id: number
  customer_name: string | null
  contact: string
  notified: boolean
  created_at: string
  products: { id: number; name: string; slug: string; stock: number | null; categories: { slug: string } | null } | null
}

// Convierte un número paraguayo a formato wa.me: 0981 123456 → 595981123456
function whatsappNumber(contact: string): string | null {
  if (contact.includes('@')) return null
  let digits = contact.replace(/\D/g, '')
  if (digits.length < 6) return null
  if (digits.startsWith('0')) digits = '595' + digits.slice(1)
  else if (!digits.startsWith('595') && digits.length <= 9) digits = '595' + digits
  return digits
}

function notifyLink(alert: AlertRow): string | null {
  const p = alert.products
  if (!p) return null
  const url = `${SITE_URL}/${p.categories?.slug ? `${p.categories.slug}/` : 'products/'}${p.slug}`
  const greeting = alert.customer_name ? `Hola ${alert.customer_name}!` : '¡Hola!'
  const text = `${greeting} Te escribimos de HC COMERCIAL: ya tenemos stock de ${p.name}. ${url}`
  const wa = whatsappNumber(alert.contact)
  if (wa) return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`
  if (alert.contact.includes('@')) {
    return `mailto:${alert.contact}?subject=${encodeURIComponent(`Ya hay stock: ${p.name}`)}&body=${encodeURIComponent(text)}`
  }
  return null
}

export default async function SinStockPage() {
  const [{ data: settings }, alertsRes] = await Promise.all([
    supabaseAdmin
      .from('site_settings')
      .select('key, value')
      .in('key', ['out_of_stock_visible_ids', 'out_of_stock_show_all']),
    supabaseAdmin
      .from('stock_alerts')
      .select('id, customer_name, contact, notified, created_at, products(id, name, slug, stock, categories(slug))')
      .order('notified')
      .order('created_at', { ascending: false })
      .limit(300),
  ])

  let showAll = false
  let visibleIds: number[] = []
  for (const row of settings ?? []) {
    if (row.key === 'out_of_stock_show_all') showAll = parseBool(row.value)
    if (row.key === 'out_of_stock_visible_ids') visibleIds = parseIdList(row.value)
  }

  const { data: visibleRows } = visibleIds.length > 0
    ? await supabaseAdmin.from('products').select('id, name, stock, active').in('id', visibleIds).order('name')
    : { data: [] as { id: number; name: string; stock: number | null; active: boolean }[] }

  const alertsTableMissing = !!alertsRes.error
  const alerts = (alertsRes.data ?? []) as unknown as AlertRow[]
  const pending = alerts.filter((a) => !a.notified)

  return (
    <div className="p-8 max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-dark">Sin stock y avisos</h1>
        <p className="text-sm text-dark-3 mt-1">
          Elegí qué productos sin stock se siguen mostrando en la tienda. En esos productos el cliente ve
          &quot;Sin stock&quot; y puede pedir que le avisen cuando vuelva a haber.
        </p>
      </div>

      {/* ── Mostrar todos ─────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 p-5">
        <h2 className="font-semibold text-dark mb-1">Mostrar todos los productos sin stock</h2>
        <p className="text-sm text-dark-3 mb-4">
          Si lo activás, se muestra <strong>todo</strong> el catálogo aunque no tenga stock. Si no, solo los productos de la lista de abajo.
        </p>
        <form action={setShowAllWithoutStockAction} className="flex items-center gap-3">
          <select
            name="show_all"
            defaultValue={String(showAll)}
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm text-dark focus:outline-none focus:border-blue"
          >
            <option value="false">No — solo los elegidos</option>
            <option value="true">Sí — mostrar todos</option>
          </select>
          <button type="submit" className="bg-blue text-dark text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-dark ease-out duration-200">
            Guardar
          </button>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${showAll ? 'bg-green/10 text-green' : 'bg-gray-3 text-dark-3'}`}>
            {showAll ? 'Activado' : 'Desactivado'}
          </span>
        </form>
      </div>

      {/* ── Lista de productos visibles sin stock ─────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-3">
          <h2 className="font-semibold text-dark">Productos que se muestran aunque no tengan stock</h2>
          <p className="text-xs text-dark-4 mt-0.5">
            Cuando vuelvan a tener stock se venden normalmente; no hace falta sacarlos de la lista.
          </p>
        </div>
        {(visibleRows ?? []).length > 0 ? (
          <ul className="divide-y divide-gray-3">
            {(visibleRows ?? []).map((p) => (
              <li key={p.id} className="px-5 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-dark truncate">{p.name}</p>
                  <p className="text-xs text-dark-4">
                    Stock: {p.stock ?? 0}{!p.active ? ' · Producto inactivo (no se muestra)' : ''}
                  </p>
                </div>
                <Link href={`/admin/productos/${p.id}`} className="text-xs text-dark-3 hover:text-dark border border-gray-3 rounded-lg px-2.5 py-1 ease-out duration-200">
                  Editar
                </Link>
                <form action={removeVisibleProductAction.bind(null, p.id)}>
                  <button type="submit" className="text-xs text-red border border-red/20 rounded-lg px-2.5 py-1 ease-out duration-200">
                    Quitar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-4 text-sm text-dark-4">Todavía no elegiste ningún producto.</p>
        )}
        <form action={addVisibleProductAction} className="px-5 py-4 border-t border-gray-3 flex items-center gap-3">
          <ProductPicker name="product_id" valueField="id" emptyLabel="Buscar producto para agregar…" />
          <button type="submit" className="bg-blue text-dark text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-dark ease-out duration-200 whitespace-nowrap">
            Agregar
          </button>
        </form>
      </div>

      {/* ── Avisos de stock ───────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-3">
          <h2 className="font-semibold text-dark">
            Clientes que pidieron aviso {pending.length > 0 && <span className="ml-1 text-xs bg-blue text-dark rounded-full px-2 py-0.5">{pending.length} pendientes</span>}
          </h2>
          <p className="text-xs text-dark-4 mt-0.5">
            Cuando llegue stock, tocá <strong>Avisar</strong> para abrir WhatsApp (o el email) con el mensaje listo, y después marcalo como avisado.
          </p>
        </div>

        {alertsTableMissing ? (
          <div className="px-5 py-4 text-sm text-dark-3 space-y-2">
            <p>
              Falta crear la tabla <code className="font-mono text-xs bg-gray-2 px-1 rounded">stock_alerts</code> en Supabase.
              Mientras tanto el botón &quot;Avisarme&quot; de la tienda muestra un mensaje para consultar por WhatsApp.
            </p>
            <p>
              Ejecutá una vez el archivo <code className="font-mono text-xs bg-gray-2 px-1 rounded">supabase/migrations/20261218_stock_alerts.sql</code> en Supabase → SQL Editor.
            </p>
          </div>
        ) : alerts.length === 0 ? (
          <p className="px-5 py-4 text-sm text-dark-4">Todavía nadie pidió aviso.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-1 text-xs text-dark-4 uppercase">
                <tr>
                  <th className="text-left px-5 py-2 font-medium">Producto</th>
                  <th className="text-left px-3 py-2 font-medium">Cliente</th>
                  <th className="text-left px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-3">
                {alerts.map((a) => {
                  const link = notifyLink(a)
                  const stock = a.products?.stock ?? 0
                  return (
                    <tr key={a.id} className={a.notified ? 'opacity-50' : ''}>
                      <td className="px-5 py-2.5 align-top">
                        <p className="font-medium text-dark">{a.products?.name ?? 'Producto eliminado'}</p>
                        <p className={`text-xs ${stock > 0 ? 'text-green font-medium' : 'text-dark-4'}`}>
                          {stock > 0 ? `¡Hay stock! (${stock})` : 'Sin stock'}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <p className="text-dark">{a.customer_name || '—'}</p>
                        <p className="text-xs text-dark-4 break-all">{a.contact}</p>
                      </td>
                      <td className="px-3 py-2.5 align-top text-xs text-dark-4 whitespace-nowrap">
                        {new Date(a.created_at).toLocaleDateString('es-PY')}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="flex items-center justify-end gap-2">
                          {link && !a.notified && (
                            <a href={link} target="_blank" rel="noopener noreferrer"
                              className="text-xs bg-blue text-dark font-semibold rounded-lg px-2.5 py-1 hover:bg-blue-dark ease-out duration-200">
                              Avisar
                            </a>
                          )}
                          <form action={markAlertNotifiedAction.bind(null, a.id, !a.notified)}>
                            <button type="submit" className="text-xs text-dark-3 hover:text-dark border border-gray-3 rounded-lg px-2.5 py-1 whitespace-nowrap ease-out duration-200">
                              {a.notified ? 'Marcar pendiente' : 'Marcar avisado'}
                            </button>
                          </form>
                          <form action={deleteAlertAction.bind(null, a.id)}>
                            <button type="submit" className="text-xs text-red border border-red/20 rounded-lg px-2.5 py-1 ease-out duration-200">
                              Eliminar
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

import { supabaseAdmin } from '@/lib/supabase-admin'
import {
  addBannerAction,
  toggleBannerAction,
  deleteBannerAction,
  saveCountdownAction,
  saveBannerPriceAction,
  saveNewArrivalsAction,
  updateBannerAction,
} from './actions'
import type { PickerProduct } from '../_components/productSearch'
import BannerImageUpload from './BannerImageUpload'
import ProductPicker from '../_components/ProductPicker'
import Link from 'next/link'
import { parseBannerPrice, parseIdList, type BannerPrice } from '@/lib/storefront-data'

async function getBannerPrices(ids: number[]) {
  const map = new Map<number, BannerPrice>()
  if (ids.length === 0) return map
  const { data } = await supabaseAdmin
    .from('site_settings')
    .select('key, value')
    .in('key', ids.map((id) => `banner_price_${id}`))
  for (const row of data ?? []) {
    const parsed = parseBannerPrice(row.value)
    if (parsed) map.set(parseInt(row.key.replace('banner_price_', ''), 10), parsed)
  }
  return map
}

async function getNewArrivalIds() {
  const { data } = await supabaseAdmin
    .from('site_settings')
    .select('value')
    .eq('key', 'new_arrivals_product_ids')
    .maybeSingle()
  return parseIdList(data?.value)
}

async function getCountdownSettings() {
  const { data } = await supabaseAdmin
    .from('site_settings')
    .select('key, value')
    .in('key', ['countdown_title', 'countdown_subtitle', 'countdown_end_date', 'countdown_product_slug', 'countdown_enabled'])
  const map: Record<string, string> = {}
  for (const row of data ?? []) {
    map[row.key] = typeof row.value === 'string' ? row.value.replace(/^"|"$/g, '') : String(row.value ?? '')
  }
  return map
}

export default async function BannersPage() {
  const [{ data: banners }, countdown, newArrivalIds, { data: newestProducts }] = await Promise.all([
    supabaseAdmin.from('banners').select('*').order('type').order('order_index').order('id'),
    getCountdownSettings(),
    getNewArrivalIds(),
    supabaseAdmin.from('products').select('id').eq('active', true).gt('stock', 0)
      .order('created_at', { ascending: false }).limit(8),
  ])

  const sliders      = (banners ?? []).filter((b) => b.type === 'slider')
  const heroBanners  = (banners ?? []).filter((b) => b.type === 'hero_banner')
  const promos       = (banners ?? []).filter((b) => b.type === 'banner')

  // Productos que hoy se muestran en "Nuevos Productos": la selección manual o, si no hay, los más recientes
  const usingManualSelection = newArrivalIds.length > 0
  const shownArrivalIds = usingManualSelection
    ? newArrivalIds
    : (newestProducts ?? []).map((p) => p.id as number)
  const countdownSlug = countdown['countdown_product_slug'] || ''

  // Solo se traen los productos ya elegidos (la búsqueda del popup se hace aparte, sin límite de 1000)
  const [bannerPrices, { data: arrivalRows }, { data: countdownRows }] = await Promise.all([
    getBannerPrices(heroBanners.map((b) => b.id)),
    shownArrivalIds.length > 0
      ? supabaseAdmin.from('products').select('id, name, slug, stock, images, ascont_barcode').in('id', shownArrivalIds)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    countdownSlug
      ? supabaseAdmin.from('products').select('id, name, slug, stock, images, ascont_barcode').eq('slug', countdownSlug).limit(1)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
  ])

  const toPicker = (p: Record<string, unknown>): PickerProduct => ({
    id:    Number(p.id),
    name:  String(p.name ?? ''),
    slug:  String(p.slug ?? ''),
    stock: Number(p.stock ?? 0),
    sku:   (p.ascont_barcode as string | null) ?? null,
    image: (((p.images as string[] | null) ?? []).filter(Boolean)[0]) ?? null,
  })
  const productById = new Map((arrivalRows ?? []).map((p) => [Number(p.id), toPicker(p)]))
  const countdownProduct = countdownRows?.[0] ? toPicker(countdownRows[0]) : null
  const arrivalSlots = Array.from({ length: 8 }, (_, i) => shownArrivalIds[i] ?? null)

  const BannerPriceForm = ({ id }: { id: number }) => {
    const current = bannerPrices.get(id)
    return (
      <form action={saveBannerPriceAction.bind(null, id)} className="mt-2 flex flex-wrap items-end gap-2">
        <div>
          <label className="block text-[11px] text-dark-4 mb-0.5">Precio oferta (₲)</label>
          <input name="offer_price" inputMode="numeric" defaultValue={current?.price ?? ''} placeholder="Ej: 1.650.000"
            className="w-32 border border-gray-3 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-blue" />
        </div>
        <div>
          <label className="block text-[11px] text-dark-4 mb-0.5">Precio anterior (tachado)</label>
          <input name="offer_old_price" inputMode="numeric" defaultValue={current?.old_price ?? ''} placeholder="Opcional"
            className="w-32 border border-gray-3 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-blue" />
        </div>
        <button type="submit" className="text-xs bg-blue text-dark font-semibold rounded-lg px-3 py-1.5 hover:bg-blue-dark ease-out duration-200">
          Guardar precio
        </button>
        {!current && (
          <span className="text-[11px] text-dark-4 basis-full">
            Sin precio cargado: se muestra el precio del producto vinculado (o nada si no hay producto).
          </span>
        )}
      </form>
    )
  }

  const BannerList = ({ items, withPrice = false }: { items: typeof banners; withPrice?: boolean }) => (
    <ul className="divide-y divide-gray-3">
      {(items ?? []).map((b) => (
        <li key={b.id} className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
          {b.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.image_url} alt={b.title} className="w-14 h-14 rounded-lg object-cover border border-gray-3 shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-dark text-sm break-words">{b.title}</p>
            {b.subtitle && <p className="text-xs text-dark-4">{b.subtitle}</p>}
            {b.link_url && <p className="text-xs text-dark-4 font-mono mt-0.5 break-all">→ {b.link_url}</p>}
            {withPrice && <BannerPriceForm id={b.id} />}
            <details className="mt-2 group/edit">
              <summary className="text-xs text-dark-3 hover:text-dark cursor-pointer select-none inline-flex items-center gap-1 border border-gray-3 rounded-lg px-2.5 py-1">
                ✏️ Editar banner
              </summary>
              <form action={updateBannerAction.bind(null, b.id)} className="mt-3 space-y-3 p-3 bg-gray-1 border border-gray-3 rounded-lg">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">Título</label>
                    <input name="title" required defaultValue={b.title ?? ''} className="w-full border border-gray-3 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-blue" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">Subtítulo</label>
                    <input name="subtitle" defaultValue={b.subtitle ?? ''} className="w-full border border-gray-3 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-blue" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">URL de imagen</label>
                    <input name="image_url" id={`edit-${b.id}-image-url`} defaultValue={b.image_url ?? ''} className="w-full border border-gray-3 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-blue" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">Orden <span className="text-dark-4">(0 = primero)</span></label>
                    <input name="order_index" type="number" min="0" defaultValue={b.order_index ?? 0} className="w-full border border-gray-3 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-blue" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">Cambiar imagen</label>
                    <BannerImageUpload inputId={`edit-${b.id}-image-url`} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">Cambiar producto vinculado <span className="text-dark-4">(si elegís uno, reemplaza el link)</span></label>
                    <ProductPicker name="product_slug" valueField="slug" emptyLabel="— Mantener link actual —" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-dark-3 mb-1">Link <span className="text-dark-4">(vacío = sin botón)</span></label>
                    <input name="link_url" defaultValue={b.link_url ?? ''} placeholder="/categoria/producto" className="w-full border border-gray-3 rounded-lg px-3 py-1.5 text-sm font-mono bg-white focus:outline-none focus:border-blue" />
                  </div>
                </div>
                <button type="submit" className="bg-blue text-dark text-sm font-semibold px-5 py-1.5 rounded-lg hover:bg-blue-dark ease-out duration-200">
                  Guardar cambios
                </button>
              </form>
            </details>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 sm:order-last">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${b.active ? 'bg-green/10 text-green' : 'bg-gray-3 text-dark-3'}`}>
              {b.active ? 'Activo' : 'Inactivo'}
            </span>
            <form action={toggleBannerAction.bind(null, b.id, !b.active)}>
              <button type="submit" className="text-xs text-dark-3 hover:text-dark border border-gray-3 rounded-lg px-2.5 py-1 ease-out duration-200">
                {b.active ? 'Ocultar' : 'Mostrar'}
              </button>
            </form>
            <form action={deleteBannerAction.bind(null, b.id)}>
              <button type="submit" className="text-xs text-red border border-red/20 rounded-lg px-2.5 py-1 ease-out duration-200">
                Eliminar
              </button>
            </form>
          </div>
        </li>
      ))}
    </ul>
  )

  const AddBannerForm = ({ type }: { type: 'slider' | 'banner' | 'hero_banner' }) => (
    <form action={addBannerAction} className="space-y-4 pt-4 border-t border-gray-3 mt-4">
      <input type="hidden" name="type" value={type} />
      <div>
        <label className="block text-xs font-medium text-dark-3 mb-1">Vincular producto <span className="text-dark-4">(buscá por nombre o código; completa título y link)</span></label>
        <ProductPicker name="product_slug" valueField="slug" fillTitleInputId={`${type}-title`} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-dark-3 mb-1">Título</label>
          <input name="title" id={`${type}-title`} required placeholder="Nombre del producto o banner" className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue" />
        </div>
        <div>
          <label className="block text-xs font-medium text-dark-3 mb-1">Subtítulo</label>
          <input name="subtitle" placeholder="Ej: Desde ₲ 1.650.000" className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue" />
        </div>
        <div>
          <label className="block text-xs font-medium text-dark-3 mb-1">URL de imagen</label>
          <input name="image_url" id={`${type}-image-url`} placeholder="https://..." className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue" />
        </div>
        <div>
          <label className="block text-xs font-medium text-dark-3 mb-1">Orden <span className="text-dark-4">(0 = primero)</span></label>
          <input name="order_index" type="number" defaultValue="0" min="0" className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-dark-3 mb-1">O subir imagen</label>
          <BannerImageUpload inputId={`${type}-image-url`} />
        </div>
        {type === 'hero_banner' && (
          <>
            <div>
              <label className="block text-xs font-medium text-dark-3 mb-1">Precio oferta especial (₲) <span className="text-dark-4">(opcional)</span></label>
              <input name="offer_price" inputMode="numeric" placeholder="Ej: 1.650.000" className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue" />
            </div>
            <div>
              <label className="block text-xs font-medium text-dark-3 mb-1">Precio anterior tachado (₲) <span className="text-dark-4">(opcional)</span></label>
              <input name="offer_old_price" inputMode="numeric" placeholder="Ej: 1.900.000" className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue" />
            </div>
          </>
        )}
      </div>
      <input type="hidden" name="link_url" value="" />
      <button type="submit" className="bg-blue text-dark text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-dark ease-out duration-200">
        Agregar
      </button>
    </form>
  )

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-dark">Banners y Secciones</h1>
        <p className="text-sm text-dark-3 mt-1">Configurá el contenido visual de la página principal.</p>
      </div>

      {/* ── Hero Sliders ───────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-3">
          <h2 className="font-semibold text-dark">Hero Slider</h2>
          <p className="text-xs text-dark-4 mt-0.5">Banner rotativo grande al inicio de la página. La imagen se ve entera, a la derecha del texto. Recomendado: 1000×800px.</p>
        </div>
        {sliders.length > 0 ? <BannerList items={sliders} /> : (
          <p className="px-5 py-4 text-sm text-dark-4">Sin sliders. Agregá uno abajo.</p>
        )}
        <div className="px-5 pb-5">
          <AddBannerForm type="slider" />
        </div>
      </div>

      {/* ── Productos debajo del banner ──────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-3">
          <h2 className="font-semibold text-dark">Cuatro productos debajo del banner</h2>
          <p className="text-xs text-dark-4 mt-0.5">
            La fila de <strong>cuatro productos</strong> debajo del banner grande. Se muestran los primeros 4 activos según su orden (0, 1, 2 y 3).
            Si hay menos de 4, la fila se completa sola con productos destacados.
          </p>
        </div>
        {heroBanners.length > 0 ? <BannerList items={heroBanners} withPrice /> : (
          <p className="px-5 py-4 text-sm text-dark-4">Sin productos elegidos: se muestran productos destacados. Agregá uno abajo.</p>
        )}
        <div className="px-5 pb-5">
          <AddBannerForm type="hero_banner" />
        </div>
      </div>

      {/* ── Nuevos Productos ──────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-3">
          <h2 className="font-semibold text-dark">Nuevos Productos 🆕</h2>
          <p className="text-xs text-dark-4 mt-0.5">
            Grilla de 8 productos debajo de las categorías. Tocá cada lugar para buscar el producto por nombre o código.
            Las fotos se cargan desde la ficha de cada producto (botón <strong>Editar / fotos</strong>).
            Los productos sin stock no se muestran en la tienda.
            Si quitás todos (✕) y guardás, vuelve a mostrar automáticamente los últimos productos cargados.
          </p>
          <p className="text-xs mt-1.5 font-medium text-dark-3">
            Estado actual: {usingManualSelection ? 'selección manual' : 'automático (últimos cargados)'}
          </p>
        </div>
        <form action={saveNewArrivalsAction} className="px-3 sm:px-5 py-4 space-y-2">
          {arrivalSlots.map((id, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-4 sm:w-5 text-xs text-dark-4 text-right shrink-0">{i + 1}</span>
              <ProductPicker
                name="new_arrival_id"
                valueField="id"
                initial={id ? productById.get(id) ?? null : null}
                emptyLabel="— Vacío —"
                showProductLinks
              />
            </div>
          ))}
          <div className="pt-2">
            <button type="submit" className="bg-blue text-dark text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-dark ease-out duration-200">
              Guardar Nuevos Productos
            </button>
          </div>
        </form>
      </div>

      {/* ── Banners Promocionales ─────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-3">
          <h2 className="font-semibold text-dark">Banners Promocionales</h2>
          <p className="text-xs text-dark-4 mt-0.5">
            Sección separada debajo del hero. El primero (orden 0) es el <strong>producto destacado</strong> (cuadro gris con la imagen centrada). Los siguientes (orden 1 y 2) son los <strong>dos banners pequeños</strong>. Máx. 3 activos.
          </p>
        </div>
        {promos.length > 0 ? <BannerList items={promos} /> : (
          <p className="px-5 py-4 text-sm text-dark-4">Sin banners promo. Agregá uno abajo.</p>
        )}
        <div className="px-5 pb-5">
          <AddBannerForm type="banner" />
        </div>
      </div>

      {/* ── Más Vendidos ──────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 p-5">
        <h2 className="font-semibold text-dark mb-1">Más Vendidos ⭐</h2>
        <p className="text-sm text-dark-3 mb-4">
          La sección "Más Vendidos" muestra los productos marcados como <strong>Destacado: Sí ⭐</strong>. Para editarlos, entrá al producto y cambiá el campo "Destacado".
        </p>
        <Link
          href="/admin/productos?sort=featured&order=desc"
          className="inline-flex items-center gap-2 bg-blue text-dark text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-dark ease-out duration-200"
        >
          Ver productos destacados →
        </Link>
      </div>

      {/* ── Cuenta Regresiva ──────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-1 border border-gray-3 p-5">
        <h2 className="font-semibold text-dark mb-1">Oferta por tiempo limitado ⏳</h2>
        <p className="text-sm text-dark-3 mb-4">
          Aparece en la home solo si está activada, tiene un producto asignado y no venció. El día de vencimiento cuenta completo.
        </p>
        <form action={saveCountdownAction} className="space-y-4">
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-dark cursor-pointer">
            <input
              name="countdown_enabled"
              type="checkbox"
              defaultChecked={countdown['countdown_enabled'] !== 'false'}
              className="w-4 h-4 rounded border-gray-4 text-dark focus:ring-dark"
            />
            Mostrar la oferta en la tienda
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-dark-3 mb-1">Título</label>
              <input
                name="countdown_title"
                defaultValue={countdown['countdown_title'] ?? ''}
                placeholder="Ej: OFERTA ESPECIAL"
                className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-dark-3 mb-1">Subtítulo</label>
              <input
                name="countdown_subtitle"
                defaultValue={countdown['countdown_subtitle'] ?? ''}
                placeholder="Ej: ¡Aprovechá antes que termine!"
                className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-dark-3 mb-1">Fecha de vencimiento</label>
              <input
                name="countdown_end_date"
                type="date"
                defaultValue={countdown['countdown_end_date'] ?? ''}
                className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-dark-3 mb-1">Producto asignado <span className="text-dark-4">(muestra nombre y enlaza al producto)</span></label>
              <ProductPicker
                name="countdown_product_slug"
                valueField="slug"
                initial={countdownProduct}
                emptyLabel="— Sin producto —"
              />
            </div>
          </div>
          <button type="submit" className="bg-blue text-dark text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-dark ease-out duration-200">
            Guardar configuración
          </button>
        </form>
      </div>
    </div>
  )
}

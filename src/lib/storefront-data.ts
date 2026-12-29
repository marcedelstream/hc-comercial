import { cache } from 'react'
import { supabase } from './supabase-admin'
import { parseProductExtra, productExtraKey } from './product-extra'
import type { StaticProduct, StaticCategory, StaticHeroSlider, StaticHeroBanner } from '@/data/staticData'

// ── Mappers ───────────────────────────────────────────────────

function mapProduct(p: Record<string, unknown>): StaticProduct {
  const cat = p.categories as { name: string; slug: string } | null
  const images = ((p.images as string[]) ?? []).filter(Boolean)
  const productVariants = images.length > 0
    ? images.map((image, index) => ({
        image,
        color:     '',
        size:      '',
        isDefault: index === 0,
      }))
    : [{
        image:     '',
        color:     '',
        size:      '',
        isDefault: true,
      }]

  return {
    id:               String(p.id),
    title:            String(p.name ?? ''),
    shortDescription: String(p.short_description ?? ''),
    description:      String(p.description ?? ''),
    price:            Number(p.price ?? 0),
    discountedPrice:  p.sale_price ? Number(p.sale_price) : null,
    slug:             String(p.slug),
    quantity:         Number(p.stock ?? 0),
    updatedAt:        String(p.updated_at ?? ''),
    category: {
      title: cat?.name  ?? '',
      slug:  cat?.slug  ?? '',
    },
    productVariants,
    reviews:              0,
    tags:                 (p.tags as string[]) ?? [],
    offers:               [],
    sku:                  String(p.ascont_barcode ?? p.id),
    additionalInformation: Array.isArray(p.additional_information)
      ? (p.additional_information as { name: string; description: string }[]).filter(
          (s) => s?.name || s?.description
        )
      : [],
  }
}

function mapCategory(c: Record<string, unknown>): StaticCategory {
  return {
    id:        Number(c.id),
    title:     String(c.name ?? ''),
    slug:      String(c.slug),
    img:       (c.image_url as string) ?? null,
    updatedAt: String(c.updated_at ?? ''),
  }
}

// ── Visibilidad sin stock ─────────────────────────────────────
// Por defecto solo se muestran productos con stock. Desde /admin/sin-stock se puede:
//  - elegir productos puntuales que se muestran igual (site_settings.out_of_stock_visible_ids)
//  - mostrar todos los productos sin stock (site_settings.out_of_stock_show_all)
export type StockRule = { showAll: boolean; ids: number[] }

export function parseBool(value: unknown): boolean {
  return value === true || value === "true" || value === "\"true\""
}

export const getStockRule = cache(async (): Promise<StockRule> => {
  const { data } = await supabase
    .from("site_settings")
    .select("key, value")
    .in("key", ["out_of_stock_visible_ids", "out_of_stock_show_all"])
  let showAll = false
  let ids: number[] = []
  for (const row of data ?? []) {
    if (row.key === "out_of_stock_show_all") showAll = parseBool(row.value)
    if (row.key === "out_of_stock_visible_ids") ids = parseIdList(row.value)
  }
  return { showAll, ids }
})

// Filtro PostgREST para usar con .or(): siempre devuelve una condición válida
export function stockFilter(rule: StockRule): string {
  if (rule.showAll) return "id.gt.0" // sin filtro de stock
  if (rule.ids.length > 0) return `stock.gt.0,id.in.(${rule.ids.join(",")})`
  return "stock.gt.0"
}

// ── Productos ─────────────────────────────────────────────────

export async function getAllProductsFromDB(): Promise<StaticProduct[]> {
  const rule = await getStockRule()
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('active', true)
    .or(stockFilter(rule))
    .order('featured', { ascending: false })
  return (data ?? []).map(mapProduct)
}

export async function getProductBySlugFromDB(slug: string): Promise<StaticProduct | null> {
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('slug', slug)
    .eq('active', true)
    .single()
  if (!data) return null

  const { data: extraRow } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', productExtraKey(data.id))
    .maybeSingle()
  return { ...mapProduct(data), ...parseProductExtra(extraRow?.value) }
}

export async function getProductByIdFromDB(id: string): Promise<StaticProduct | null> {
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('id', parseInt(id))
    .eq('active', true)
    .single()
  return data ? mapProduct(data) : null
}

export async function getProductsPaginatedFromDB(opts: {
  page: number
  limit: number
  categorySlug?: string
  minPrice?: number
  maxPrice?: number
  search?: string
}): Promise<{ products: StaticProduct[]; total: number }> {
  const rule = await getStockRule()
  const { page, limit, categorySlug, minPrice, maxPrice, search } = opts
  const offset = (page - 1) * limit

  let categoryId: number | null = null
  if (categorySlug) {
    const { data: cat } = await supabase.from('categories').select('id').eq('slug', categorySlug).single()
    if (!cat) return { products: [], total: 0 }
    categoryId = cat.id
  }

  let query = supabase
    .from('products')
    .select('*, categories(name, slug)', { count: 'exact' })
    .eq('active', true)
    .or(stockFilter(rule))

  if (categoryId !== null) query = query.eq('category_id', categoryId)
  if (minPrice !== undefined) query = query.gte('price', minPrice)
  if (maxPrice !== undefined) query = query.lte('price', maxPrice)
  if (search) query = query.ilike('name', `%${search}%`)

  const { data, count } = await query.order('name').range(offset, offset + limit - 1)
  return { products: (data ?? []).map(mapProduct), total: count ?? 0 }
}

export async function getFeaturedProductsFromDB(limit = 8): Promise<StaticProduct[]> {
  const rule = await getStockRule()
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('active', true)
    .or(stockFilter(rule))
    .eq('featured', true)
    .limit(limit)
  return (data ?? []).map(mapProduct)
}

// IDs elegidos desde /admin/banners → "Nuevos Productos" (site_settings.new_arrivals_product_ids)
export function parseIdList(value: unknown): number[] {
  let raw: unknown = value
  if (typeof value === 'string') {
    try { raw = JSON.parse(value) } catch { raw = value.split(',') }
  }
  if (!Array.isArray(raw)) return []
  return raw.map((v) => parseInt(String(v), 10)).filter((n) => Number.isFinite(n) && n > 0)
}

export async function getNewArrivalsFromDB(limit = 8): Promise<StaticProduct[]> {
  const rule = await getStockRule()
  const { data: setting } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'new_arrivals_product_ids')
    .maybeSingle()

  const ids = parseIdList(setting?.value)
  if (ids.length > 0) {
    const { data } = await supabase
      .from('products')
      .select('*, categories(name, slug)')
      .in('id', ids)
      .eq('active', true)
      .or(stockFilter(rule))
    const byId = new Map((data ?? []).map((p) => [Number(p.id), p as Record<string, unknown>]))
    const selected = ids
      .map((id) => byId.get(id))
      .filter((p): p is Record<string, unknown> => !!p)
      .map(mapProduct)
    if (selected.length > 0) return selected.slice(0, limit)
  }

  // Sin selección manual: los productos cargados más recientemente
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('active', true)
    .or(stockFilter(rule))
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []).map(mapProduct)
}

export async function getRelatedProductsFromDB(
  categorySlug: string,
  tags: string[],
  currentId: string,
  limit = 8
): Promise<StaticProduct[]> {
  const rule = await getStockRule()
  const { data: catData } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', categorySlug)
    .single()

  if (!catData) return []

  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('active', true)
    .or(stockFilter(rule))
    .eq('category_id', catData.id)
    .neq('id', parseInt(currentId))
    .limit(limit)
  return (data ?? []).map(mapProduct)
}

// ── Categorías ────────────────────────────────────────────────

export async function getCategoriesFromDB(): Promise<StaticCategory[]> {
  const { data } = await supabase
    .from('categories')
    .select('*')
    .eq('active', true)
    .order('name')
  return (data ?? []).map(mapCategory)
}

export async function getCategoryBySlugFromDB(slug: string): Promise<StaticCategory | null> {
  const { data } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('active', true)
    .single()
  return data ? mapCategory(data) : null
}

// IDs de categorías ocultas en la página principal (site_settings.hidden_category_ids, desde /admin/categorias).
// Se guardan las ocultas y no se usa categories.active, porque al desactivar una categoría
// sus productos se quedan sin categoría y se rompen sus links.
export async function getVisibleCategoriesFromDB(): Promise<StaticCategory[]> {
  const [categories, { data }] = await Promise.all([
    getCategoriesFromDB(),
    supabase.from('site_settings').select('value').eq('key', 'hidden_category_ids').maybeSingle(),
  ])
  const hidden = new Set(parseIdList(data?.value))
  return categories.filter((c) => !hidden.has(c.id))
}

// ── Hero banners ──────────────────────────────────────────────

export async function getHeroSlidersFromDB(): Promise<StaticHeroSlider[]> {
  const { data } = await supabase
    .from('banners')
    .select('*')
    .eq('active', true)
    .eq('type', 'slider')
    .order('order_index')
    .order('id')

  return (data ?? []).map((b, i) => ({
    id:           b.id ?? i + 1,
    discountRate: 0,
    sliderImage:  b.image_url ?? '',
    updatedAt:    b.updated_at ?? '',
    product: {
      price:            0,
      discountedPrice:  null,
      title:            b.title ?? '',
      slug:             b.link_url ?? '#',
      shortDescription: b.subtitle ?? '',
    },
  }))
}

// Precio "Oferta especial" de un banner lateral del hero.
// Se guarda en site_settings con key `banner_price_<id>` → { price, old_price }.
export type BannerPrice = { price: number; old_price: number | null }

export function parseBannerPrice(value: unknown): BannerPrice | null {
  let raw: unknown = value
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw) } catch { return null }
  }
  if (!raw || typeof raw !== 'object') return null
  const price = Number((raw as Record<string, unknown>).price ?? 0)
  const old = Number((raw as Record<string, unknown>).old_price ?? 0)
  if (!Number.isFinite(price) || price <= 0) return null
  return { price, old_price: Number.isFinite(old) && old > price ? old : null }
}

function slugFromLink(link: string | null | undefined): string | null {
  if (!link) return null
  const last = link.split('?')[0].split('/').filter(Boolean).pop()
  return last || null
}

export async function getHeroBannersFromDB(): Promise<StaticHeroBanner[]> {
  const { data } = await supabase
    .from('banners')
    .select('*')
    .eq('active', true)
    .eq('type', 'hero_banner')
    .order('order_index')
    .order('id')

  const banners = data ?? []
  if (banners.length === 0) return []

  // Precios cargados manualmente desde el admin
  const { data: priceRows } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', banners.map((b) => `banner_price_${b.id}`))
  const manual = new Map<string, BannerPrice>()
  for (const row of priceRows ?? []) {
    const parsed = parseBannerPrice(row.value)
    if (parsed) manual.set(row.key, parsed)
  }

  // Si no tiene precio cargado: se usa el precio del producto vinculado al banner
  const slugs = banners
    .filter((b) => !manual.has(`banner_price_${b.id}`))
    .map((b) => slugFromLink(b.link_url))
    .filter((s): s is string => !!s)
  const productPrices = new Map<string, { price: number; sale: number | null }>()
  if (slugs.length > 0) {
    const { data: prods } = await supabase
      .from('products')
      .select('slug, price, sale_price')
      .in('slug', slugs)
      .eq('active', true)
    for (const p of prods ?? []) {
      productPrices.set(p.slug, {
        price: Number(p.price ?? 0),
        sale:  p.sale_price ? Number(p.sale_price) : null,
      })
    }
  }

  return banners.map((b) => {
    let price = 0
    let discountedPrice: number | null = null
    const m = manual.get(`banner_price_${b.id}`)
    if (m) {
      if (m.old_price) { price = m.old_price; discountedPrice = m.price }
      else price = m.price
    } else {
      const slug = slugFromLink(b.link_url)
      const prod = slug ? productPrices.get(slug) : undefined
      if (prod) {
        price = prod.price
        discountedPrice = prod.sale && prod.sale < prod.price ? prod.sale : null
      }
    }
    return {
      id:          b.id,
      bannerName:  b.title ?? '',
      subtitle:    b.subtitle ?? '',
      bannerImage: b.image_url ?? '',
      updatedAt:   b.updated_at ?? '',
      product: {
        price,
        discountedPrice,
        title: b.title ?? '',
        slug:  b.link_url ?? '#',
      },
    }
  })
}

export async function getPromoBannersFromDB(): Promise<StaticHeroBanner[]> {
  const { data } = await supabase
    .from('banners')
    .select('*')
    .eq('active', true)
    .eq('type', 'banner')
    .order('order_index')
    .order('id')

  return (data ?? []).map((b) => ({
    id:          b.id,
    bannerName:  b.title ?? '',
    subtitle:    b.subtitle ?? '',
    bannerImage: b.image_url ?? '',
    updatedAt:   b.updated_at ?? '',
    product: {
      price:           0,
      discountedPrice: null,
      title:           b.title ?? '',
      slug:            b.link_url ?? '#',
    },
  }))
}

export async function getProductsOnSaleFromDB(): Promise<StaticProduct[]> {
  const rule = await getStockRule()
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .eq('active', true)
    .or(stockFilter(rule))
    .not('sale_price', 'is', null)
    .order('name')
  return (data ?? []).map(mapProduct)
}

// ── Header settings ───────────────────────────────────────────

export async function getHeaderSettingsFromDB() {
  const { data } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', ['header_text', 'site_name'])

  const map: Record<string, string> = {}
  for (const row of data ?? []) {
    map[row.key] = typeof row.value === 'string'
      ? row.value.replace(/^"|"$/g, '')
      : String(row.value)
  }

  return {
    id:          1,
    headerText:  map['header_text'] ?? 'Envíos a todo el Paraguay · WhatsApp: +595982800258',
    headerLogo:  null,
    emailLogo:   null,
  }
}

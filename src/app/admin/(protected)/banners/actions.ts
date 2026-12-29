'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'

export async function addBannerAction(formData: FormData) {
  const productSlug = (formData.get('product_slug') as string) || null
  const rawLink = (formData.get('link_url') as string) || null

  let link_url = rawLink
  if (!link_url && productSlug) {
    const { data: prod } = await supabaseAdmin
      .from('products')
      .select('slug, categories(slug)')
      .eq('slug', productSlug)
      .single()
    const catSlug = (prod?.categories as unknown as { slug: string } | null)?.slug
    link_url = catSlug ? `/${catSlug}/${productSlug}` : `/products/${productSlug}`
  }

  const { data: inserted } = await supabaseAdmin.from('banners').insert({
    title:       formData.get('title') as string,
    subtitle:    (formData.get('subtitle') as string) || null,
    image_url:   formData.get('image_url') as string,
    link_url,
    type:        (formData.get('type') as string) || 'slider',
    order_index: parseInt(formData.get('order_index') as string) || 0,
    active:      true,
  }).select('id').single()

  if (inserted?.id && formData.has('offer_price')) {
    await writeBannerPrice(inserted.id, formData)
  }
  revalidatePath('/admin/banners')
  revalidatePath('/')
}

// Acepta "1.650.000", "₲ 1650000", "1650000" → 1650000
function parseGuaranies(value: FormDataEntryValue | null): number {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits ? parseInt(digits, 10) : 0
}

// Guarda el precio "Oferta especial" del banner en site_settings (banner_price_<id>).
// Si el precio queda vacío se borra y el banner usa el precio del producto vinculado.
async function writeBannerPrice(id: number, formData: FormData) {
  const key = `banner_price_${id}`
  const price = parseGuaranies(formData.get('offer_price'))
  const old = parseGuaranies(formData.get('offer_old_price'))
  if (price <= 0) {
    await supabaseAdmin.from('site_settings').delete().eq('key', key)
    return
  }
  await supabaseAdmin
    .from('site_settings')
    .upsert({ key, value: { price, old_price: old > price ? old : null } }, { onConflict: 'key' })
}

export async function saveBannerPriceAction(id: number, formData: FormData) {
  await writeBannerPrice(id, formData)
  revalidatePath('/admin/banners')
  revalidatePath('/')
}

export async function toggleBannerAction(id: number, active: boolean) {
  await supabaseAdmin.from('banners').update({ active }).eq('id', id)
  revalidatePath('/admin/banners')
  revalidatePath('/')
}

export async function deleteBannerAction(id: number) {
  await supabaseAdmin.from('banners').delete().eq('id', id)
  await supabaseAdmin.from('site_settings').delete().eq('key', `banner_price_${id}`)
  revalidatePath('/admin/banners')
  revalidatePath('/')
}

// Productos elegidos para la sección "Nuevos Productos" del home (máx. 8, en orden)
export async function saveNewArrivalsAction(formData: FormData) {
  const ids: number[] = []
  for (const v of formData.getAll('new_arrival_id')) {
    const n = parseInt(String(v), 10)
    if (Number.isFinite(n) && n > 0 && !ids.includes(n)) ids.push(n)
  }
  await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'new_arrivals_product_ids', value: ids.slice(0, 8) }, { onConflict: 'key' })
  revalidatePath('/admin/banners')
  revalidatePath('/')
}

export async function saveCountdownAction(formData: FormData) {
  const settings = [
    { key: 'countdown_enabled',      value: formData.get('countdown_enabled') === 'on' ? 'true' : 'false' },
    { key: 'countdown_title',        value: formData.get('countdown_title')        as string },
    { key: 'countdown_subtitle',     value: formData.get('countdown_subtitle')     as string },
    { key: 'countdown_end_date',     value: formData.get('countdown_end_date')     as string },
    { key: 'countdown_product_slug', value: formData.get('countdown_product_slug') as string },
  ]
  for (const s of settings) {
    await supabaseAdmin
      .from('site_settings')
      .upsert({ key: s.key, value: s.value }, { onConflict: 'key' })
  }
  revalidatePath('/admin/banners')
  revalidatePath('/')
}

// Editar un banner existente (título, subtítulo, imagen, orden y producto/link)
export async function updateBannerAction(id: number, formData: FormData) {
  const productSlug = (formData.get('product_slug') as string) || null
  let link_url = ((formData.get('link_url') as string) ?? '').trim() || null

  if (productSlug) {
    const { data: prod } = await supabaseAdmin
      .from('products')
      .select('slug, categories(slug)')
      .eq('slug', productSlug)
      .single()
    const catSlug = (prod?.categories as unknown as { slug: string } | null)?.slug
    link_url = catSlug ? `/${catSlug}/${productSlug}` : `/products/${productSlug}`
  }

  const image_url = ((formData.get('image_url') as string) ?? '').trim()

  await supabaseAdmin.from('banners').update({
    title:       ((formData.get('title') as string) ?? '').trim(),
    subtitle:    ((formData.get('subtitle') as string) ?? '').trim() || null,
    ...(image_url ? { image_url } : {}),
    link_url,
    order_index: parseInt(formData.get('order_index') as string) || 0,
    updated_at:  new Date().toISOString(),
  }).eq('id', id)

  revalidatePath('/admin/banners')
  revalidatePath('/')
}

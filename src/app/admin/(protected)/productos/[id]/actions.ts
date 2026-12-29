'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'
import { parseIdList } from '@/lib/storefront-data'
import { productExtraKey } from '@/lib/product-extra'
import { youtubeId } from '@/utils/youtube'

// Productos cuya categoría se eligió a mano: la sincronización con AsCont no la pisa.
async function markManualCategory(id: number): Promise<boolean> {
  const { data, error: readError } = await supabaseAdmin
    .from('site_settings')
    .select('value')
    .eq('key', 'manual_category_product_ids')
    .maybeSingle()
  if (readError) return false // sin la lista actual no se escribe, para no borrar las demás
  const ids = parseIdList(data?.value)
  if (ids.includes(id)) return true
  const { error } = await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'manual_category_product_ids', value: [...ids, id] }, { onConflict: 'key' })
  return !error
}

export async function updateProductAction(id: number, formData: FormData): Promise<{ error?: string }> {
  const salePriceRaw  = formData.get('sale_price') as string
  const categoryIdRaw = formData.get('category_id') as string
  const specsRaw      = formData.get('additional_information') as string

  let additionalInformation: { name: string; description: string }[] = []
  try {
    const parsed = JSON.parse(specsRaw || '[]')
    if (Array.isArray(parsed)) {
      additionalInformation = parsed.filter(
        (s) => s && typeof s.name === 'string' && typeof s.description === 'string'
      )
    }
  } catch { /* mantener vacío si el JSON es inválido */ }

  const videoRaw = ((formData.get('video_url') as string) ?? '').trim()
  const videoId = youtubeId(videoRaw)
  if (videoRaw && !videoId) {
    return { error: 'El link del video no es de YouTube. Copiá el link del video o el código para insertar.' }
  }
  const specsTitle = ((formData.get('specs_title') as string) ?? '').trim()
  const categoryId = categoryIdRaw ? parseInt(categoryIdRaw) : null

  const { data: before } = await supabaseAdmin.from('products').select('category_id').eq('id', id).single()

  const { error } = await supabaseAdmin.from('products').update({
    featured:               formData.get('featured') === 'true',
    active:                 formData.get('active') === 'true',
    sale_price:             salePriceRaw ? parseFloat(salePriceRaw) : null,
    category_id:            categoryId,
    short_description:      formData.get('short_description') as string,
    description:            formData.get('description') as string,
    additional_information: additionalInformation,
    updated_at:             new Date().toISOString(),
  }).eq('id', id)
  if (error) return { error: `No se pudo guardar: ${error.message}` }

  const { error: extraError } = await supabaseAdmin
    .from('site_settings')
    .upsert(
      { key: productExtraKey(id), value: { video_id: videoId, specs_title: specsTitle || null } },
      { onConflict: 'key' }
    )

  const categoryKept = before?.category_id === categoryId || (await markManualCategory(id))

  revalidatePath('/admin/productos')
  revalidatePath('/ofertas')
  await revalidateProductImagePaths(id)

  if (extraError) return { error: 'Se guardó el producto, pero no el video ni el título de especificaciones. Probá de nuevo.' }
  if (!categoryKept) return { error: 'Se guardó, pero la próxima sincronización podría cambiar la categoría. Probá de nuevo.' }
  return {}
}

async function revalidateProductImagePaths(id: number) {
  const { data: product } = await supabaseAdmin
    .from('products')
    .select('slug, categories(slug)')
    .eq('id', id)
    .single()

  revalidatePath(`/admin/productos/${id}`)
  revalidatePath('/')
  revalidatePath('/shop')

  if (!product?.slug) return

  revalidatePath(`/products/${product.slug}`)

  const category = product.categories as { slug?: string } | null
  if (category?.slug) {
    revalidatePath(`/${category.slug}/${product.slug}`)
  }
}

export async function addProductImageAction(id: number, imageUrl: string) {
  const { data: p } = await supabaseAdmin.from('products').select('images').eq('id', id).single()
  const current = (p?.images as string[]) ?? []
  await supabaseAdmin.from('products').update({
    images:     [...current, imageUrl],
    updated_at: new Date().toISOString(),
  }).eq('id', id)
  await revalidateProductImagePaths(id)
}

export async function removeProductImageAction(id: number, imageUrl: string) {
  const { data: p } = await supabaseAdmin.from('products').select('images').eq('id', id).single()
  const current = (p?.images as string[]) ?? []
  await supabaseAdmin.from('products').update({
    images:     current.filter(img => img !== imageUrl),
    updated_at: new Date().toISOString(),
  }).eq('id', id)
  await revalidateProductImagePaths(id)
}

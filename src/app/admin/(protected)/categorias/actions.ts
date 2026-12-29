'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { parseIdList } from '@/lib/storefront-data'
import { revalidatePath } from 'next/cache'

function revalidateCategories() {
  revalidatePath('/admin/categorias')
  revalidatePath('/')
}

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function addCategoryAction(formData: FormData) {
  const name = (formData.get('name') as string)?.trim()
  if (!name) return
  await supabaseAdmin.from('categories').upsert(
    { name, slug: toSlug(name), active: true, updated_at: new Date().toISOString() },
    { onConflict: 'slug', ignoreDuplicates: false }
  )
  revalidateCategories()
}

// Ilustración de la categoría (null = vuelve al ícono por defecto)
export async function setCategoryImageAction(id: number, imageUrl: string | null): Promise<{ error?: string }> {
  const { error } = await supabaseAdmin
    .from('categories')
    .update({ image_url: imageUrl, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) return { error: 'No se pudo guardar' }
  revalidateCategories()
  return {}
}

// Mostrar u ocultar categorías en la página principal (site_settings.hidden_category_ids)
export async function setCategoryVisibleAction(ids: number[], visible: boolean): Promise<{ error?: string }> {
  const { data, error: readError } = await supabaseAdmin
    .from('site_settings')
    .select('value')
    .eq('key', 'hidden_category_ids')
    .maybeSingle()
  if (readError) return { error: 'No se pudo guardar' }

  const hidden = new Set(parseIdList(data?.value))
  for (const id of ids) {
    if (visible) hidden.delete(id)
    else hidden.add(id)
  }
  const { error } = await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'hidden_category_ids', value: [...hidden] }, { onConflict: 'key' })
  if (error) return { error: 'No se pudo guardar' }
  revalidateCategories()
  return {}
}

export async function setAllCategoriesVisibleAction(ids: number[], visible: boolean) {
  await setCategoryVisibleAction(ids, visible)
}

export async function deleteCategoryAction(id: number) {
  const { count } = await supabaseAdmin
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id)
  if ((count ?? 0) > 0) return
  await supabaseAdmin.from('categories').delete().eq('id', id)
  revalidateCategories()
  revalidatePath('/admin/productos')
}

'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { parseIdList } from '@/lib/storefront-data'
import { revalidatePath } from 'next/cache'

function refresh() {
  revalidatePath('/admin/sin-stock')
  // Refresca toda la tienda (home, tienda, fichas) para que el cambio se vea ya
  revalidatePath('/', 'layout')
}

async function readVisibleIds(): Promise<number[]> {
  const { data } = await supabaseAdmin
    .from('site_settings')
    .select('value')
    .eq('key', 'out_of_stock_visible_ids')
    .maybeSingle()
  return parseIdList(data?.value)
}

async function writeVisibleIds(ids: number[]) {
  await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'out_of_stock_visible_ids', value: ids }, { onConflict: 'key' })
}

export async function setShowAllWithoutStockAction(formData: FormData) {
  const showAll = formData.get('show_all') === 'true'
  await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'out_of_stock_show_all', value: showAll }, { onConflict: 'key' })
  refresh()
}

export async function addVisibleProductAction(formData: FormData) {
  const id = parseInt(String(formData.get('product_id') ?? ''), 10)
  if (!Number.isFinite(id) || id <= 0) return
  const ids = await readVisibleIds()
  if (!ids.includes(id)) await writeVisibleIds([...ids, id])
  refresh()
}

export async function removeVisibleProductAction(id: number) {
  const ids = await readVisibleIds()
  await writeVisibleIds(ids.filter((x) => x !== id))
  refresh()
}

export async function markAlertNotifiedAction(id: number, notified: boolean) {
  await supabaseAdmin
    .from('stock_alerts')
    .update({ notified, notified_at: notified ? new Date().toISOString() : null })
    .eq('id', id)
  revalidatePath('/admin/sin-stock')
}

export async function deleteAlertAction(id: number) {
  await supabaseAdmin.from('stock_alerts').delete().eq('id', id)
  revalidatePath('/admin/sin-stock')
}

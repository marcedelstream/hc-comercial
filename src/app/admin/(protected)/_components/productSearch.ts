'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'

export type PickerProduct = {
  id: number
  name: string
  slug: string
  stock: number
  sku: string | null
  image: string | null
}

// Buscador del popup "Elegir producto": busca por nombre, código de barras o slug.
// "horno gas" encuentra "HORNO INDUSTRIAL A GAS".
export async function searchProductsAction(query: string): Promise<PickerProduct[]> {
  const words = String(query ?? '')
    .replace(/[,()%*\\:"]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  let req = supabaseAdmin
    .from('products')
    .select('id, name, slug, stock, images, ascont_barcode')
    .eq('active', true)

  if (words.length > 0) {
    const pattern = `%${words.join('%')}%`
    req = req.or(`name.ilike.${pattern},ascont_barcode.ilike.${pattern},slug.ilike.${pattern}`)
  }

  const { data } = await req.order('name').limit(40)
  return (data ?? []).map((p) => ({
    id:    p.id as number,
    name:  String(p.name ?? ''),
    slug:  String(p.slug ?? ''),
    stock: Number(p.stock ?? 0),
    sku:   (p.ascont_barcode as string | null) ?? null,
    image: (((p.images as string[] | null) ?? []).filter(Boolean)[0]) ?? null,
  }))
}

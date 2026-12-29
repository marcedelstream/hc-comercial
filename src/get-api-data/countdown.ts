import { staticCountdown } from "@/data/staticData";
import { supabaseAdmin } from "@/lib/supabase-admin";

const useDB = !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
              process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'REEMPLAZAR_CON_ANON_KEY'

// La oferta aparece solo si está activada en el panel, tiene un producto visible asignado y no venció
export const getCountdowns = async () => {
  if (!useDB) return [staticCountdown];

  const { data } = await supabaseAdmin
    .from('site_settings')
    .select('key, value')
    .in('key', ['countdown_title', 'countdown_subtitle', 'countdown_end_date', 'countdown_product_slug', 'countdown_enabled'])

  if (!data || data.length === 0) return [];

  const map: Record<string, string> = {}
  for (const row of data) {
    map[row.key] = typeof row.value === 'string'
      ? row.value.replace(/^"|"$/g, '')
      : String(row.value ?? '')
  }

  if (map['countdown_enabled'] === 'false' || !map['countdown_product_slug']) return [];

  // El día de vencimiento cuenta completo, en hora de Paraguay
  const endDate = map['countdown_end_date'] ? `${map['countdown_end_date']}T23:59:59-03:00` : undefined
  if (endDate && new Date(endDate).getTime() < Date.now()) return [];

  let productTitle: string | undefined
  let productHref: string | undefined
  let productImage: string | undefined

  const productSlug = map['countdown_product_slug']
  if (productSlug) {
    const { data: prod } = await supabaseAdmin
      .from('products')
      .select('name, slug, images, categories(slug)')
      .eq('slug', productSlug)
      .eq('active', true)
      .single()

    if (prod) {
      productTitle = prod.name
      productImage = ((prod.images as string[] | null) ?? []).filter(Boolean)[0]
      const catSlug = (prod.categories as unknown as { slug: string } | null)?.slug
      productHref = catSlug ? `/${catSlug}/${prod.slug}` : `/products/${prod.slug}`
    }
  }

  if (!productTitle) return [];

  return [{
    ...staticCountdown,
    title:    map['countdown_title']    || staticCountdown.title,
    subtitle: map['countdown_subtitle'] || staticCountdown.subtitle,
    endDate:  endDate,
    product:  { title: productTitle, href: productHref, image: productImage },
  }];
};

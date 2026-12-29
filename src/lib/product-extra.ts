// Datos extra de un producto que se cargan desde el panel.
// Se guardan en site_settings con key `product_extra_<id>` (igual que banner_price_<id>),
// así no hace falta modificar la tabla products que sincroniza AsCont.
export const DEFAULT_SPECS_TITLE = 'Especificaciones técnicas'

export type ProductExtra = { videoId: string | null; specsTitle: string | null }

export const productExtraKey = (id: number | string) => `product_extra_${id}`

export function parseProductExtra(value: unknown): ProductExtra {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
  return { videoId: text(raw.video_id), specsTitle: text(raw.specs_title) }
}

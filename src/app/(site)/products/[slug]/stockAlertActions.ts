'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'

export type StockAlertState = { ok: boolean; message: string } | null

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const looksLikePhone = (v: string) => v.replace(/\D/g, '').length >= 6

// "Avisarme cuando haya stock": guarda el pedido para que HC avise al cliente.
export async function createStockAlertAction(
  productId: number,
  _prev: StockAlertState,
  formData: FormData,
): Promise<StockAlertState> {
  // Campo trampa para bots: un humano no lo ve ni lo completa
  if (String(formData.get('website') ?? '').trim()) {
    return { ok: true, message: '¡Listo! Te avisamos apenas tengamos stock.' }
  }

  const name = String(formData.get('name') ?? '').trim().slice(0, 80)
  const contact = String(formData.get('contact') ?? '').trim().slice(0, 120)

  if (!contact || (!looksLikePhone(contact) && !looksLikeEmail(contact))) {
    return { ok: false, message: 'Ingresá un WhatsApp/teléfono o un email válido.' }
  }

  const { data: product } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', productId)
    .eq('active', true)
    .maybeSingle()
  if (!product) return { ok: false, message: 'No encontramos este producto.' }

  // Evita duplicados: mismo producto + mismo contacto todavía sin avisar
  const { data: existing, error: readError } = await supabaseAdmin
    .from('stock_alerts')
    .select('id')
    .eq('product_id', productId)
    .eq('contact', contact)
    .eq('notified', false)
    .limit(1)

  if (readError) {
    return { ok: false, message: 'No pudimos registrar el aviso. Escribinos por WhatsApp y te avisamos.' }
  }

  if (!existing || existing.length === 0) {
    const { error } = await supabaseAdmin.from('stock_alerts').insert({
      product_id:    productId,
      customer_name: name || null,
      contact,
    })
    if (error) {
      return { ok: false, message: 'No pudimos registrar el aviso. Escribinos por WhatsApp y te avisamos.' }
    }
  }

  revalidatePath('/admin/sin-stock')
  return { ok: true, message: '¡Listo! Te avisamos apenas tengamos stock.' }
}

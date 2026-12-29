'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { LEGAL_PAGES, legalKey, type LegalSlug } from '@/lib/legal'
import { revalidatePath } from 'next/cache'

export async function saveLegalPageAction(slug: LegalSlug, html: string): Promise<{ error?: string }> {
  if (!LEGAL_PAGES.some((p) => p.slug === slug)) return { error: 'Página desconocida.' }
  const { error } = await supabaseAdmin
    .from('site_settings')
    .upsert(
      { key: legalKey(slug), value: { html, updated_at: new Date().toISOString() } },
      { onConflict: 'key' }
    )
  if (error) return { error: `No se pudo guardar: ${error.message}` }
  revalidatePath('/admin/paginas')
  revalidatePath(`/${slug}`)
  return {}
}

import { supabase } from './supabase-admin'
import { defaultPrivacyHtml } from '@/data/legalContent'

// Páginas legales editables desde /admin/paginas.
// Se guardan en site_settings (legal_privacidad / legal_terminos) como { html, updated_at }.
export type LegalSlug = 'privacidad' | 'terminos'
export type LegalContent = { html: string; updatedAt: string | null }

export const LEGAL_PAGES: { slug: LegalSlug; title: string }[] = [
  { slug: 'privacidad', title: 'Política de Privacidad' },
  { slug: 'terminos',   title: 'Términos y Condiciones' },
]

const DEFAULTS: Record<LegalSlug, LegalContent> = {
  privacidad: { html: defaultPrivacyHtml, updatedAt: '30 de julio de 2025' },
  terminos:   { html: '', updatedAt: null },
}

const useDB = !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
              process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'REEMPLAZAR_CON_ANON_KEY'

export const legalKey = (slug: LegalSlug) => `legal_${slug}`

export async function getLegalContent(slug: LegalSlug): Promise<LegalContent> {
  if (!useDB) return DEFAULTS[slug]
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', legalKey(slug))
    .maybeSingle()
  const value = data?.value as { html?: string; updated_at?: string } | null | undefined
  if (!value?.html) return DEFAULTS[slug]
  return {
    html: value.html,
    updatedAt: value.updated_at
      ? new Date(value.updated_at).toLocaleDateString('es-PY', {
          day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Asuncion',
        })
      : null,
  }
}

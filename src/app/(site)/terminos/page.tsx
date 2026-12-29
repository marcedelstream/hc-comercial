import { Metadata } from 'next'
import LegalPage from '@/components/Legal/LegalPage'
import { getLegalContent } from '@/lib/legal'

export const revalidate = 300

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://hccomercial.com.py'

export const metadata: Metadata = {
  title: 'Términos y Condiciones | HC COMERCIAL',
  description: 'Términos y condiciones de compra de HC COMERCIAL S.R.L.',
  alternates: { canonical: `${SITE_URL}/terminos` },
  robots: { index: false, follow: false },
}

export default async function TerminosPage() {
  return <LegalPage title="Términos y Condiciones" content={await getLegalContent('terminos')} />
}

import { Metadata } from 'next'
import LegalPage from '@/components/Legal/LegalPage'
import { getLegalContent } from '@/lib/legal'

export const revalidate = 300

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://hccomercial.com.py'

export const metadata: Metadata = {
  title: 'Política de Privacidad | HC COMERCIAL',
  description: 'Política de privacidad y tratamiento de datos personales de HC COMERCIAL S.R.L.',
  alternates: { canonical: `${SITE_URL}/privacidad` },
  robots: { index: false, follow: false },
}

export default async function PrivacidadPage() {
  return <LegalPage title="Política de Privacidad" content={await getLegalContent('privacidad')} />
}

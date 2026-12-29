'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { logoutAction } from '@/app/admin/(protected)/actions'

const links = [
  { href: '/admin/dashboard',     label: 'Dashboard' },
  { href: '/admin/productos',     label: 'Productos' },
  { href: '/admin/categorias',    label: 'Categorías' },
  { href: '/admin/ordenes',       label: 'Órdenes' },
  { href: '/admin/testimonios',   label: 'Testimonios' },
  { href: '/admin/banners',       label: 'Banners' },
  { href: '/admin/sin-stock',     label: 'Sin stock y avisos' },
  { href: '/admin/paginas',       label: 'Política y Términos' },
  { href: '/admin/sincronizar',   label: 'Sincronizar' },
  { href: '/admin/configuracion', label: 'Configuración' },
]

export default function AdminSidebar({ userEmail }: { userEmail: string }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // En celular el menú es un panel deslizable: se cierra al cambiar de página
  useEffect(() => { setOpen(false) }, [pathname])

  return (
    <>
    {/* Barra superior (solo celular / tablet) */}
    <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-gray-8 text-white px-4 py-3">
      <Image src="/hc-comercial-logo.png" alt="HC Comercial" width={90} height={38} className="object-contain" />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menú"
        className="p-2 -mr-2 rounded-lg hover:bg-white/10"
      >
        <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    </div>

    {open && (
      <div className="lg:hidden fixed inset-0 z-40 bg-dark/50" onClick={() => setOpen(false)} aria-hidden="true" />
    )}

    <aside
      className={`fixed inset-y-0 left-0 z-50 w-64 lg:w-60 bg-gray-8 text-white flex flex-col min-h-screen shrink-0 overflow-y-auto
        transform transition-transform duration-200 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
    >
      <div className="p-5 border-b border-white/10 flex items-start justify-between">
        <div className="flex flex-col items-start">
        <Image
          src="/hc-comercial-logo.png"
          alt="HC Comercial"
          width={120}
          height={50}
          className="object-contain"
        />
        <p className="text-xs text-white/40 mt-1.5 font-medium tracking-wide uppercase">Admin Panel</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
          className="lg:hidden p-1.5 -mr-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
        >
          ✕
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {links.map(({ href, label }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue text-dark'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <p className="text-xs text-white/40 mb-3 truncate">{userEmail}</p>
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full text-sm text-white/60 hover:text-white py-2 text-left transition-colors"
          >
            Cerrar sesión →
          </button>
        </form>
      </div>
    </aside>
    </>
  )
}

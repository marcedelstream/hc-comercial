"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/utils/formatePrice";

interface SearchProduct {
  id: string
  title: string
  slug: string
  categorySlug?: string
  price: number
  category: string
  sku: string
}

interface SearchCategory {
  id: number | string
  title: string
  slug: string
}

type Results = { query: string; products: SearchProduct[]; categories: SearchCategory[] }

// Foto de fondo del buscador (fachada del local)
const BACKGROUND_IMAGE = "/images/local-hc-comercial.jpg";

const SearchIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 25 25" fill="currentColor" className="shrink-0" aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M11.834 4.92566C15.6448 4.92584 18.7334 8.0146 18.7334 11.8241C18.7333 15.6335 15.6447 18.7223 11.834 18.7225C8.0231 18.7225 4.93371 15.6336 4.93359 11.8241C4.93359 8.01448 8.02302 4.92566 11.834 4.92566ZM18.2788 17.21C19.4989 15.752 20.2333 13.8738 20.2334 11.8241C20.2334 7.18583 16.4729 3.42584 11.834 3.42566C7.19493 3.42566 3.43359 7.18572 3.43359 11.8241C3.43371 16.4624 7.19501 20.2225 11.834 20.2225C13.8827 20.2225 15.7601 19.489 17.218 18.2704L20.3018 21.3551L20.3594 21.4068C20.654 21.6468 21.0888 21.6296 21.3633 21.3551C21.6378 21.0804 21.6545 20.6457 21.4141 20.3512L21.3633 20.2945L18.2788 17.21Z" />
  </svg>
);

const SearchDialog = ({ onClose }: { onClose: () => void }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        const data = await res.json();
        setResults({ query: term, products: data.products ?? [], categories: data.categories ?? [] });
      } catch {
        // búsqueda cancelada o sin conexión: queda el resultado anterior
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !dialogRef.current) return;
      // El foco no sale de la ventana mientras está abierta
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>("a[href], button, input");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      previousFocus?.focus();
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term) return;
    router.push(`/shop?search=${encodeURIComponent(term)}`);
    onClose();
  };

  const shown = term.length >= 2 ? results : null;
  const isEmpty = shown && shown.products.length === 0 && shown.categories.length === 0;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Buscar productos"
      className="fixed inset-0 z-9999 bg-dark bg-cover bg-center"
      style={{ backgroundImage: `linear-gradient(rgba(0,0,0,.72), rgba(0,0,0,.72)), url(${BACKGROUND_IMAGE})` }}
    >
      <div
        className="flex flex-col items-center h-full px-4 pt-20 pb-6 sm:pt-28"
        onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar buscador"
          className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 flex items-center justify-center rounded-full text-white hover:bg-white/15 ease-out duration-200"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <h2 className="mb-6 text-xl font-semibold text-center text-white sm:text-heading-4">¿Qué estás buscando?</h2>

        <form onSubmit={handleSubmit} className="flex items-center w-full max-w-2xl gap-2 p-2 pl-5 bg-white rounded-2xl">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar por nombre, SKU o categoría"
            placeholder="Nombre, SKU o categoría"
            className="flex-1 min-w-0 p-0 text-base bg-transparent border-0 text-dark placeholder-gray-6 focus:ring-0"
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="flex items-center justify-center w-12 h-12 rounded-xl shrink-0 bg-blue text-dark hover:bg-blue-dark ease-out duration-200"
          >
            <SearchIcon size={24} />
          </button>
        </form>

        {shown && (
          <div className="w-full max-w-2xl min-h-0 mt-3 overflow-y-auto bg-white rounded-2xl" aria-live="polite">
            {isEmpty && (
              <p className="px-5 py-5 text-sm text-center text-dark-3">
                Sin resultados para <strong>&ldquo;{shown.query}&rdquo;</strong>
              </p>
            )}
            {shown.categories.length > 0 && (
              <div className="px-3 pt-4 pb-2">
                <p className="px-2 mb-1 text-sm font-semibold text-dark">Categorías</p>
                {shown.categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/shop?category=${cat.slug}`}
                    onClick={onClose}
                    className="block px-2 py-2.5 rounded-lg text-sm text-dark hover:bg-gray-2"
                  >
                    {cat.title}
                  </Link>
                ))}
              </div>
            )}
            {shown.products.length > 0 && (
              <div className="px-3 pt-4 pb-3">
                <p className="px-2 mb-1 text-sm font-semibold text-dark">Productos</p>
                {shown.products.map((product) => (
                  <Link
                    key={product.id}
                    href={product.categorySlug ? `/${product.categorySlug}/${product.slug}` : `/products/${product.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 px-2 py-2.5 rounded-lg hover:bg-gray-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-dark line-clamp-1">{product.title}</span>
                      <span className="block text-xs text-gray-6">
                        {product.category}{product.sku ? ` · SKU: ${product.sku}` : ""}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-dark shrink-0">{formatPrice(product.price)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const SearchModal = () => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="p-1.5 text-gray-700 transition hover:text-blue"
        aria-label="Buscar"
        aria-haspopup="dialog"
      >
        <SearchIcon size={26} />
      </button>
      {open && createPortal(<SearchDialog onClose={close} />, document.body)}
    </>
  );
};

export default SearchModal;

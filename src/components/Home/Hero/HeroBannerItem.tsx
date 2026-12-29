import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/utils/formatePrice";
import type { StaticHeroBanner } from "@/data/staticData";

export default function HeroBannerItem({ bannerItem }: { bannerItem: StaticHeroBanner }) {
  const { product } = bannerItem;
  const href = product.slug.startsWith("/") ? product.slug : `/products/${product.slug}`;
  const price = product.discountedPrice || product.price;

  return (
    <Link href={href} className="flex flex-col h-full p-5 bg-white border group rounded-2xl border-gray-2">
      <div className="relative flex items-center justify-center w-full h-[180px] mb-4">
        {bannerItem.bannerImage ? (
          <Image
            src={bannerItem.bannerImage}
            alt={bannerItem.bannerName}
            fill
            className="object-contain"
            unoptimized
          />
        ) : (
          <span className="flex items-center justify-center w-full h-full text-sm font-medium rounded-xl bg-gray-2 text-gray-6">
            Sin imagen
          </span>
        )}
      </div>

      <h2 className="text-base font-semibold leading-6 text-dark line-clamp-3 group-hover:underline">
        {bannerItem.bannerName}
      </h2>
      {bannerItem.subtitle && <p className="mt-1 text-sm text-dark-3">{bannerItem.subtitle}</p>}

      {price ? (
        <div className="pt-4 mt-auto">
          <p className="mb-1 text-xs font-medium text-gray-6">
            {bannerItem.isOffer === false ? "Precio" : "Oferta especial"}
          </p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-lg font-bold text-dark">{formatPrice(price)}</span>
            {product.discountedPrice ? (
              <span className="text-sm line-through text-gray-6">{formatPrice(product.price)}</span>
            ) : null}
          </p>
        </div>
      ) : null}
    </Link>
  );
}

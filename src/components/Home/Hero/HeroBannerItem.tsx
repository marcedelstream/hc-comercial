import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/utils/formatePrice";

export default function HeroBannerItem({ bannerItem }: { bannerItem: any }) {
  return (
    <div className="relative w-full px-5 lg:px-4 xl:px-5 bg-white border rounded-2xl border-gray-2">
      <div className="flex items-center justify-between h-full gap-5 lg:gap-3 xl:gap-5">
        <div className="flex flex-col justify-between self-stretch w-1/2">
          <div className="pt-5 mb-10">
            <h2 className="font-semibold text-dark text-lg leading-6 line-clamp-4 break-words hover:text-blue">
              <Link href={bannerItem?.product?.slug?.startsWith('/') ? bannerItem.product.slug : `/products/${bannerItem?.product?.slug}`}>
                {bannerItem.bannerName}
              </Link>
            </h2>
            <p className="text-sm text-dark-3">{bannerItem?.subtitle}</p>
          </div>
          {(bannerItem?.product?.discountedPrice || bannerItem?.product?.price) ? (
            <div className="pb-6">
              <p className="font-medium text-dark-4 text-xs mb-1.5 uppercase">
                {bannerItem.isOffer === false ? "Precio" : "Oferta especial"}
              </p>
              <span className="flex flex-col gap-1">
                <span className="font-bold text-base text-dark">
                  {formatPrice(
                    bannerItem?.product?.discountedPrice
                      ? bannerItem?.product?.discountedPrice
                      : bannerItem?.product?.price
                  )}
                </span>
                {bannerItem?.product?.discountedPrice ? (
                  <span className="text-xs font-medium line-through text-dark-4">
                    {formatPrice(bannerItem?.product?.price)}
                  </span>
                ) : null}
              </span>
            </div>
          ) : (
            <div className="pb-6" />
          )}
        </div>
        <div className="w-1/2 flex items-center justify-center py-4">
          {bannerItem?.bannerImage ? (
            <div className="relative w-[120px] lg:w-[90px] xl:w-[120px] h-[140px]">
              <Image
                src={bannerItem.bannerImage}
                alt={bannerItem?.bannerName ?? "Banner"}
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          ) : (
            <div className="bg-gray-2 rounded-xl flex flex-col items-center justify-center w-[120px] lg:w-[90px] xl:w-[120px] h-[140px]">
              <svg className="text-gray-4 mb-2" width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-gray-5 text-xs font-medium">Sin imagen</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

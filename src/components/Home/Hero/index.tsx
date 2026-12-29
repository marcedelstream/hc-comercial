import { getHeroBanners, getHeroSliders } from "@/get-api-data/hero";
import { getBestSellingProducts, getNewArrivalsProduct } from "@/get-api-data/product";
import { productUrl } from "@/utils/productUrl";
import type { StaticHeroBanner, StaticProduct } from "@/data/staticData";
import HeroBannerItem from "./HeroBannerItem";
import HeroCarousel from "./HeroCarousel";

const PRODUCTS_BELOW_BANNER = 4;

const toBannerItem = (p: StaticProduct): StaticHeroBanner => ({
  id: Number(p.id),
  bannerName: p.title,
  subtitle: "",
  bannerImage: p.productVariants?.[0]?.image ?? "",
  updatedAt: p.updatedAt,
  isOffer: !!p.discountedPrice,
  product: {
    price: p.price,
    discountedPrice: p.discountedPrice,
    title: p.title,
    slug: productUrl(p.category.slug, p.slug),
  },
});

// Los elegidos en el panel van primero; si son menos de 4 se completa la fila
// con productos destacados y después con los nuevos.
async function getProductRow(): Promise<StaticHeroBanner[]> {
  const chosen = (await getHeroBanners()).slice(0, PRODUCTS_BELOW_BANNER);
  if (chosen.length === PRODUCTS_BELOW_BANNER) return chosen;

  const used = new Set(chosen.map((b) => b.product.slug.split("/").pop()));
  const candidates = [...(await getBestSellingProducts()), ...(await getNewArrivalsProduct())];
  const row = [...chosen];
  for (const p of candidates) {
    if (row.length === PRODUCTS_BELOW_BANNER) break;
    if (used.has(p.slug)) continue;
    used.add(p.slug);
    row.push(toBannerItem(p));
  }
  return row;
}

const Hero = async () => {
  const [products, sliders] = await Promise.all([getProductRow(), getHeroSliders()]);

  return (
    <section className="overflow-hidden py-12 bg-[#F7F7F7]">
      <div className="w-full px-4 mx-auto max-w-7xl sm:px-8 xl:px-0">
        <div className="relative overflow-hidden bg-white border z-1 border-gray-2 rounded-2xl">
          <HeroCarousel sliders={sliders} />
        </div>

        <div className="grid grid-cols-1 gap-5 mt-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((item) => (
            <HeroBannerItem key={item.product.slug} bannerItem={item} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;

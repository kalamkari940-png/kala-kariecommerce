import { Link } from "@tanstack/react-router";
import { ArrowRight, Truck, ShieldCheck, Scissors, Sparkles } from "lucide-react";
import customEditImg from "@/assets/custom-edit-recreation.jpg";
import festiveEditImg from "@/assets/festive-edit.jpg";
import { seedOccasions } from "@/constants/seedCatalog";
import { ProductCard } from "@/components/ecommerce/ProductCard";
import { Reveal } from "@/components/common/Reveal";
import { Product3DCarousel } from "@/components/home/Product3DCarousel";
import { BestSellersCarousel } from "@/components/home/BestSellersCarousel";
import { HeroSlider } from "@/components/home/HeroSlider";
import { useStore } from "@/hooks/useStore";

export function HomePage() {
  const { products, loading, settings } = useStore();
  const bestSellers = products.filter((p) => p.bestSeller || p.featured || p.on_sale);
  const newArrivals = products.filter((p) => p.newArrival || !p.bestSeller);

  return (
    <div>
      {/* Interactive Hero Slider (Wardrobe Edit & Founder Story Swipe) */}
      <HeroSlider />

      {/* Category Strip */}
      <Reveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold">Shop by category</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-serif">The atelier</h2>
          </div>
          <Link to="/shop" className="hidden md:inline text-xs uppercase tracking-widest hover:text-amber-800 dark:hover:text-amber-400 transition font-medium">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-4 sm:gap-6 md:grid-cols-6">
          {seedOccasions.map((o, i) => (
            <Reveal key={o.name} delay={i * 60}>
              <Link to="/shop" search={{ category: o.name }} className="group text-center block">
                <div className="mx-auto aspect-square w-full overflow-hidden rounded-full border border-neutral-200 dark:border-neutral-800 group-hover:border-amber-800 transition shadow-sm">
                  <img src={o.image} alt={o.name} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-110" />
                </div>
                <p className="mt-3 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] text-neutral-700 dark:text-neutral-300 font-semibold group-hover:text-amber-800 dark:group-hover:text-amber-400 transition">{o.name}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Reveal>

      {/* Customer Favourites / Best Sellers Image-Only Slider */}
      <Reveal>
        <BestSellersCarousel />
      </Reveal>



      {/* 3D Product Carousel */}
      <Product3DCarousel products={products} />

      {/* Editorial Split — Custom Edit & Festive Edit */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-6 py-16 md:grid-cols-2">
        <Reveal>
          <EditorialCard
            image={customEditImg}
            eyebrow="Bespoke Craftsmanship"
            title="THE CUSTOM EDIT"
            description="Your dream outfit, recreated for you."
            cta="START CUSTOMISING"
            to="/shop"
            search={{ category: "Cinema Recreations" }}
          />
        </Reveal>
        <Reveal delay={120}>
          <EditorialCard
            image={festiveEditImg}
            eyebrow="Festive Collection"
            title="THE FESTIVE EDIT"
            description="Colours that celebrate you."
            cta="SHOP FESTIVE"
            to="/shop"
            search={{ category: "Ethnic Wear" }}
          />
        </Reveal>
      </section>

      {/* All Products Collection (Live WooCommerce Catalog) */}
      {products.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Reveal>
            <div className="mb-10 flex items-end justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold">Fresh off the loom</p>
                <h2 className="mt-2 text-3xl md:text-5xl font-serif">Our Collection</h2>
              </div>
              <Link to="/shop" className="hidden md:inline text-xs uppercase tracking-widest hover:text-amber-800 dark:hover:text-amber-400 transition font-medium">Explore all →</Link>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <Reveal key={(p.slug || p.id) + "-home"} delay={i * 60}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Value Propositions */}
      <Reveal className="border-y border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-8 py-16 sm:grid-cols-2 md:grid-cols-4">
          <ValueProp icon={<Scissors className="h-5 w-5" />} title="Made to order" text="Each piece tailored to your measurements by our karigars." />
          <ValueProp icon={<Truck className="h-5 w-5" />} title="Worldwide shipping" text="Complimentary within India above ₹4,999." />
          <ValueProp icon={<ShieldCheck className="h-5 w-5" />} title="7 day returns" text="On unstitched pieces. Full refund, no questions." />
          <ValueProp icon={<Sparkles className="h-5 w-5" />} title="Atelier care" text="Personal stylists on call, 7 days a week." />
        </div>
      </Reveal>

      {/* Testimonial */}
      <Reveal className="max-w-4xl mx-auto px-4 py-24 text-center">
        <p className="text-xs uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold">From our clients</p>
        <blockquote className="mt-6 font-serif text-2xl leading-relaxed md:text-4xl italic text-foreground">
          "Every time I’ve ordered from {settings.brandName || "Kalamkari"}, the outfit has felt even better than I imagined. The quality, the fit and the attention to detail make me keep coming back."
        </blockquote>
        <p className="mt-8 text-xs uppercase tracking-[0.3em] text-amber-800 dark:text-amber-400 font-semibold">— Ananya R. · Bengaluru</p>
      </Reveal>
    </div>
  );
}



function EditorialCard({ image, eyebrow, title, description, cta, to, search }) {
  return (
    <Link to={to} search={search} className="group relative block aspect-[4/5] overflow-hidden rounded-sm md:aspect-[5/6] shadow-xl border border-white/20 dark:border-white/10">
      <img src={image} alt={title} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-[1200ms] group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 p-6 sm:p-8 text-white rounded-sm bg-black/30 backdrop-blur-md border border-white/20 shadow-lg transition-colors duration-300 group-hover:bg-black/40">
        <p className="text-[10px] uppercase tracking-[0.3em] text-amber-300 font-semibold">{eyebrow}</p>
        <h3 className="mt-2 font-serif text-2xl sm:text-3xl md:text-4xl tracking-wide">{title}</h3>
        <p className="mt-2 text-sm text-white/90 font-light">{description}</p>
        <span className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] font-semibold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 rounded-xs transition-all group-hover:translate-x-0.5">
          {cta} <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}

function ValueProp({ icon, title, text }) {
  return (
    <div>
      <div className="grid h-10 w-10 place-items-center rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white">
        {icon}
      </div>
      <p className="mt-4 font-serif text-lg">{title}</p>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed font-light">{text}</p>
    </div>
  );
}

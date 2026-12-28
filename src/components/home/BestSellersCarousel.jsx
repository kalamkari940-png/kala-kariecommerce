import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { bestSellerShowcaseImages } from "@/constants/seedCatalog";

/**
 * Image-only Best Sellers / Customer Favourites horizontal carousel.
 * Displays only curated client photography (no prices or product text).
 * @param {{ images?: Array<{ src: string, alt: string }> }} props
 */
export function BestSellersCarousel({ images = bestSellerShowcaseImages }) {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const items = images;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const scrollToSlide = useCallback(
    (index) => {
      const el = trackRef.current;
      if (!el || !items.length) return;
      const safeIndex = ((index % items.length) + items.length) % items.length;
      const target = el.children[safeIndex];
      if (target) {
        el.scrollTo({
          left: target.offsetLeft - el.offsetLeft,
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      }
      setActiveIndex(safeIndex);
    },
    [items.length, prefersReducedMotion]
  );

  // Comfortable auto-slide (pauses on hover, touch, or reduced-motion)
  useEffect(() => {
    if (isPaused || prefersReducedMotion || items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % items.length;
        const el = trackRef.current;
        const target = el?.children[next];
        if (el && target) {
          el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior: "smooth" });
        }
        return next;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, [isPaused, prefersReducedMotion, items.length]);

  const handleScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || !el.children.length) return;
    const scrollLeft = el.scrollLeft;
    let closestIdx = 0;
    let minDiff = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const diff = Math.abs(child.offsetLeft - el.offsetLeft - scrollLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    setActiveIndex(closestIdx);
  }, []);

  if (!items.length) return null;

  return (
    <section
      aria-label="Customer Favourites"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* Header Row */}
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.28em] text-amber-800 dark:text-amber-400 font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Customer Favourites
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl md:text-5xl font-serif text-foreground">
            Best Sellers
          </h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              aria-label="Previous best seller"
              className="h-10 w-10 rounded-full glass-panel grid place-items-center text-foreground hover:bg-[#1c2d27] hover:text-white dark:hover:bg-amber-400 dark:hover:text-black transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              aria-label="Next best seller"
              className="h-10 w-10 rounded-full glass-panel grid place-items-center text-foreground hover:bg-[#1c2d27] hover:text-white dark:hover:bg-amber-400 dark:hover:text-black transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Link
            to="/shop"
            search={{ category: "Customer Favourites" }}
            className="text-xs uppercase tracking-widest hover:text-amber-800 dark:hover:text-amber-400 transition font-semibold whitespace-nowrap py-2"
          >
            View all →
          </Link>
        </div>
      </div>

      {/* Horizontal Image-Only Carousel Track */}
      <div
        ref={trackRef}
        onScroll={handleScroll}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory scrollbar-none scroll-smooth pb-4 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {items.map((item, idx) => (
          <Link
            key={`bs-img-${idx}`}
            to="/shop"
            search={{ category: "Customer Favourites" }}
            className="group basis-[78%] sm:basis-[calc(50%-12px)] md:basis-[calc(33.333%-16px)] lg:basis-[calc(25%-18px)] shrink-0 snap-start block overflow-hidden rounded-sm border border-neutral-200/80 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 shadow-sm hover:shadow-md transition-all duration-300"
          >
            <div className="aspect-[3/4] w-full overflow-hidden">
              <img
                src={item.src}
                alt={item.alt}
                draggable={false}
                loading={idx < 2 ? "eager" : "lazy"}
                className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105 select-none"
              />
            </div>
          </Link>
        ))}
      </div>

      {/* Pagination Dots */}
      <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Best sellers slides">
        {items.map((item, idx) => (
          <button
            key={`bs-dot-${idx}`}
            type="button"
            onClick={() => scrollToSlide(idx)}
            aria-label={`Go to ${item.alt || `slide ${idx + 1}`}`}
            aria-selected={idx === activeIndex}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              idx === activeIndex
                ? "w-7 bg-[#1c2d27] dark:bg-amber-400"
                : "w-1.5 bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

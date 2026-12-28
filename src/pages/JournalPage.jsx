import { useState } from "react";
import { Reveal } from "@/components/common/Reveal";
import ethnicMaroon from "@/assets/ethnic-maroon.jpg";
import festive from "@/assets/festive-edit.jpg";
import { Sparkles, ArrowRight, X } from "lucide-react";

export function JournalPage() {
  const [activePost, setActivePost] = useState(null);

  const posts = [
    {
      title: "The Anatomy of a Zardozi Silk Anarkali",
      date: "July 12, 2026",
      category: "Artisanal Craft",
      image: ethnicMaroon,
      excerpt: "Behind the 350 hours of hand needlework, micro-sequins, and antique tilla thread embroidery that bring each heirloom velvet & silk creation to life.",
      body: [
        "Every Kalamkari Zardozi Silk Anarkali begins on a hand-drawn wooden frame (adda) in our Chennai atelier, where master karigars trace botanical jaal motifs onto pure raw silk before a single stitch is placed.",
        "Using fine metallic dabka, nakshi, and antique tilla threads, artisans layer micro-sequins along the neckline and kalis over 350 hours of focused handwork, ensuring balanced weight and fluid drape.",
        "Once embroidery is complete, each panel is steam-blocked and finished with breathable mulmul lining and an airy organza dupatta so the garment moves effortlessly from daytime rituals to evening receptions."
      ]
    },
    {
      title: "Choosing Your Sangeeth Palette: Jewel Tones vs Pastels",
      date: "June 28, 2026",
      category: "Styling Guide",
      image: festive,
      excerpt: "Why jewel tone emerald greens, ruby crimson, and deep sapphire velvets are ruling evening festivities and modern cocktail celebrations.",
      body: [
        "When selecting your Sangeeth or reception ensemble, venue lighting plays a decisive role. Outdoor sunlit mandaps bring out the softness of ivory, rosewater pink, and champagne tissue.",
        "For evening celebrations under warm chandeliers, saturated jewel tones—emerald green, ruby crimson, and midnight velvet—reflect antique gold zari with unmistakable depth and drama.",
        "Our stylists recommend pairing deep jewel-toned lehengas with sheer organza dupattas and minimal polki accents so the hand embroidery remains the focal point."
      ]
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <Reveal className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-800/10 dark:bg-amber-400/10 border border-amber-800/20 text-[#b4833e] dark:text-amber-300 text-[10px] uppercase tracking-[0.25em] font-semibold mb-3">
          <Sparkles className="w-3 h-3" />
          <span>The Atelier Journal</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-serif text-foreground">Craft & Couture Chronicles</h1>
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400 font-light leading-relaxed">
          Stories of heritage weaves, master karigars, and modern South Indian styling guides.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {posts.map((post, idx) => (
          <Reveal key={idx} delay={idx * 100}>
            <button
              type="button"
              onClick={() => setActivePost(post)}
              className="group glass-card p-4 sm:p-5 rounded-sm space-y-4 cursor-pointer text-left w-full"
            >
              <div className="aspect-[16/10] overflow-hidden rounded-xs bg-neutral-100 dark:bg-neutral-800">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold">{post.category} · {post.date}</p>
                <h2 className="text-2xl font-serif text-foreground group-hover:text-amber-800 dark:group-hover:text-amber-400 transition font-medium">{post.title}</h2>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-light">{post.excerpt}</p>
              </div>
              <div className="pt-2 flex items-center gap-1 text-[11px] uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold group-hover:translate-x-1 transition-transform">
                <span>Read Story</span> <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      {activePost && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setActivePost(null)}>
          <div
            className="bg-[#F7F3EC] dark:bg-[#102B24] text-foreground max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-sm p-6 sm:p-8 shadow-2xl border border-neutral-200 dark:border-neutral-800 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold">
                  {activePost.category} · {activePost.date}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif mt-1">{activePost.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close story"
                className="p-2 rounded-full hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[16/9] overflow-hidden rounded-xs">
              <img src={activePost.image} alt={activePost.title} className="w-full h-full object-cover" />
            </div>
            <div className="space-y-4 text-sm text-neutral-700 dark:text-neutral-300 font-light leading-relaxed">
              {activePost.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

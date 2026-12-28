import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, Menu, Search, ShoppingBag, User, X, Sparkles, ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useStore } from "@/hooks/useStore";
import { CartDrawer } from "@/components/ecommerce/CartDrawer";

const leftNavLinks = [
  { label: "Customer Favourites", to: "/shop", search: { category: "Customer Favourites" } },
  { label: "Everyday Elegance", to: "/shop", search: { category: "Everyday Elegance" } }
];

const rightNavLinks = [
  { label: "Cinema Recreations", to: "/shop", search: { category: "Cinema Recreations" } },
  { label: "Under ₹990", to: "/shop", search: { category: "Under 990" } }
];

const allCategories = [
  { label: "All Collections", to: "/shop" },
  { label: "Customer Favourites", to: "/shop", search: { category: "Customer Favourites" } },
  { label: "Everyday Elegance", to: "/shop", search: { category: "Everyday Elegance" } },
  { label: "Cinema Recreations", to: "/shop", search: { category: "Cinema Recreations" } },
  { label: "Dailywear", to: "/shop", search: { category: "Dailywear" } },
  { label: "Ethnic Wear", to: "/shop", search: { category: "Ethnic Wear" } },
  { label: "One Piece Outfits", to: "/shop", search: { category: "One Piece Outfits" } },
  { label: "Sarees", to: "/shop", search: { category: "Sarees" } },
  { label: "Recreations", to: "/shop", search: { category: "Recreations" } },
  { label: "Customised Kurtis", to: "/shop", search: { category: "Customised Kurtis" } },
  { label: "Under ₹990", to: "/shop", search: { category: "Under 990" } },
  { label: "Atelier Story", to: "/about" },
  { label: "Craft Journal", to: "/journal" },
  { label: "Contact Atelier", to: "/contact" }
];

export function SiteHeader() {
  const { cartCount, wishlistCount, settings, products, isCartDrawerOpen, openCartDrawer, closeCartDrawer } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll only when full-height mobile menu is open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    if (searchOpen || mobileMenuOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen, mobileMenuOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchOpen(false);
      navigate({ to: "/shop", search: { search: searchQuery } });
    }
  };

  const matchingProducts = searchQuery.trim()
    ? (products || []).filter((p) =>
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 4)
    : [];

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b border-white/30 dark:border-white/10 bg-[#F7F3EC]/80 dark:bg-[#102B24]/80 backdrop-blur-xl transition-all duration-300 ${
          scrolled ? "shadow-md py-2.5" : "py-3 sm:py-4"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-6">
          
          {/* Left Column: Mobile Hamburger Button & Desktop Navigation */}
          <div className="flex items-center gap-4 shrink-0 lg:flex-1 justify-start">
            <button
              type="button"
              aria-label="Open Mobile Menu"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 lg:hidden text-foreground hover:text-amber-800 dark:hover:text-amber-400 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              <Menu className="h-6 w-6" />
            </button>

            <nav className="hidden lg:flex items-center gap-8 text-[11px] uppercase tracking-[0.24em] font-semibold text-foreground/90 whitespace-nowrap">
              {leftNavLinks.map((n) => (
                <Link
                  key={n.label}
                  to={n.to}
                  search={n.search}
                  className="hover:text-amber-800 dark:hover:text-amber-400 transition-colors py-1 relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-amber-800 dark:after:bg-amber-400 hover:after:w-full after:transition-all"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center Column: Brand Logo & Tagline */}
          <Link to="/" className="flex-1 lg:flex-none flex flex-col items-center justify-center text-center min-w-0 px-1 group">
            <span
              className={`font-serif italic tracking-tight transition-all duration-300 text-foreground font-semibold group-hover:text-amber-800 dark:group-hover:text-amber-400 ${
                scrolled ? "text-xl sm:text-3xl" : "text-xl sm:text-4xl"
              }`}
            >
              {settings.brandName || "Kalamkari"}
            </span>
            <span className="text-[7px] sm:text-[9.5px] tracking-[0.24em] sm:tracking-[0.3em] uppercase text-amber-800 dark:text-amber-400 font-semibold whitespace-nowrap">
              Wear Your Pride
            </span>
          </Link>

          {/* Right Column: Desktop Right Navigation & Action Icons */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0 lg:flex-1 justify-end">
            <nav className="hidden lg:flex items-center gap-8 text-[11px] uppercase tracking-[0.24em] font-semibold text-foreground/90 whitespace-nowrap">
              {rightNavLinks.map((n) => (
                <Link
                  key={n.label}
                  to={n.to}
                  search={n.search}
                  className="hover:text-amber-800 dark:hover:text-amber-400 transition-colors py-1 relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-amber-800 dark:after:bg-amber-400 hover:after:w-full after:transition-all"
                >
                  {n.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-0 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-expanded={searchOpen}
                className="p-1.5 sm:p-2 text-foreground/85 hover:text-amber-800 dark:hover:text-amber-400 hover:scale-110 transition-all cursor-pointer min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center"
                aria-label="Search Collection"
              >
                <Search className="h-4 w-4" />
              </button>

              <Link
                to="/account"
                className="p-1.5 sm:p-2 text-foreground/85 hover:text-amber-800 dark:hover:text-amber-400 hover:scale-110 transition-all min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center"
                aria-label="Account Portal"
              >
                <User className="h-4 w-4" />
              </Link>

              <Link
                to="/wishlist"
                className="relative p-1.5 sm:p-2 text-foreground/85 hover:text-amber-800 dark:hover:text-amber-400 hover:scale-110 transition-all group min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center"
                aria-label="Saved Wishlist"
              >
                <Heart className="h-4 w-4 transition-transform group-hover:scale-110" />
                {wishlistCount > 0 && <Badge>{wishlistCount}</Badge>}
              </Link>

              <button
                type="button"
                onClick={openCartDrawer}
                className="relative p-1.5 sm:p-2 text-foreground/85 hover:text-amber-800 dark:hover:text-amber-400 hover:scale-110 transition-all cursor-pointer group min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center"
                aria-label="Open Shopping Bag Drawer"
              >
                <ShoppingBag className="h-4 w-4 transition-transform group-hover:-rotate-6" />
                {cartCount > 0 && <Badge className="animate-badge-bounce">{cartCount}</Badge>}
              </button>
            </div>
          </div>
        </div>

        {/* Inline Same-Page Search Bar & Live Results Dropdown */}
        {searchOpen && (
          <div className="border-t border-neutral-200/70 dark:border-neutral-800/70 bg-[#F7F3EC]/95 dark:bg-[#102B24]/95 backdrop-blur-xl shadow-xl">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-[#1c2d27]/40 dark:border-amber-400/50 pb-2.5">
                <Search className="h-5 w-5 text-amber-800 dark:text-amber-400 shrink-0" />
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search collections, sarees, kurtis, silk..."
                  className="flex-1 bg-transparent text-base sm:text-lg font-serif outline-none placeholder:text-neutral-400 text-foreground"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear Query"
                    className="p-1.5 text-neutral-400 hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#1c2d27] text-[#f7f4ee] dark:bg-amber-400 dark:text-black px-4 py-1.5 text-[10px] uppercase tracking-widest font-semibold rounded-xs hover:opacity-90 transition cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close Search"
                  className="p-1.5 text-neutral-500 hover:text-foreground cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              {!searchQuery.trim() ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-semibold mr-1">
                    Popular:
                  </span>
                  {["Customer Favourites", "Everyday Elegance", "Cinema Recreations", "Sarees", "Customised Kurtis", "Under 990"].map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setSearchQuery(term);
                        setSearchOpen(false);
                        navigate({ to: "/shop", search: { category: term } });
                      }}
                      className="rounded-full border border-neutral-300/80 dark:border-neutral-700 bg-white/70 dark:bg-neutral-800/60 px-3 py-1 text-[11px] uppercase tracking-wider text-foreground hover:bg-[#1c2d27] hover:text-[#f7f4ee] dark:hover:border-amber-400 dark:hover:text-amber-400 transition cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[11px] uppercase tracking-widest text-neutral-500 font-semibold">
                      Matching Products ({matchingProducts.length})
                    </p>
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="text-[11px] uppercase tracking-widest text-amber-800 dark:text-amber-400 hover:underline font-semibold cursor-pointer"
                    >
                      View all results →
                    </button>
                  </div>
                  {matchingProducts.length === 0 ? (
                    <p className="text-xs text-neutral-500 font-serif italic py-2">
                      No products found for "{searchQuery}".
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[55vh] overflow-y-auto">
                      {matchingProducts.map((p) => (
                        <Link
                          key={p.slug || p.id}
                          to="/product/$slug"
                          params={{ slug: p.slug }}
                          onClick={() => setSearchOpen(false)}
                          className="group flex sm:block items-center gap-2.5 bg-white/90 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xs overflow-hidden p-2 transition hover:shadow-md"
                        >
                          <div className="w-12 h-14 sm:w-full sm:h-auto sm:aspect-[3/4] shrink-0 overflow-hidden bg-neutral-200 rounded-xs">
                            <img
                              src={p.image || p.images?.[0]?.src || "/placeholder.jpg"}
                              alt={p.name}
                              draggable={false}
                              className="h-full w-full object-cover object-top group-hover:scale-105 transition duration-500"
                            />
                          </div>
                          <div className="sm:mt-2 space-y-0.5 min-w-0">
                            <p className="text-[9px] uppercase tracking-widest text-amber-800 dark:text-amber-400 font-semibold truncate">
                              {p.category}
                            </p>
                            <p className="text-xs font-serif line-clamp-1 font-medium text-foreground">
                              {p.name}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Standalone Full-Height Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[9999] lg:hidden">
          {/* Dimmed backdrop */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 left-0 max-w-full flex w-full sm:w-80 z-10">
            <div className="w-full bg-[#F7F3EC] dark:bg-[#102B24] text-neutral-900 dark:text-[#F7F3EC] shadow-2xl flex flex-col justify-between h-full h-[100dvh] animate-in slide-in-from-left duration-300">
              
              {/* Drawer Header */}
              <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-[#F7F3EC] dark:bg-[#102B24]">
                <div className="flex flex-col">
                  <span className="text-2xl font-serif italic text-foreground font-semibold">{settings.brandName || "Kalamkari"}</span>
                  <span className="text-[8px] uppercase tracking-[0.3em] text-amber-800 dark:text-amber-400 font-semibold">Wear Your Pride</span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close Menu"
                  className="p-2.5 rounded-full hover:bg-neutral-200/80 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="flex-1 overflow-y-auto p-5 space-y-1 divide-y divide-neutral-200/60 dark:divide-neutral-800/60">
                <div className="pb-3 space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-amber-800 dark:text-amber-400 font-bold mb-2">
                    Couture Collections
                  </p>
                  {allCategories.map((n) => (
                    <Link
                      key={n.label}
                      to={n.to}
                      search={n.search}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3 px-2 text-base font-serif text-foreground hover:text-amber-800 dark:hover:text-amber-400 transition-colors flex items-center justify-between rounded-xs hover:bg-neutral-200/40 dark:hover:bg-neutral-800/40 min-h-[44px]"
                    >
                      <span>{n.label}</span>
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    </Link>
                  ))}
                </div>

                <div className="pt-4 space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-amber-800 dark:text-amber-400 font-bold mb-2">
                    Customer Account
                  </p>
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-2 text-sm font-medium text-foreground hover:text-amber-800 dark:hover:text-amber-400 flex items-center justify-between rounded-xs hover:bg-neutral-200/40 min-h-[44px]"
                  >
                    <span className="flex items-center gap-2.5">
                      <User className="w-4 h-4 text-amber-800 dark:text-amber-400" /> My Account & Orders
                    </span>
                    <ChevronRight className="w-4 h-4 text-neutral-400" />
                  </Link>
                  <Link
                    to="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-2 text-sm font-medium text-foreground hover:text-amber-800 dark:hover:text-amber-400 flex items-center justify-between rounded-xs hover:bg-neutral-200/40 min-h-[44px]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="w-4 h-4 text-rose-500" /> Saved Wishlist
                    </span>
                    {wishlistCount > 0 && (
                      <span className="text-xs font-semibold bg-amber-800 text-white px-2 py-0.5 rounded-full">
                        {wishlistCount}
                      </span>
                    )}
                  </Link>
                </div>
              </nav>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-[#EFE9DF] dark:bg-[#0B1713] text-center text-xs text-neutral-500">
                <p className="font-serif italic text-foreground font-medium">Bespoke Ethnic Couture Atelier</p>
                <p className="text-[10px] mt-0.5">Chennai, Tamil Nadu • Express Pan-India Delivery</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Menu Drawer ends */}

      {/* Cart Drawer Component */}
      <CartDrawer isOpen={isCartDrawerOpen} onClose={closeCartDrawer} />
    </>
  );
}

function Badge({ children, className = "" }) {
  return (
    <span className={`absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#B85C2D] dark:bg-amber-400 text-white dark:text-black text-[9px] font-bold px-1 shadow-sm ${className}`}>
      {children}
    </span>
  );
}

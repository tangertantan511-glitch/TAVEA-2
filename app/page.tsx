"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  MessageCircle,
  Sparkles,
  Check,
  X,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Star,
  Gift,
} from "lucide-react";
import {
  supabase,
  WHATSAPP_NUMBER,
  Product,
  Bundle,
  Category,
} from "@/lib/supabase";

const CATEGORY_LABELS: Record<"all" | Category, string> = {
  all: "الكل",
  original: "عطور أصلية",
  inspired: "بدائل فاخرة",
  beauty: "تجميل وعناية",
};

const CATEGORY_BADGES: Record<Category, string> = {
  original: "أصلي",
  inspired: "بديل فاخر",
  beauty: "عناية",
};

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeCategory, setActiveCategory] = useState<"all" | Category>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  // الحجم المختار لكل منتج: { [productId]: variantId }
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  // حالة نافذة عرض 5 عطور
  const [activeBundle, setActiveBundle] = useState<Bundle | null>(null);
  const [bundleSelection, setBundleSelection] = useState<string[]>([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const [{ data: productsData }, { data: bundlesData }] = await Promise.all([
        supabase
          .from("products")
          .select("*, product_variants(*)")
          .order("created_at", { ascending: false }),
        supabase.from("bundles").select("*").eq("active", true).order("created_at", { ascending: false }),
      ]);

      if (productsData) {
        const normalized = (productsData as Product[]).map((p) => ({
          ...p,
          product_variants: [...(p.product_variants || [])].sort(
            (a, b) => a.sort_order - b.sort_order || a.price - b.price
          ),
        }));
        setProducts(normalized);

        const defaults: Record<string, string> = {};
        normalized.forEach((p) => {
          if (p.product_variants && p.product_variants.length > 0) {
            const firstInStock =
              p.product_variants.find((v) => v.in_stock) || p.product_variants[0];
            defaults[p.id] = firstInStock.id;
          }
        });
        setSelectedVariants(defaults);
      }

      if (bundlesData) {
        setBundles(bundlesData as Bundle[]);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCategory = activeCategory === "all" || p.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q));
      return matchCategory && matchSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const inspiredProducts = useMemo(
    () => products.filter((p) => p.category === "inspired" && p.in_stock),
    [products]
  );

  const openWhatsApp = (message: string) => {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleOrderProduct = (product: Product) => {
    const variants = product.product_variants || [];
    const chosenId = selectedVariants[product.id];
    const variant = variants.find((v) => v.id === chosenId) || variants[0];

    const lines = [
      "مرحباً TAVÉA PARFUMS ✨",
      "أرغب في طلب هذا المنتج:",
      `• المنتج: ${product.name}`,
      product.brand ? `• العلامة: ${product.brand}` : "",
      variant ? `• الحجم: ${variant.volume}` : "",
      variant ? `• السعر: ${variant.price} DH` : "",
      "",
      "المدينة: طنجة",
    ].filter(Boolean);

    openWhatsApp(lines.join("\n"));
  };

  const toggleBundleItem = (productId: string) => {
    if (!activeBundle) return;
    setBundleSelection((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= activeBundle.items_count) return prev;
      return [...prev, productId];
    });
  };

  const handleOrderBundle = () => {
    if (!activeBundle) return;
    const chosenNames = bundleSelection
      .map((id) => products.find((p) => p.id === id)?.name)
      .filter(Boolean)
      .map((name, i) => `${i + 1}. ${name}`);

    const message = [
      `مرحباً TAVÉA PARFUMS ✨`,
      `أرغب في طلب: ${activeBundle.title}`,
      `السعر الإجمالي: ${activeBundle.price} DH`,
      "",
      "العطور التي اخترتها:",
      ...chosenNames,
      "",
      "المدينة: طنجة",
    ].join("\n");

    openWhatsApp(message);
  };

  const featuredBundle: Bundle = bundles[0] || {
    id: "default-5-200",
    title: "عرض 5 عطور بـ 200 درهم",
    category: "inspired",
    items_count: 5,
    price: 200,
    description: "اختر 5 عطور من تشكيلة البدائل المتوفرة بسعر موحد 200 DH",
    active: true,
  };

  return (
    <div className="min-h-screen bg-cream text-maroon flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-cream/90 backdrop-blur-md border-b border-maroon/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex flex-col leading-none">
            <span
              className="text-xl sm:text-2xl font-bold tracking-widest text-maroon"
              style={{ fontFamily: "var(--font-cormorant), serif" }}
            >
              TAVÉA PARFUMS
            </span>
            <span className="text-[10px] tracking-[0.28em] text-maroon/65 mt-0.5">
              TANGER
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSearch((s) => !s)}
              aria-label="بحث"
              className="w-10 h-10 rounded-full border border-maroon/15 flex items-center justify-center hover:bg-maroon hover:text-cream transition"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                openWhatsApp("مرحباً TAVÉA PARFUMS ✨ أرغب في الاستفسار عن العطور المتوفرة.")
              }
              className="hidden sm:inline-flex items-center gap-2 px-4 h-10 rounded-full bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition"
            >
              <MessageCircle className="w-4 h-4" />
              تواصل معنا
            </button>
          </div>
        </div>

        {/* Search bar dropdown */}
        {showSearch && (
          <div className="max-w-6xl mx-auto px-4 pb-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-maroon/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن اسم عطر أو علامة تجارية..."
                className="w-full h-11 pr-10 pl-10 rounded-full bg-white border border-maroon/15 text-sm focus:outline-none focus:border-maroon"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-maroon/50"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto w-full px-4 pt-8 pb-6 sm:pt-12 sm:pb-10">
        <div className="relative overflow-hidden rounded-3xl bg-maroon text-cream p-7 sm:p-12 shadow-xl">
          <div
            className="absolute inset-0 pointer-events-none z-[1]"
  style={{
    background:
      "linear-gradient(115deg, transparent 30%, rgba(248, 245, 240, 0.28) 50%, transparent 70%)",
    backgroundSize: "220% 220%",
    animation: "taveaGlow 4s ease-in-out infinite",
  }}
/>
          <div className="absolute -left-16 -top-16 w-64 h-64 rounded-full bg-maroon-light/40 blur-2xl pointer-events-none" />
          <div className="absolute -right-12 -bottom-16 w-56 h-56 rounded-full bg-cream/10 blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cream/15 text-cream text-xs mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>تشكيلة حصرية • طنجة</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold leading-tight mb-4">
              فخامة العطر تبدأ من{" "}
              <span
                className="tracking-wider"
                style={{ fontFamily: "var(--font-cormorant), serif" }}
              >
                TAVÉA
              </span>
            </h1>

            <p className="text-cream/80 text-sm sm:text-base leading-relaxed mb-6">
              عطور أصلية فاخرة، بدائل عالية الثبات بأحجام متنوعة، ومنتجات تجميل وعناية مختارة بعناية. اطلب مباشرة عبر واتساب.
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cream text-maroon text-sm font-semibold hover:bg-white transition"
              >
                <ShoppingBag className="w-4 h-4" />
                تصفح التشكيلة
              </a>
              <button
                onClick={() => {
                  setBundleSelection([]);
                  setActiveBundle(featuredBundle);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-cream/35 text-cream text-sm font-medium hover:bg-cream/10 transition"
              >
                <Gift className="w-4 h-4" />
                {featuredBundle.title}
              </button>
            </div>
          </div>
        </div>

        {/* Trust Bar */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-4">
          {[
            { icon: Truck, text: "توصيل سريع بطنجة" },
            { icon: ShieldCheck, text: "الدفع عند الاستلام" },
            { icon: Star, text: "ثبات وجودة مضمونة" },
          ].map(({ icon: Icon, text }) => (
            <div
              key={text}
              className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 bg-white/70 border border-maroon/10 rounded-2xl py-3 px-2 text-center"
            >
              <Icon className="w-4 h-4 text-maroon shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium text-maroon/85">
                {text}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Bundle Banner */}
      <section className="max-w-6xl mx-auto w-full px-4 mb-8">
        <button
          onClick={() => {
            setBundleSelection([]);
            setActiveBundle(featuredBundle);
          }}
          className="w-full text-right rounded-2xl border border-maroon/20 bg-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-maroon/40 hover:shadow-md transition"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-maroon/10 text-maroon flex items-center justify-center shrink-0">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-maroon/65 mb-0.5">
                باقة التوفير • قسم البدائل الفاخرة
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-maroon">
                {featuredBundle.title}
              </h2>
              <p className="text-xs sm:text-sm text-maroon/70 mt-0.5">
                {featuredBundle.description}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-maroon text-cream text-xs sm:text-sm font-semibold shrink-0">
            اختر عطورك الآن
          </span>
        </button>
      </section>

      {/* Catalog Section */}
      <main id="catalog" className="max-w-6xl mx-auto w-full px-4 pb-24 flex-1">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
          {(["all", "original", "inspired", "beauty"] as const).map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition border ${
                  isActive
                    ? "bg-maroon text-cream border-maroon shadow-sm"
                    : "bg-white text-maroon border-maroon/15 hover:border-maroon/40"
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-maroon/10 p-3 animate-pulse"
              >
                <div className="aspect-[4/5] bg-maroon/5 rounded-xl mb-3" />
                <div className="h-4 bg-maroon/10 rounded w-3/4 mb-2" />
                <div className="h-3 bg-maroon/5 rounded w-1/2 mb-4" />
                <div className="h-9 bg-maroon/10 rounded-full w-full" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white/70 rounded-3xl border border-maroon/10">
            <Sparkles className="w-8 h-8 text-maroon/35 mx-auto mb-3" />
            <h3 className="text-base font-bold text-maroon mb-1">
              لا توجد منتجات في هذا القسم حالياً
            </h3>
            <p className="text-xs sm:text-sm text-maroon/65">
              أضف منتجاتك الأولى من لوحة التحكم <span className="font-mono">/admin</span> أو جرّب البحث بكلمة أخرى.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {filteredProducts.map((product) => {
              const variants = product.product_variants || [];
              const selectedVariant =
                variants.find((v) => v.id === selectedVariants[product.id]) ||
                variants[0];

              return (
                <article
                  key={product.id}
                  className="bg-white rounded-2xl border border-maroon/10 overflow-hidden flex flex-col hover:shadow-md transition"
                >
                  {/* Product Image */}
                  <div className="relative aspect-[4/5] bg-cream/60 overflow-hidden">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-maroon/30">
                        <span
                          className="text-3xl font-bold tracking-widest"
                          style={{ fontFamily: "var(--font-cormorant), serif" }}
                        >
                          TP
                        </span>
                      </div>
                    )}

                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-cream/90 text-maroon text-[10px] font-semibold backdrop-blur-sm">
                      {CATEGORY_BADGES[product.category]}
                    </span>

                    {!product.in_stock && (
                      <div className="absolute inset-0 bg-maroon/45 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-cream text-maroon text-xs font-bold">
                          غير متوفر حالياً
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-3 sm:p-4 flex flex-col flex-1">
                    {product.brand && (
                      <span className="text-[10px] sm:text-xs text-maroon/55 font-medium truncate">
                        {product.brand}
                      </span>
                    )}
                    <h3 className="text-sm sm:text-base font-bold text-maroon leading-snug line-clamp-2 mt-0.5">
                      {product.name}
                    </h3>

                    {/* Variants Selector */}
                    {variants.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {variants.map((variant) => {
                          const isSelected = selectedVariant?.id === variant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              disabled={!variant.in_stock}
                              onClick={() =>
                                setSelectedVariants((prev) => ({
                                  ...prev,
                                  [product.id]: variant.id,
                                }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                                isSelected
                                  ? "bg-maroon text-cream border-maroon"
                                  : "bg-cream/60 text-maroon border-maroon/15 hover:border-maroon/40"
                              } ${!variant.in_stock ? "opacity-40 line-through" : ""}`}
                            >
                              {variant.volume}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Price & Order Button */}
                    <div className="mt-auto pt-3 flex flex-col gap-2">
                      {selectedVariant && (
                        <div className="text-base sm:text-lg font-bold text-maroon">
                          {selectedVariant.price}{" "}
                          <span className="text-xs font-medium text-maroon/70">
                            DH
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!product.in_stock}
                        onClick={() => handleOrderProduct(product)}
                        className="w-full h-10 rounded-full bg-maroon text-cream text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-maroon-dark disabled:opacity-40 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        اطلب عبر واتساب
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Bundle Builder Modal */}
      {activeBundle && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-cream w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-maroon/10 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-maroon">
                  {activeBundle.title}
                </h3>
                <p className="text-xs text-maroon/65 mt-0.5">
                  اختر {activeBundle.items_count} عطور من قائمة البدائل المتوفرة
                </p>
              </div>
              <button
                onClick={() => setActiveBundle(null)}
                className="w-9 h-9 rounded-full border border-maroon/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {inspiredProducts.length === 0 ? (
                <p className="text-center text-sm text-maroon/65 py-10">
                  أضف عطور قسم البدائل من لوحة التحكم لتظهر هنا داخل العرض.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {inspiredProducts.map((p) => {
                    const isPicked = bundleSelection.includes(p.id);
                    const isFull =
                      bundleSelection.length >= activeBundle.items_count && !isPicked;

                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isFull}
                        onClick={() => toggleBundleItem(p.id)}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border text-right transition ${
                          isPicked
                            ? "bg-maroon text-cream border-maroon"
                            : "bg-white text-maroon border-maroon/15"
                        } ${isFull ? "opacity-45" : ""}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                              isPicked
                                ? "bg-cream text-maroon border-cream"
                                : "border-maroon/25"
                            }`}
                          >
                            {isPicked && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">
                              {p.name}
                            </div>
                            {p.brand && (
                              <div
                                className={`text-[11px] truncate ${
                                  isPicked ? "text-cream/75" : "text-maroon/55"
                                }`}
                              >
                                {p.brand}
                              </div>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 bg-white border-t border-maroon/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-maroon/60">المختار</div>
                <div className="text-base font-bold text-maroon">
                  {bundleSelection.length} / {activeBundle.items_count} •{" "}
                  {activeBundle.price} DH
                </div>
              </div>
              <button
                type="button"
                disabled={bundleSelection.length !== activeBundle.items_count}
                onClick={handleOrderBundle}
                className="px-5 h-11 rounded-full bg-maroon text-cream text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40"
              >
                <MessageCircle className="w-4 h-4" />
                اطلب العرض
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating WhatsApp Button */}
      <button
        onClick={() =>
          openWhatsApp("مرحباً TAVÉA PARFUMS ✨ أريد المساعدة في اختيار عطر.")
        }
        aria-label="واتساب"
        className="fixed bottom-5 left-5 z-30 w-13 h-13 p-3.5 rounded-full bg-maroon text-cream shadow-lg hover:bg-maroon-dark transition flex items-center justify-center"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* Footer */}
      <footer className="border-t border-maroon/10 bg-white/60">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-maroon/65">
          <div>
            © {new Date().getFullYear()} TAVÉA PARFUMS — TANGER. جميع الحقوق محفوظة.
          </div>
          <Link href="/admin" className="hover:text-maroon underline underline-offset-4">
            لوحة الإدارة
          </Link>
        </div>
      </footer>
    </div>
  );
}

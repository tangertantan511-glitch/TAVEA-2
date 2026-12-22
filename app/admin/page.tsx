"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import {
  Plus,
  Trash2,
  LogOut,
  Upload,
  ArrowRight,
  Gift,
  Package,
  CheckCircle2,
} from "lucide-react";
import { supabase, Product, Bundle, Category } from "@/lib/supabase";

interface VariantDraft {
  volume: string;
  price: string;
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Login form
  const [email, setEmail] = useState("rachidotman43@gmail.com");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [toast, setToast] = useState("");

  // New product form
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<Category>("inspired");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [variants, setVariants] = useState<VariantDraft[]>([
    { volume: "30ml", price: "50" },
    { volume: "50ml", price: "80" },
  ]);
  const [saving, setSaving] = useState(false);

  // Bundle editor
  const [bundleTitle, setBundleTitle] = useState("عرض 5 عطور بـ 200 درهم");
  const [bundleCount, setBundleCount] = useState("5");
  const [bundlePrice, setBundlePrice] = useState("200");
  const [bundleActive, setBundleActive] = useState(true);
  const [bundleId, setBundleId] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const loadAdminData = async () => {
    const [{ data: prodData }, { data: bunData }] = await Promise.all([
      supabase
        .from("products")
        .select("*, product_variants(*)")
        .order("created_at", { ascending: false }),
      supabase.from("bundles").select("*").order("created_at", { ascending: false }),
    ]);

    if (prodData) setProducts(prodData as Product[]);
    if (bunData && bunData.length > 0) {
      const bList = bunData as Bundle[];
      setBundles(bList);
      const first = bList[0];
      setBundleId(first.id);
      setBundleTitle(first.title);
      setBundleCount(String(first.items_count));
      setBundlePrice(String(first.price));
      setBundleActive(first.active);
    }
  };

  useEffect(() => {
    if (session) {
      loadAdminData();
    }
  }, [session]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const addVariantRow = () => {
    setVariants((prev) => [...prev, { volume: "", price: "" }]);
  };

  const removeVariantRow = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariantRow = (index: number, field: keyof VariantDraft, value: string) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      let imageUrl: string | null = null;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop() || "jpg";
        const filePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("products")
          .upload(filePath, imageFile, { upsert: false });

        if (uploadError) throw uploadError;

        const { data: pub } = supabase.storage.from("products").getPublicUrl(filePath);
        imageUrl = pub.publicUrl;
      }

      const { data: created, error: prodError } = await supabase
        .from("products")
        .insert({
          name: name.trim(),
          brand: brand.trim() || null,
          category,
          description: description.trim() || null,
          image_url: imageUrl,
          in_stock: true,
        })
        .select()
        .single();

      if (prodError || !created) throw prodError;

      const validVariants = variants
        .filter((v) => v.volume.trim() && v.price.trim())
        .map((v, idx) => ({
          product_id: created.id,
          volume: v.volume.trim(),
          price: Number(v.price),
          in_stock: true,
          sort_order: idx,
        }));

      if (validVariants.length > 0) {
        const { error: varError } = await supabase
          .from("product_variants")
          .insert(validVariants);
        if (varError) throw varError;
      }

      setName("");
      setBrand("");
      setDescription("");
      setImageFile(null);
      setVariants([
        { volume: "30ml", price: "50" },
        { volume: "50ml", price: "80" },
      ]);

      await loadAdminData();
      notify("تمت إضافة المنتج بنجاح");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ";
      notify(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (!error) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify("تم حذف المنتج");
    }
  };

  const handleToggleStock = async (product: Product) => {
    const nextVal = !product.in_stock;
    const { error } = await supabase
      .from("products")
      .update({ in_stock: nextVal })
      .eq("id", product.id);
    if (!error) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextVal } : p))
      );
      notify(nextVal ? "تم تفعيل التوفر" : "تم جعله غير متوفر");
    }
  };

  const handleSaveBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: bundleTitle.trim(),
      category: "inspired" as Category,
      items_count: Number(bundleCount) || 5,
      price: Number(bundlePrice) || 200,
      active: bundleActive,
    };

    if (bundleId) {
      await supabase.from("bundles").update(payload).eq("id", bundleId);
    } else {
      const { data } = await supabase.from("bundles").insert(payload).select().single();
      if (data) setBundleId(data.id);
    }
    await loadAdminData();
    notify("تم حفظ إعدادات العرض");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream text-maroon flex items-center justify-center text-sm">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-cream text-maroon flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-white rounded-3xl border border-maroon/15 p-6 shadow-lg space-y-4"
        >
          <div className="text-center mb-2">
            <h1
              className="text-2xl font-bold tracking-widest"
              style={{ fontFamily: "var(--font-cormorant), serif" }}
            >
              TAVÉA ADMIN
            </h1>
            <p className="text-xs text-maroon/60 mt-1">
              تسجيل دخول المدير لإدارة المتجر
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-maroon/20 text-sm focus:outline-none focus:border-maroon"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">كلمة المرور</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-maroon/20 text-sm focus:outline-none focus:border-maroon"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-full bg-maroon text-cream text-sm font-semibold hover:bg-maroon-dark transition"
          >
            دخول
          </button>

          <Link
            href="/"
            className="block text-center text-xs text-maroon/60 hover:text-maroon pt-1"
          >
            العودة إلى المتجر
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream text-maroon pb-16">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-maroon text-cream px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-maroon/10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-full border border-maroon/15 flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-bold">لوحة تحكم TAVÉA</h1>
              <p className="text-[10px] text-maroon/60">{session.user.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full border border-maroon/20 text-xs font-medium hover:bg-maroon hover:text-cream transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            خروج
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        {/* Add Product */}
        <form
          onSubmit={handleCreateProduct}
          className="bg-white rounded-3xl border border-maroon/15 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-base font-bold">
            <Package className="w-5 h-5" />
            إضافة منتج جديد
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="اسم العطر أو المنتج"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-maroon/20 text-sm"
            />
            <input
              type="text"
              placeholder="العلامة (اختياري)"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-maroon/20 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="h-11 px-3.5 rounded-xl border border-maroon/20 text-sm bg-white"
            >
              <option value="original">عطور أصلية</option>
              <option value="inspired">بدائل فاخرة (مقلدة)</option>
              <option value="beauty">تجميل وعناية</option>
            </select>
          </div>

          <textarea
            rows={2}
            placeholder="وصف مختصر (اختياري)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-maroon/20 text-sm"
          />

          {/* Image Upload */}
          <label className="flex items-center justify-center gap-2 h-12 rounded-xl border border-dashed border-maroon/30 bg-cream/50 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{imageFile ? imageFile.name : "اختر صورة من هاتفك"}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </label>

          {/* Variants */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">الأحجام والأسعار (DH)</span>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-maroon underline"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة حجم
              </button>
            </div>

            {variants.map((row, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="الحجم (مثال: 100ml)"
                  value={row.volume}
                  onChange={(e) => updateVariantRow(index, "volume", e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl border border-maroon/20 text-sm"
                />
                <input
                  type="number"
                  placeholder="السعر"
                  value={row.price}
                  onChange={(e) => updateVariantRow(index, "price", e.target.value)}
                  className="w-28 h-10 px-3 rounded-xl border border-maroon/20 text-sm"
                />
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariantRow(index)}
                    className="w-10 h-10 rounded-xl border border-maroon/15 flex items-center justify-center text-maroon/60"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 rounded-full bg-maroon text-cream text-sm font-semibold hover:bg-maroon-dark disabled:opacity-50 transition"
          >
            {saving ? "جاري الحفظ..." : "حفظ المنتج"}
          </button>
        </form>

        {/* Bundle Editor */}
        <form
          onSubmit={handleSaveBundle}
          className="bg-white rounded-3xl border border-maroon/15 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-base font-bold">
            <Gift className="w-5 h-5" />
            إعدادات عرض الباقة (5 عطور بـ 200 درهم)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={bundleTitle}
              onChange={(e) => setBundleTitle(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-maroon/20 text-sm"
            />
            <input
              type="number"
              value={bundleCount}
              onChange={(e) => setBundleCount(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-maroon/20 text-sm"
            />
            <input
              type="number"
              value={bundlePrice}
              onChange={(e) => setBundlePrice(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-maroon/20 text-sm"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={bundleActive}
                onChange={(e) => setBundleActive(e.target.checked)}
              />
              تفعيل العرض في المتجر
            </label>

            <button
              type="submit"
              className="px-5 h-10 rounded-full bg-maroon text-cream text-xs font-semibold"
            >
              حفظ العرض
            </button>
          </div>
        </form>

        {/* Products List */}
        <section className="bg-white rounded-3xl border border-maroon/15 p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold">المنتجات الحالية ({products.length})</h2>
          {products.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-maroon/10"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{p.name}</div>
                <div className="text-[11px] text-maroon/60">
                  {p.category} • {(p.product_variants || []).length} أحجام
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleStock(p)}
                  className={`px-3 h-8 rounded-full text-[11px] font-semibold border ${
                    p.in_stock
                      ? "bg-cream text-maroon border-maroon/20"
                      : "bg-maroon/10 text-maroon/60 border-transparent"
                  }`}
                >
                  {p.in_stock ? "متوفر" : "نفد"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProduct(p.id)}
                  className="w-8 h-8 rounded-full border border-maroon/15 flex items-center justify-center text-maroon/70 hover:bg-maroon hover:text-cream"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </section>

        {bundles.length > 0 && (
          <p className="text-[11px] text-maroon/50 text-center">
            العروض النشطة في قاعدة البيانات: {bundles.filter((b) => b.active).length}
          </p>
        )}
      </main>
    </div>
  );
}

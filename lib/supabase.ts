import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212775820344";

export type Category = "original" | "inspired" | "beauty";

export interface ProductVariant {
  id: string;
  product_id: string;
  volume: string;
  price: number;
  in_stock: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string | null;
  category: Category;
  description: string | null;
  image_url: string | null;
  in_stock: boolean;
  created_at: string;
  product_variants?: ProductVariant[];
}

export interface Bundle {
  id: string;
  title: string;
  category: Category;
  items_count: number;
  price: number;
  description: string | null;
  active: boolean;
}

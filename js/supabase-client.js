import { DEFAULT_CONFIG } from "../config.js";

const STORAGE_KEYS = {
  wishes: "wedding_clone_wishes_v1",
  rsvps: "wedding_clone_rsvps_v1",
  gifts: "wedding_clone_gifts_v1",
  stats: "wedding_clone_stats_v1",
  config: "wedding_clone_config_v1"
};

let supabase = null;
let initialized = false;
let usingSupabase = false;

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch (err) {
    console.warn("writeLocal failed:", err);
    return false;
  }
}

export function deepMerge(base, override) {
  if (!override || typeof override !== "object") return structuredClone(base);
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(override)) {
    if (
      v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      base[k] &&
      typeof base[k] === "object" &&
      !Array.isArray(base[k])
    ) {
      out[k] = deepMerge(base[k], v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function initBackend() {
  if (initialized) return { usingSupabase };
  initialized = true;

  let url = DEFAULT_CONFIG.supabaseUrl?.trim() || "";
  let anonKey = DEFAULT_CONFIG.supabaseAnonKey?.trim() || "";

  // Check optional Vercel serverless env endpoint
  if (!url || !anonKey) {
    try {
      const resp = await fetch("/api/env", { cache: "no-store" });
      if (resp.ok) {
        const ct = resp.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const env = await resp.json();
          if (env.supabaseUrl) url = env.supabaseUrl.trim();
          if (env.supabaseAnonKey) anonKey = env.supabaseAnonKey.trim();
        }
      }
    } catch {
      // Running locally without /api/env
    }
  }

  if (url && anonKey) {
    try {
      const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
      supabase = createClient(url, anonKey);
      usingSupabase = true;
    } catch (err) {
      console.warn("Supabase client failed to load, falling back to local demo mode:", err);
      usingSupabase = false;
    }
  }

  return { usingSupabase };
}

export function isSupabaseActive() {
  return usingSupabase && supabase !== null;
}

export async function fetchSiteConfig() {
  await initBackend();
  if (isSupabaseActive()) {
    try {
      const { data, error } = await supabase
        .from("site_config")
        .select("config")
        .eq("id", "main")
        .maybeSingle();
      if (!error && data?.config && Object.keys(data.config).length > 0) {
        return deepMerge(DEFAULT_CONFIG, data.config);
      }
    } catch (err) {
      console.warn("fetchSiteConfig error:", err);
    }
  }
  const localOverride = readLocal(STORAGE_KEYS.config, null);
  return localOverride ? deepMerge(DEFAULT_CONFIG, localOverride) : structuredClone(DEFAULT_CONFIG);
}

export async function fetchWishes() {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase
      .from("wishes")
      .select("id, sender_name, content, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (!error && Array.isArray(data)) {
      return data;
    }
  }
  const local = readLocal(STORAGE_KEYS.wishes, null);
  if (Array.isArray(local)) return local;
  writeLocal(STORAGE_KEYS.wishes, DEFAULT_CONFIG.initialWishes);
  return [...DEFAULT_CONFIG.initialWishes];
}

export async function addWish(senderName, content) {
  await initBackend();
  const cleanName = senderName.trim().slice(0, 60);
  const cleanContent = content.trim().slice(0, 500);
  if (!cleanName || !cleanContent) {
    throw new Error("Vui lòng nhập tên và lời chúc");
  }

  if (isSupabaseActive()) {
    const { data, error } = await supabase
      .from("wishes")
      .insert({ sender_name: cleanName, content: cleanContent })
      .select("id, sender_name, content, created_at")
      .single();
    if (error) throw error;
    return data;
  }

  const newWish = {
    id: "local-" + Date.now(),
    sender_name: cleanName,
    content: cleanContent,
    created_at: new Date().toISOString()
  };
  const existing = await fetchWishes();
  const updated = [newWish, ...existing];
  writeLocal(STORAGE_KEYS.wishes, updated);
  return newWish;
}

export async function submitRsvp(guestName, attending, guestCount) {
  await initBackend();
  const cleanName = guestName.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error("Vui lòng nhập họ và tên");
  }
  const finalCount = attending ? Math.max(1, Math.min(20, Number(guestCount) || 1)) : 0;

  if (isSupabaseActive()) {
    const { error } = await supabase.from("rsvps").insert({
      guest_name: cleanName,
      attending: Boolean(attending),
      guest_count: finalCount
    });
    if (error) throw error;
    return { guest_name: cleanName, attending, guest_count: finalCount };
  }

  const existing = readLocal(STORAGE_KEYS.rsvps, []);
  const item = {
    id: "local-rsvp-" + Date.now(),
    guest_name: cleanName,
    attending: Boolean(attending),
    guest_count: finalCount,
    created_at: new Date().toISOString()
  };
  writeLocal(STORAGE_KEYS.rsvps, [item, ...existing]);
  return item;
}

export async function fetchSentGifts() {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase
      .from("sent_gifts")
      .select("id, sender_name, gift_id, gift_title, price, thumb_url, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (!error && Array.isArray(data)) return data;
  }
  return readLocal(STORAGE_KEYS.gifts, []);
}

export async function sendGift(senderName, gift) {
  await initBackend();
  const cleanName = senderName.trim().slice(0, 60);
  if (!cleanName) throw new Error("Vui lòng nhập tên của bạn");

  if (isSupabaseActive()) {
    const { data, error } = await supabase
      .from("sent_gifts")
      .insert({
        sender_name: cleanName,
        gift_id: gift.id,
        gift_title: gift.title,
        price: gift.price,
        thumb_url: gift.thumb
      })
      .select("id, sender_name, gift_id, gift_title, price, thumb_url, created_at")
      .single();
    if (error) throw error;
    return data;
  }

  const item = {
    id: "local-gift-" + Date.now(),
    sender_name: cleanName,
    gift_id: gift.id,
    gift_title: gift.title,
    price: gift.price,
    thumb_url: gift.thumb,
    created_at: new Date().toISOString()
  };
  const existing = readLocal(STORAGE_KEYS.gifts, []);
  writeLocal(STORAGE_KEYS.gifts, [item, ...existing]);
  return item;
}

export async function fetchStats() {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase
      .from("page_stats")
      .select("views_count, likes_count")
      .eq("id", "main")
      .maybeSingle();
    if (!error && data) return data;
  }
  return readLocal(STORAGE_KEYS.stats, { views_count: 1, likes_count: 4 });
}

export async function incrementViews() {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase.rpc("increment_page_views");
    if (!error && typeof data === "number") return data;
  }
  const stats = await fetchStats();
  stats.views_count += 1;
  writeLocal(STORAGE_KEYS.stats, stats);
  return stats.views_count;
}

export async function incrementLikes() {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase.rpc("increment_page_likes");
    if (!error && typeof data === "number") return data;
  }
  const stats = await fetchStats();
  stats.likes_count += 1;
  writeLocal(STORAGE_KEYS.stats, stats);
  return stats.likes_count;
}

// ============================================================================
// Admin APIs (Passcode protected in Supabase, local fallback in demo mode)
// ============================================================================
export async function adminVerify(passcode) {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase.rpc("admin_verify", { passcode });
    if (error) throw error;
    return Boolean(data);
  }
  return passcode === "123456";
}

export async function adminGetRsvps(passcode) {
  await initBackend();
  if (isSupabaseActive()) {
    const { data, error } = await supabase.rpc("admin_get_rsvps", { passcode });
    if (error) throw error;
    return data || [];
  }
  return readLocal(STORAGE_KEYS.rsvps, []);
}

export async function adminDeleteWish(passcode, wishId) {
  await initBackend();
  if (isSupabaseActive()) {
    const { error } = await supabase.rpc("admin_delete_wish", { passcode, wish_id: wishId });
    if (error) throw error;
    return;
  }
  const existing = readLocal(STORAGE_KEYS.wishes, DEFAULT_CONFIG.initialWishes);
  writeLocal(STORAGE_KEYS.wishes, existing.filter((w) => w.id !== wishId));
}

export async function adminDeleteRsvp(passcode, rsvpId) {
  await initBackend();
  if (isSupabaseActive()) {
    const { error } = await supabase.rpc("admin_delete_rsvp", { passcode, rsvp_id: rsvpId });
    if (error) throw error;
    return;
  }
  const existing = readLocal(STORAGE_KEYS.rsvps, []);
  writeLocal(STORAGE_KEYS.rsvps, existing.filter((r) => r.id !== rsvpId));
}

export async function adminSaveConfig(passcode, newConfig) {
  await initBackend();
  if (isSupabaseActive()) {
    const { error } = await supabase.rpc("admin_save_config", { passcode, new_config: newConfig });
    if (error) throw error;
    return;
  }
  const ok = writeLocal(STORAGE_KEYS.config, newConfig);
  if (!ok) {
    throw new Error("Dung lượng ảnh quá lớn cho bộ nhớ trình duyệt (localStorage). Hãy dùng ảnh nhẹ hơn, dán link ảnh, hoặc kết nối Supabase.");
  }
}

export async function adminChangePasscode(oldPasscode, newPasscode) {
  await initBackend();
  if (isSupabaseActive()) {
    const { error } = await supabase.rpc("admin_change_passcode", {
      old_passcode: oldPasscode,
      new_passcode: newPasscode
    });
    if (error) throw error;
    return;
  }
  throw new Error("Đổi mật mã chỉ khả dụng khi đã kết nối Supabase.");
}

function fileToCompressedDataUrl(file, maxDim = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh"));
    reader.onload = () => {
      const rawUrl = String(reader.result);
      // Skip compression for SVG or small files (< 180KB)
      if (file.type === "image/svg+xml" || file.size < 180 * 1024) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
          resolve(canvas.toDataURL(outType, quality));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadMediaFile(file) {
  await initBackend();
  if (!isSupabaseActive()) {
    return fileToCompressedDataUrl(file);
  }

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const fileName = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from("wedding-media")
    .upload(fileName, file, { cacheControl: "31536000", upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from("wedding-media").getPublicUrl(fileName);
  return data.publicUrl;
}

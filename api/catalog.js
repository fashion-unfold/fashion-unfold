// FU public catalogue endpoint.
// Supabase publishable keys are designed for browser/public use; row-level security
// remains enforced by Supabase. This endpoint adds Vercel's shared CDN cache so a
// burst of visitors does not make every browser query Supabase independently.
const SUPABASE_URL = "https://njqrfwpzcpdacjutbrws.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_pMfAOMhVRmkAlOKlKJsmgw_bT64_-js";
const CDN_CACHE = "public, s-maxage=60, stale-while-revalidate=300";
const BROWSER_CACHE = "public, max-age=0, must-revalidate";

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.setHeader("Cache-Control", "no-store");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", BROWSER_CACHE);
  res.setHeader("Vercel-CDN-Cache-Control", CDN_CACHE);
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  const headers = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Authorization: "Bearer " + SUPABASE_PUBLISHABLE_KEY,
    Accept: "application/json"
  };

  const productFields = [
    "id", "product_code", "name", "gender", "style_type", "product_type",
    "category", "selling_price", "original_price", "is_new_arrival",
    "is_featured", "description", "fabric", "sizes", "colors", "main_image",
    "gallery_images", "tags", "in_stock", "created_at"
  ].join(",");

  try {
    const [productsResponse, settingsResponse] = await Promise.all([
      fetch(SUPABASE_URL + "/rest/v1/public_storefront_products?select=" + productFields + "&order=created_at.desc", { headers }),
      fetch(SUPABASE_URL + "/rest/v1/public_storefront_settings?select=storefront&limit=1", { headers })
    ]);

    if (!productsResponse.ok || !settingsResponse.ok) {
      const failed = !productsResponse.ok ? productsResponse : settingsResponse;
      const detail = await failed.text();
      console.error("FU catalogue upstream error:", failed.status, detail.slice(0, 500));
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Vercel-CDN-Cache-Control", "no-store");
      return res.status(502).json({ error: "Catalogue temporarily unavailable" });
    }

    const [products, settingsRows] = await Promise.all([
      productsResponse.json(),
      settingsResponse.json()
    ]);

    return res.status(200).json({
      products: Array.isArray(products) ? products : [],
      settings: settingsRows?.[0]?.storefront || {}
    });
  } catch (error) {
    console.error("FU catalogue request failed:", error);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Vercel-CDN-Cache-Control", "no-store");
    return res.status(503).json({ error: "Catalogue temporarily unavailable" });
  }
};


import { json, fail } from "./_lib.js";

export async function onRequestGet({ env }) {
  try {
    if (!env.DB) {
      return fail("Database belum terhubung.", 503);
    }

    const today = new Date().toISOString().slice(0, 10);

    const [bundleRows, productRows, ruleRows] = await Promise.all([
      env.DB.prepare(`
        SELECT *
        FROM bundle_promotions
        WHERE is_active = 1
          AND (start_date IS NULL OR start_date = '' OR start_date <= ?)
          AND (end_date IS NULL OR end_date = '' OR end_date >= ?)
        ORDER BY sort_order, id
      `).bind(today, today).all(),

      env.DB.prepare(`
        SELECT
          bp.id AS bundle_product_id,
          bp.bundle_id,
          bp.product_id,
          bp.is_allowed,
          bp.max_quantity_per_bundle,
          bp.sort_order,
          p.name AS product_name,
          p.price AS product_price,
          p.image AS product_image,
          p.description AS product_description,
          p.category AS product_category,
          p.brand_id
        FROM bundle_products bp
        JOIN products p ON p.id = bp.product_id
        WHERE bp.is_allowed = 1
        ORDER BY bp.bundle_id, bp.sort_order, p.id
      `).all(),

      env.DB.prepare(`
        SELECT *
        FROM bundle_charge_rules
        ORDER BY bundle_id, id
      `).all()
    ]);

    return json({
      bundle_promotions: bundleRows.results || [],
      bundle_products: productRows.results || [],
      bundle_charge_rules: ruleRows.results || []
    });
  } catch (error) {
    return fail(
      `Gagal membaca Bundling: ${error.message}`,
      500
    );
  }
}

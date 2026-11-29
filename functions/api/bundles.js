
import { json, fail, value } from "./_lib.js";

export async function onRequestGet({ env }) {
  try {
    if (!env.DB) {
      return fail("Database belum terhubung.", 503);
    }

    const today = new Date().toISOString().slice(0, 10);

    const [bundleRows, relationRows, productRows, ruleRows] =
      await Promise.all([
        env.DB.prepare(`
          SELECT *
          FROM bundle_promotions
          WHERE is_active = 1
            AND (
              start_date IS NULL
              OR start_date = ''
              OR start_date <= ?
            )
            AND (
              end_date IS NULL
              OR end_date = ''
              OR end_date >= ?
            )
          ORDER BY sort_order, id
        `).bind(today, today).all(),

        env.DB.prepare(`
          SELECT *
          FROM bundle_products
          WHERE is_allowed = 1
          ORDER BY sort_order, id
        `).all(),

        env.DB.prepare(`
          SELECT *
          FROM products
        `).all(),

        env.DB.prepare(`
          SELECT *
          FROM bundle_charge_rules
          ORDER BY bundle_id, id
        `).all()
      ]);

    const bundles = bundleRows.results || [];
    const relations = relationRows.results || [];
    const products = productRows.results || [];
    const rules = ruleRows.results || [];

    const bundleMap = new Map(
      bundles.map(bundle => [
        Number(bundle.id),
        bundle
      ])
    );

    const productMap = new Map(
      products.map(product => [
        Number(value(product, ["id"])),
        product
      ])
    );

    const bundleProducts = [];

    for (const relation of relations) {
      const bundleId = Number(relation.bundle_id);
      const productId = Number(relation.product_id);

      const bundle = bundleMap.get(bundleId);
      const product = productMap.get(productId);

      if (!bundle || !product) continue;

      const productBrandId = Number(
        value(product, ["brand_id"], 0)
      );

      const bundleBrandId = Number(bundle.brand_id);

      const active = Number(
        value(
          product,
          ["is_active", "is_available", "active"],
          1
        )
      );

      if (active === 0) continue;

      if (productBrandId !== bundleBrandId) continue;

      bundleProducts.push({
        bundle_product_id: relation.id,
        bundle_id: bundleId,
        product_id: productId,
        is_allowed: relation.is_allowed,
        max_quantity_per_bundle:
          relation.max_quantity_per_bundle,
        sort_order: relation.sort_order,

        product_name: value(
          product,
          ["name", "product_name"],
          ""
        ),

        product_price: Number(
          value(product, ["price", "base_price"], 0)
        ),

        product_image: value(
          product,
          ["image_url", "image", "image_file"],
          ""
        ),

        product_description: value(
          product,
          ["description"],
          ""
        ),

        product_category: value(
          product,
          ["category", "category_name"],
          ""
        ),

        brand_id: productBrandId
      });
    }

    const activeBundleIds = new Set(
      bundles.map(bundle => Number(bundle.id))
    );

    const activeRules = rules.filter(rule =>
      activeBundleIds.has(Number(rule.bundle_id))
    );

    return json({
      bundle_promotions: bundles,
      bundle_products: bundleProducts,
      bundle_charge_rules: activeRules
    });

  } catch (error) {
    return fail(
      `Gagal membaca Bundling: ${error.message}`,
      500
    );
  }
}

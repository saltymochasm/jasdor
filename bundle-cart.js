
(function () {
  'use strict';

  window.addBundleToCart = function (payload) {
    if (!payload || !payload.bundle || !Array.isArray(payload.products)) {
      throw new Error('Data Bundling tidak lengkap.');
    }

    if (typeof cart === 'undefined' || typeof updateCart !== 'function') {
      throw new Error('Keranjang Jasdor belum siap.');
    }

    const bundle = payload.bundle;
    const products = payload.products;
    const extra = Number(payload.extra || 0);
    const bundlePrice = Number(bundle.bundle_price || 0);

    if (!products.length) {
      throw new Error('Belum ada produk yang dipilih.');
    }

    const choices = [];

    products.forEach((product, index) => {
      choices.push({
        group: 'Produk ' + (index + 1),
        name: product.name,
        price: 0,
        kind: 'bundle_product'
      });

      (product.choices || []).forEach(choice => {
        choices.push({
          group: product.name + ' - ' + choice.group,
          name: choice.name,
          price: Number(choice.price || 0),
          kind: choice.kind || 'option'
        });
      });
    });

    const total = bundlePrice + extra;

    cart.push({
      key: Date.now() + Math.random(),
      product_id: null,
      name: 'Bundling: ' + bundle.bundle_name,
      option: '',
      addons: [],
      choices: choices,
      note: '',
      qty: 1,
      unit: total,
      brand_id: Number(bundle.brand_id),
      is_bundle: true,
      bundle_id: Number(bundle.id),
      bundle_base_price: bundlePrice,
      bundle_extra_price: extra
    });

    updateCart();

    if (typeof toast === 'function') {
      toast('Paket Bundling ditambahkan ke keranjang');
    }

    return true;
  };
})();

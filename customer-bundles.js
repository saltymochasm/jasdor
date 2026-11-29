
(() => {
  const state = {
    bundles: [],
    products: [],
    selectedBrand: null
  };

  const rupiah = value =>
    'Rp' + Number(value || 0).toLocaleString('id-ID');

  const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);

  function createSection() {
    if (document.getElementById('customerBundles')) return;

    const catalog = document.getElementById('catalog');
    if (!catalog) return;

    const section = document.createElement('section');
    section.id = 'customerBundles';
    section.className = 'section';

    section.innerHTML = `
      <div class="section-head">
        <div>
          <span class="eyebrow">03 / PAKET HEMAT</span>
          <h2>Bundling spesial</h2>
          <p class="muted" id="customerBundleSub">
            Pilihan paket hemat dari brand favoritmu.
          </p>
        </div>
      </div>
      <div id="customerBundleList" class="product-grid">
        <div class="empty">Memuat paket Bundling...</div>
      </div>
    `;

    catalog.after(section);

    const style = document.createElement('style');
    style.textContent = `
      #customerBundles {
        scroll-margin-top: 24px;
      }

      .bundle-card {
        background: #fff;
        border: 1px solid #e9e1d7;
        border-radius: 18px;
        overflow: hidden;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .bundle-card h3 {
        margin: 0;
        font-size: 18px;
      }

      .bundle-card p {
        margin: 0;
      }

      .bundle-price {
        font-size: 21px;
        font-weight: 800;
        color: #76533f;
      }

      .bundle-products {
        display: grid;
        gap: 7px;
        padding: 12px;
        background: #f8f5f1;
        border-radius: 12px;
      }

      .bundle-products small {
        color: #756b61;
      }

      .bundle-period {
        font-size: 12px;
        color: #81766c;
      }

      .bundle-tag {
        display: inline-block;
        width: fit-content;
        padding: 5px 10px;
        border-radius: 20px;
        background: #f3e9dc;
        color: #76533f;
        font-size: 11px;
        font-weight: 700;
      }
    `;

    document.head.appendChild(style);
  }

  async function loadBundles() {
    const container = document.getElementById('customerBundleList');
    if (!container) return;

    try {
      const [bundleResponse, dataResponse] = await Promise.all([
        fetch('/api/bundles'),
        fetch('/api/data')
      ]);

      if (!bundleResponse.ok) {
        throw new Error('Gagal membaca paket Bundling');
      }

      if (!dataResponse.ok) {
        throw new Error('Gagal membaca katalog produk');
      }

      const bundleData = await bundleResponse.json();
      const catalogData = await dataResponse.json();

      state.bundles = bundleData.bundle_promotions || [];
      state.products = bundleData.bundle_products || [];
      state.brands = catalogData.brands || [];

      renderBundles();
    } catch (error) {
      console.error(error);
      container.innerHTML = `
        <div class="empty">
          Paket Bundling gagal dimuat. Silakan muat ulang halaman.
        </div>
      `;
    }
  }

  function getSelectedBrand() {
    const selected = document.querySelector(
      '#brandList .brand-card.selected'
    );

    return selected?.dataset.brand || null;
  }

  function renderBundles() {
    const container = document.getElementById('customerBundleList');
    const subtitle = document.getElementById('customerBundleSub');

    if (!container) return;

    const brandId = getSelectedBrand();

    const bundles = state.bundles.filter(bundle =>
      !brandId || Number(bundle.brand_id) === Number(brandId)
    );

    subtitle.textContent = brandId
      ? 'Paket hemat yang tersedia untuk brand pilihanmu.'
      : 'Pilih brand untuk melihat paket Bundling yang tersedia.';

    if (!bundles.length) {
      container.innerHTML = `
        <div class="empty">
          Belum ada paket Bundling untuk brand ini.
        </div>
      `;
      return;
    }

    container.innerHTML = bundles.map(bundle => {
      const products = state.products.filter(
        product => Number(product.bundle_id) === Number(bundle.id)
      );

      const brand = state.brands.find(
        item => Number(item.id) === Number(bundle.brand_id)
      );

      const productList = products.length
        ? products.map(product => `
            <div>
              <small>✓</small>
              ${esc(product.product_name)}
            </div>
          `).join('')
        : '<small>Produk belum diatur.</small>';

      const period = [
        bundle.start_date,
        bundle.end_date
      ].filter(Boolean).join(' – ');

      return `
        <article class="bundle-card">
          <span class="bundle-tag">
            ${esc(brand?.name || 'PAKET HEMAT')}
          </span>

          <h3>${esc(bundle.bundle_name)}</h3>

          <p class="muted">
            ${esc(bundle.description || 'Paket spesial untukmu.')}
          </p>

          <div class="bundle-price">
            ${rupiah(bundle.bundle_price)}
          </div>

          <div class="bundle-products">
            <strong>Menu dalam paket</strong>
            ${productList}
          </div>

          <small class="bundle-period">
            ${period ? 'Periode: ' + esc(period) : 'Tersedia selama promo aktif'}
          </small>

          <small class="muted">
            Pilih ${Number(bundle.min_products)}–${Number(bundle.max_products)}
            produk
            ${Number(bundle.allow_mix) === 1
              ? ' · Boleh campur menu'
              : ''}
          </small>
        </article>
      `;
    }).join('');
  }

  function start() {
    createSection();
    loadBundles();

    const brandList = document.getElementById('brandList');

    if (brandList) {
      brandList.addEventListener('click', () => {
        setTimeout(renderBundles, 0);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

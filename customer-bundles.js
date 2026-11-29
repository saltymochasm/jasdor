
(() => {
  const state = {
    bundles: [],
    products: [],
    brands: [],
    selectedBundle: null,
    selectedProducts: {}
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

      <div id="customerBundleList" class="product-grid"></div>

      <div id="bundlePicker" class="overlay hidden">
        <div class="sheet bundle-picker-sheet">
          <button type="button" class="close" id="bundlePickerClose">×</button>
          <span class="eyebrow">PILIHAN PAKET</span>
          <h2 id="bundlePickerTitle"></h2>
          <p id="bundlePickerDescription" class="muted"></p>
          <div id="bundlePickerProducts"></div>
          <div class="total-line">
            <span>Harga paket</span>
            <strong id="bundlePickerPrice">Rp0</strong>
          </div>
          <p id="bundlePickerStatus" class="muted"></p>
          <button type="button" class="primary full" id="bundlePickerConfirm">
            Lanjutkan
          </button>
        </div>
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

      .bundle-period {
        font-size: 12px;
        color: #81766c;
      }

      .bundle-open {
        margin-top: auto;
        width: 100%;
      }

      .bundle-picker-sheet {
        max-width: 560px;
      }

      .bundle-choice {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        margin: 8px 0;
        border: 1px solid #e9e1d7;
        border-radius: 12px;
      }

      .bundle-choice input {
        width: 19px;
        height: 19px;
        flex-shrink: 0;
      }

      .bundle-choice-info {
        flex: 1;
        min-width: 0;
      }

      .bundle-choice-info strong {
        display: block;
      }

      .bundle-choice-info small {
        color: #81766c;
      }

      .bundle-choice.selected {
        border-color: #9c775e;
        background: #faf6f1;
      }

      .bundle-picker-sheet .total-line {
        margin-top: 18px;
      }
    `;

    document.head.appendChild(style);

    document.getElementById('bundlePickerClose')
      .addEventListener('click', closePicker);

    document.getElementById('bundlePicker')
      .addEventListener('click', event => {
        if (event.target.id === 'bundlePicker') closePicker();
      });

    document.getElementById('bundlePickerConfirm')
      .addEventListener('click', confirmSelection);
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
            <div>✓ ${esc(product.product_name)}</div>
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
            ${period ? 'Periode: ' + esc(period) : 'Promo aktif'}
          </small>

          <small class="muted">
            Pilih ${Number(bundle.min_products)}–${Number(bundle.max_products)}
            produk
            ${Number(bundle.allow_mix) === 1 ? ' · Boleh campur menu' : ''}
          </small>

          <button
            type="button"
            class="primary bundle-open"
            data-bundle="${Number(bundle.id)}"
          >
            Pilih Paket
          </button>
        </article>
      `;
    }).join('');

    container.querySelectorAll('.bundle-open').forEach(button => {
      button.addEventListener('click', () => {
        openPicker(Number(button.dataset.bundle));
      });
    });
  }

  function openPicker(bundleId) {
    const bundle = state.bundles.find(
      item => Number(item.id) === bundleId
    );

    if (!bundle) return;

    state.selectedBundle = bundle;
    state.selectedProducts = {};

    const products = state.products.filter(
      product => Number(product.bundle_id) === bundleId
    );

    document.getElementById('bundlePickerTitle').textContent =
      bundle.bundle_name;

    document.getElementById('bundlePickerDescription').textContent =
      bundle.description || 'Pilih produk untuk paket ini.';

    document.getElementById('bundlePickerPrice').textContent =
      rupiah(bundle.bundle_price);

    const container = document.getElementById('bundlePickerProducts');

    container.innerHTML = products.map(product => `
      <label class="bundle-choice">
        <input
          type="checkbox"
          value="${Number(product.product_id)}"
          data-product="${Number(product.product_id)}"
        >
        <span class="bundle-choice-info">
          <strong>${esc(product.product_name)}</strong>
          <small>${rupiah(product.product_price)}</small>
        </span>
      </label>
    `).join('');

    container.querySelectorAll('input[type="checkbox"]').forEach(input => {
      input.addEventListener('change', () => {
        const id = input.value;

        if (input.checked) {
          state.selectedProducts[id] = true;
        } else {
          delete state.selectedProducts[id];
        }

        const max = Number(bundle.max_products);

        if (Object.keys(state.selectedProducts).length > max) {
          input.checked = false;
          delete state.selectedProducts[id];
          alert(`Maksimal ${max} produk untuk paket ini.`);
        }

        input.closest('.bundle-choice')
          .classList.toggle('selected', input.checked);

        updatePickerStatus();
      });
    });

    updatePickerStatus();

    document.getElementById('bundlePicker').classList.remove('hidden');
  }

  function updatePickerStatus() {
    const bundle = state.selectedBundle;
    if (!bundle) return;

    const count = Object.keys(state.selectedProducts).length;
    const min = Number(bundle.min_products);
    const max = Number(bundle.max_products);

    const status = document.getElementById('bundlePickerStatus');
    const button = document.getElementById('bundlePickerConfirm');

    status.textContent =
      `${count} produk dipilih. Minimal ${min}, maksimal ${max}.`;

    button.disabled = count < min || count > max;
  }

  function closePicker() {
    document.getElementById('bundlePicker')
      ?.classList.add('hidden');
  }

  function confirmSelection() {
    const bundle = state.selectedBundle;
    if (!bundle) return;

    const selectedIds = Object.keys(state.selectedProducts).map(Number);

    if (selectedIds.length < Number(bundle.min_products)) {
      alert('Pilihan produk belum memenuhi jumlah minimum.');
      return;
    }

    if (selectedIds.length > Number(bundle.max_products)) {
      alert('Pilihan produk melebihi jumlah maksimum.');
      return;
    }

    const selectedProducts = state.products.filter(product =>
      selectedIds.includes(Number(product.product_id)) &&
      Number(product.bundle_id) === Number(bundle.id)
    );

    const names = selectedProducts.map(
      product => product.product_name
    );

    alert(
      `Pilihan berhasil dicatat:\n\n${bundle.bundle_name}\n` +
      names.map((name, index) => `${index + 1}. ${name}`).join('\n') +
      `\n\nHarga paket: ${rupiah(bundle.bundle_price)}`
    );

    closePicker();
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

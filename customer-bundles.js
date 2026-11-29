
(() => {
  const state = {
    bundles: [],
    products: [],
    brands: [],
    catalogProducts: [],
    chargeRules: [],
    selectedBundle: null,
    selectedProducts: {},
    selections: {}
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

          <h3 class="bundle-step-title">1. Pilih produk</h3>
          <div id="bundlePickerProducts"></div>

          <div id="bundlePickerConfigs"></div>

          <div class="total-line">
            <span>Harga paket</span>
            <strong id="bundlePickerPrice">Rp0</strong>
          </div>

          <p id="bundlePickerStatus" class="muted"></p>

          <button
            type="button"
            class="primary full"
            id="bundlePickerConfirm"
          >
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
        max-width: 600px;
        max-height: 90vh;
        overflow-y: auto;
      }

      .bundle-step-title {
        margin: 20px 0 10px;
        font-size: 16px;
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

      .bundle-config-product {
        margin-top: 18px;
        padding: 14px;
        border: 1px solid #e9e1d7;
        border-radius: 14px;
      }

      .bundle-config-product h4 {
        margin: 0 0 12px;
        font-size: 15px;
      }

      .bundle-config-group {
        padding: 12px 0;
        border-top: 1px solid #eee8e1;
      }

      .bundle-config-group:first-of-type {
        border-top: 0;
      }

      .bundle-config-group h5 {
        margin: 0 0 5px;
        font-size: 14px;
      }

      .bundle-config-description {
        display: block;
        margin-bottom: 8px;
        color: #81766c;
        font-size: 12px;
      }

      .bundle-config-option {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 8px 0;
        font-size: 13px;
      }

      .bundle-config-option input {
        width: 17px;
        height: 17px;
        flex-shrink: 0;
      }

      .bundle-config-option span {
        flex: 1;
      }

      .bundle-config-option small {
        color: #76533f;
        white-space: nowrap;
      }

      .bundle-config-limit {
        display: block;
        margin-top: 5px;
        color: #81766c;
        font-size: 11px;
      }

      .bundle-config-empty {
        color: #81766c;
        font-size: 12px;
        padding: 5px 0;
      }

      .bundle-picker-sheet .total-line {
        margin-top: 18px;
      }

      #bundlePickerConfirm:disabled {
        opacity: .5;
        cursor: not-allowed;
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

    document.getElementById('bundlePickerProducts')
      .addEventListener('change', handleProductChange);

    document.getElementById('bundlePickerConfigs')
      .addEventListener('change', handleConfigChange);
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
      state.chargeRules = bundleData.bundle_charge_rules || [];

      state.brands = catalogData.brands || [];
      state.catalogProducts = catalogData.products || [];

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
    state.selections = {};

    document.getElementById('bundlePickerTitle').textContent =
      bundle.bundle_name;

    document.getElementById('bundlePickerDescription').textContent =
      bundle.description || 'Pilih produk dan atur Options atau Add-ons.';

    const products = state.products.filter(
      product => Number(product.bundle_id) === bundleId
    );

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

    document.getElementById('bundlePickerConfigs').innerHTML = '';

    updatePickerStatus();

    document.getElementById('bundlePicker')
      .classList.remove('hidden');
  }

  function handleProductChange(event) {
    const input = event.target.closest(
      'input[data-product]'
    );

    if (!input) return;

    const id = String(input.dataset.product);

    if (input.checked) {
      state.selectedProducts[id] = true;
    } else {
      delete state.selectedProducts[id];
      delete state.selections[id];
    }

    const bundle = state.selectedBundle;
    const max = Number(bundle?.max_products || 0);

    if (
      input.checked &&
      max > 0 &&
      Object.keys(state.selectedProducts).length > max
    ) {
      input.checked = false;
      delete state.selectedProducts[id];

      alert(`Maksimal ${max} produk untuk paket ini.`);
    }

    input.closest('.bundle-choice')
      ?.classList.toggle('selected', input.checked);

    renderProductConfigs();
    updatePickerStatus();
  }

  function getProductConfig(productId) {
    return state.catalogProducts.find(
      product => Number(product.id) === Number(productId)
    );
  }

  function getGroupLimit(group, type) {
    const min = Number(group.min_select || 0);

    let max = group.max_select == null
      ? null
      : Number(group.max_select);

    if (max == null && String(group.selection_type).toUpperCase() === 'SINGLE') {
      max = 1;
    }

    if (type === 'option' && Number(group.is_required) === 1 && min < 1) {
      return { min: 1, max };
    }

    return { min, max };
  }

  function getRulePrice(type, groupId, itemId, normalPrice) {
    const bundle = state.selectedBundle;
    if (!bundle) return Number(normalPrice || 0);

    const scope = type === 'option' ? 'OPTIONS' : 'ADDONS';
    const specificType = type === 'option' ? 'VALUE' : 'ITEM';

    const rules = state.chargeRules.filter(rule =>
      Number(rule.bundle_id) === Number(bundle.id) &&
      String(rule.charge_scope).toUpperCase() === scope
    );

    const matchingRule =
      rules.find(rule =>
        String(rule.scope_type).toUpperCase() === specificType &&
        Number(rule.scope_id) === Number(itemId)
      ) ||
      rules.find(rule =>
        String(rule.scope_type).toUpperCase() === 'GROUP' &&
        Number(rule.scope_id) === Number(groupId)
      ) ||
      rules.find(rule =>
        String(rule.scope_type).toUpperCase() === 'ALL'
      );

    if (!matchingRule) {
      return Number(normalPrice || 0);
    }

    const policy = String(
      matchingRule.pricing_policy || 'STANDARD'
    ).toUpperCase();

    if (policy === 'INCLUDED') return 0;

    if (policy === 'CUSTOM') {
      return Number(matchingRule.custom_price_delta || 0);
    }

    return Number(normalPrice || 0);
  }

  function getSelectedIds(productId, type, groupId) {
    const productSelection = state.selections[String(productId)] || {};
    const groups = productSelection[type] || {};

    return groups[String(groupId)] || [];
  }

  function renderConfigGroup(productId, group, type) {
    const isOption = type === 'option';
    const items = isOption ? group.values || [] : group.items || [];

    const limit = getGroupLimit(group, type);
    const inputType =
      String(group.selection_type).toUpperCase() === 'SINGLE'
        ? 'radio'
        : 'checkbox';

    const selectedIds = getSelectedIds(productId, type, group.id);

    const title = isOption ? 'Options' : 'Add-ons';
    const itemName = isOption ? 'value_name' : 'item_name';

    const choices = items.map(item => {
      const extra = getRulePrice(
        type,
        group.id,
        item.id,
        item.price_delta
      );

      const selected = selectedIds.includes(Number(item.id));

      return `
        <label class="bundle-config-option">
          <input
            type="${inputType}"
            name="bundle-${productId}-${type}-${group.id}"
            value="${Number(item.id)}"
            data-config-product="${Number(productId)}"
            data-config-type="${type}"
            data-config-group="${Number(group.id)}"
            data-config-item="${Number(item.id)}"
            ${selected ? 'checked' : ''}
          >

          <span>${esc(item[itemName])}</span>

          <small>
            ${extra > 0 ? '+' + rupiah(extra) : extra < 0 ? rupiah(extra) : 'Termasuk'}
          </small>
        </label>
      `;
    }).join('');

    const limitText = [
      limit.min > 0 ? `Minimal ${limit.min}` : '',
      limit.max != null ? `Maksimal ${limit.max}` : ''
    ].filter(Boolean).join(' · ');

    return `
      <div class="bundle-config-group">
        <h5>${esc(group.group_name)}</h5>

        ${group.description ? `
          <small class="bundle-config-description">
            ${esc(group.description)}
          </small>
        ` : ''}

        ${choices || `
          <div class="bundle-config-empty">
            Belum ada pilihan yang tersedia.
          </div>
        `}

        ${limitText ? `
          <small class="bundle-config-limit">
            ${esc(limitText)}
          </small>
        ` : ''}
      </div>
    `;
  }

  function renderProductConfigs() {
    const container = document.getElementById('bundlePickerConfigs');
    if (!container) return;

    const selectedIds = Object.keys(state.selectedProducts).map(Number);

    if (!selectedIds.length) {
      container.innerHTML = '';
      updatePickerPrice();
      return;
    }

    container.innerHTML = `
      <h3 class="bundle-step-title">2. Atur Options dan Add-ons</h3>

      ${selectedIds.map(productId => {
        const product = getProductConfig(productId);

        if (!product) {
          return `
            <div class="bundle-config-product">
              Produk #${productId}: konfigurasi tidak ditemukan.
            </div>
          `;
        }

        const options = product.config_options || [];
        const addons = product.config_addons || [];

        const groups = [
          ...options.map(group =>
            renderConfigGroup(productId, group, 'option')
          ),
          ...addons.map(group =>
            renderConfigGroup(productId, group, 'addon')
          )
        ].join('');

        return `
          <div class="bundle-config-product">
            <h4>${esc(product.name || product.product_name || 'Produk')}</h4>

            ${groups || `
              <div class="bundle-config-empty">
                Tidak ada Options atau Add-ons untuk produk ini.
              </div>
            `}
          </div>
        `;
      }).join('')}
    `;

    updatePickerPrice();
  }

  function handleConfigChange(event) {
    const input = event.target.closest(
      'input[data-config-product]'
    );

    if (!input) return;

    const productId = String(input.dataset.configProduct);
    const type = input.dataset.configType;
    const groupId = String(input.dataset.configGroup);
    const itemId = Number(input.dataset.configItem);

    if (!state.selections[productId]) {
      state.selections[productId] = {
        option: {},
        addon: {}
      };
    }

    const productSelection = state.selections[productId];

    if (!productSelection[type]) {
      productSelection[type] = {};
    }

    let selected = productSelection[type][groupId] || [];

    if (input.type === 'radio') {
      selected = input.checked ? [itemId] : [];
    } else if (input.checked) {
      if (!selected.includes(itemId)) {
        selected.push(itemId);
      }
    } else {
      selected = selected.filter(id => id !== itemId);
    }

    const product = getProductConfig(productId);

    const groups = type === 'option'
      ? product?.config_options || []
      : product?.config_addons || [];

    const group = groups.find(
      item => Number(item.id) === Number(groupId)
    );

    if (group) {
      const limit = getGroupLimit(group, type);

      if (limit.max != null && selected.length > limit.max) {
        input.checked = false;
        alert(`Maksimal ${limit.max} pilihan untuk ${group.group_name}.`);
        return;
      }
    }

    productSelection[type][groupId] = selected;

    updatePickerPrice();
    updatePickerStatus();
  }

  function calculateExtraPrice() {
    let total = 0;

    for (const productId of Object.keys(state.selectedProducts)) {
      const product = getProductConfig(productId);
      if (!product) continue;

      const selection = state.selections[productId] || {};

      for (const group of product.config_options || []) {
        const selectedIds = getSelectedIds(
          productId,
          'option',
          group.id
        );

        for (const item of group.values || []) {
          if (selectedIds.includes(Number(item.id))) {
            total += getRulePrice(
              'option',
              group.id,
              item.id,
              item.price_delta
            );
          }
        }
      }

      for (const group of product.config_addons || []) {
        const selectedIds = getSelectedIds(
          productId,
          'addon',
          group.id
        );

        for (const item of group.items || []) {
          if (selectedIds.includes(Number(item.id))) {
            total += getRulePrice(
              'addon',
              group.id,
              item.id,
              item.price_delta
            );
          }
        }
      }
    }

    return total;
  }

  function updatePickerPrice() {
    const bundle = state.selectedBundle;
    if (!bundle) return;

    const extra = calculateExtraPrice();
    const total = Number(bundle.bundle_price || 0) + extra;

    document.getElementById('bundlePickerPrice').textContent =
      rupiah(total);
  }

  function validateConfigurations() {
    const errors = [];

    for (const productId of Object.keys(state.selectedProducts)) {
      const product = getProductConfig(productId);
      if (!product) continue;

      const groups = [
        ...(product.config_options || []).map(group => ({
          ...group,
          configType: 'option'
        })),
        ...(product.config_addons || []).map(group => ({
          ...group,
          configType: 'addon'
        }))
      ];

      for (const group of groups) {
        const limit = getGroupLimit(group, group.configType);

        const selected = getSelectedIds(
          productId,
          group.configType,
          group.id
        );

        if (selected.length < limit.min) {
          errors.push(
            `${product.name || product.product_name}: ${group.group_name} minimal ${limit.min} pilihan.`
          );
        }

        if (limit.max != null && selected.length > limit.max) {
          errors.push(
            `${product.name || product.product_name}: ${group.group_name} maksimal ${limit.max} pilihan.`
          );
        }
      }
    }

    return errors;
  }

  function updatePickerStatus() {
    const bundle = state.selectedBundle;
    if (!bundle) return;

    const count = Object.keys(state.selectedProducts).length;
    const min = Number(bundle.min_products);
    const max = Number(bundle.max_products);

    const status = document.getElementById('bundlePickerStatus');
    const button = document.getElementById('bundlePickerConfirm');

    const errors = validateConfigurations();

    if (count < min || count > max) {
      status.textContent =
        `${count} produk dipilih. Minimal ${min}, maksimal ${max}.`;
    } else if (errors.length) {
      status.textContent = errors[0];
    } else {
      status.textContent =
        `${count} produk dipilih. Konfigurasi sudah memenuhi ketentuan.`;
    }

    button.disabled = count < min || count > max || errors.length > 0;
  }

  function closePicker() {
    document.getElementById('bundlePicker')
      ?.classList.add('hidden');
  }

  function confirmSelection() {
    const bundle = state.selectedBundle;
    if (!bundle) return;

    const selectedIds = Object.keys(state.selectedProducts).map(Number);

    if (
      selectedIds.length < Number(bundle.min_products) ||
      selectedIds.length > Number(bundle.max_products)
    ) {
      alert('Jumlah produk belum memenuhi ketentuan paket.');
      return;
    }

    const errors = validateConfigurations();

    if (errors.length) {
      alert(errors.join('\n'));
      return;
    }

    const selectedProducts = state.products.filter(product =>
      selectedIds.includes(Number(product.product_id)) &&
      Number(product.bundle_id) === Number(bundle.id)
    );

    const lines = [];

    selectedProducts.forEach((product, index) => {
      lines.push(`${index + 1}. ${product.product_name}`);

      const configProduct = getProductConfig(product.product_id);
      if (!configProduct) return;

      for (const group of configProduct.config_options || []) {
        const ids = getSelectedIds(
          product.product_id,
          'option',
          group.id
        );

        const names = (group.values || [])
          .filter(item => ids.includes(Number(item.id)))
          .map(item => item.value_name);

        if (names.length) {
          lines.push(`   ${group.group_name}: ${names.join(', ')}`);
        }
      }

      for (const group of configProduct.config_addons || []) {
        const ids = getSelectedIds(
          product.product_id,
          'addon',
          group.id
        );

        const names = (group.items || [])
          .filter(item => ids.includes(Number(item.id)))
          .map(item => item.item_name);

        if (names.length) {
          lines.push(`   ${group.group_name}: ${names.join(', ')}`);
        }
      }
    });

    const extra = calculateExtraPrice();
    const total = Number(bundle.bundle_price || 0) + extra;

    alert(
      `Pilihan Bundling berhasil!\n\n` +
      `${bundle.bundle_name}\n\n` +
      lines.join('\n') +
      `\n\nHarga paket: ${rupiah(bundle.bundle_price)}` +
      `\nBiaya tambahan: ${rupiah(extra)}` +
      `\nTotal: ${rupiah(total)}`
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

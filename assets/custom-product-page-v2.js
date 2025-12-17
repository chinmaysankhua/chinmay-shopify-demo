(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  
    const section = $('[data-cpdp]');
    if (!section) return;
  
    const product = JSON.parse($('#CpdpProductJson').textContent);
    const moneyFormat = window.CPDP_MONEY_FORMAT || '${{amount}}';
  
    const formatMoney = (cents) => {
      const amount = (cents / 100).toFixed(2);
      return moneyFormat
        .replace('{{amount}}', amount)
        .replace('{{amount_with_comma_separator}}', amount.replace('.', ','));
    };
  
    // UI subscription display (25% off)
    const SUBSCRIPTION_OFF = 0.25;
    const subCents = (salePriceCents) => Math.round(salePriceCents * (1 - SUBSCRIPTION_OFF));
  
    // ---------- Selling plan (reliable) ----------
    let cachedSellingPlanId = null;
  
    async function getSellingPlanId() {
      if (cachedSellingPlanId) return cachedSellingPlanId;
  
      try {
        const res = await fetch(`/products/${product.handle}.js`);
        if (!res.ok) return null;
  
        const p = await res.json();
        cachedSellingPlanId = p?.selling_plan_groups?.[0]?.selling_plans?.[0]?.id || null;
        return cachedSellingPlanId;
      } catch (e) {
        console.error('Selling plan fetch failed', e);
        return null;
      }
    }
  
    // ---------- Dawn cart drawer open ----------
    async function openDawnCartDrawer() {
      const cartDrawer = document.querySelector('cart-drawer');
      const cartNotification = document.querySelector('cart-notification');
  
      // Dawn refreshes UI via Section Rendering API [web:90]
      const sections = 'cart-drawer,cart-icon-bubble,cart-notification';
      const res = await fetch(`${window.Shopify.routes.root}?sections=${sections}`);
      const sectionsHtml = await res.json();
  
      // If cart drawer is enabled in theme settings, this exists
      if (cartDrawer && typeof cartDrawer.renderContents === 'function') {
        cartDrawer.renderContents({ sections: sectionsHtml });
        if (typeof cartDrawer.open === 'function') cartDrawer.open();
        return;
      }
  
      // Fallback to notification popup (some Dawn setups)
      if (cartNotification && typeof cartNotification.renderContents === 'function') {
        cartNotification.renderContents({ sections: sectionsHtml });
        if (typeof cartNotification.open === 'function') cartNotification.open();
        return;
      }
  
      // Last fallback
      window.location.href = `${window.Shopify.routes.root}cart`;
    }
  
    // ---------- Gallery ----------
    const mainImg = $('#CpdpMainImg');
    const thumbs = $$('#CpdpThumbs .cpdp__thumb');
    const dots = $$('#CpdpDots .cpdp__dot');
    let imgIndex = 0;
  
    const setImageByIndex = (i) => {
      const url = product.images[i];
      if (!url || !mainImg) return;
      imgIndex = i;
      mainImg.src = url;
      thumbs.forEach((b, idx) => b.classList.toggle('is-active', idx === i));
      dots.forEach((b, idx) => b.classList.toggle('is-active', idx === i));
    };
  
    thumbs.forEach((b) => b.addEventListener('click', () => setImageByIndex(parseInt(b.dataset.index, 10))));
    dots.forEach((b) => b.addEventListener('click', () => setImageByIndex(parseInt(b.dataset.index, 10))));
    $('.cpdp__nav--prev')?.addEventListener('click', () => setImageByIndex((imgIndex - 1 + product.images.length) % product.images.length));
    $('.cpdp__nav--next')?.addEventListener('click', () => setImageByIndex((imgIndex + 1) % product.images.length));
  
    // ---------- Mode toggle ----------
    const mode = () => $('input[name="cpdp_mode"]:checked', section)?.value || 'single';
    const singleBody = $('[data-body="single"]', section);
    const doubleBody = $('[data-body="double"]', section);
  
    const setMode = (m) => {
      if (m === 'single') {
        singleBody.classList.remove('is-hidden');
        doubleBody.classList.add('is-hidden');
      } else {
        singleBody.classList.add('is-hidden');
        doubleBody.classList.remove('is-hidden');
      }
      renderPrices();
    };
  
    $$('input[name="cpdp_mode"]', section).forEach((r) => r.addEventListener('change', () => setMode(mode())));
  
    // ---------- Variant selection ----------
    const getVariantById = (id) => product.variants.find((v) => v.id === Number(id));
  
    const getSingleVariant = () =>
      getVariantById($('input[name="single_variant"]:checked', section)?.value) || product.variants[0];
  
    const getDouble1 = () =>
      getVariantById($('input[name="double_1"]:checked', section)?.value) || product.variants[0];
  
    const getDouble2 = () =>
      getVariantById($('input[name="double_2"]:checked', section)?.value) || product.variants[0];
  
    const syncActive = (wrap) => {
      $$('.cpdp__swatch', wrap).forEach((l) => l.classList.remove('is-active'));
      wrap.querySelector('input:checked')?.closest('.cpdp__swatch')?.classList.add('is-active');
    };
  
    section.addEventListener('change', (e) => {
      if (!e.target.matches('input[type="radio"]')) return;
  
      const sw = e.target.closest('.cpdp__swatches');
      if (sw) syncActive(sw);
  
      if (e.target.name === 'single_variant') {
        const v = getSingleVariant();
        if (v?.featured_image?.src) mainImg.src = v.featured_image.src;
      }
  
      renderPrices();
    });
  
    // ---------- Pricing (dynamic) ----------
    function renderPrices() {
      const s = getSingleVariant();
      const d1 = getDouble1();
      const d2 = getDouble2();
  
      $('[data-ui-price="single"]', section).textContent = formatMoney(subCents(s.price));
      const sCmp = $('[data-ui-compare="single"]', section);
      if (s.compare_at_price) {
        sCmp.textContent = formatMoney(s.compare_at_price);
        sCmp.style.display = '';
      } else {
        sCmp.style.display = 'none';
      }
  
      const sumSale = d1.price + d2.price;
      const sumCompare = (d1.compare_at_price || 0) + (d2.compare_at_price || 0);
  
      $('[data-ui-price="double"]', section).textContent = formatMoney(subCents(sumSale));
      const dCmp = $('[data-ui-compare="double"]', section);
      if (sumCompare > 0) {
        dCmp.textContent = formatMoney(sumCompare);
        dCmp.style.display = '';
      } else {
        dCmp.style.display = 'none';
      }
    }
  
    // ---------- Add to cart ----------
    async function addToCart() {
        const sellingPlanId = await getSellingPlanId();
        const m = mode();
      
        if (!sellingPlanId) {
          alert('Selling plan not found. Check Shopify Subscriptions plan + product eligibility.');
          return;
        }
      
        const cartDrawer = document.querySelector('cart-drawer');
        const sectionsToRender = cartDrawer?.getSectionsToRender
          ? cartDrawer.getSectionsToRender().map((s) => s.id)
          : ['cart-drawer', 'cart-icon-bubble']; // fallback
      
        let items = [];
      
        if (m === 'single') {
          const v = getSingleVariant();
          items = [{
            id: v.id,
            quantity: 1,
            selling_plan: sellingPlanId,
            properties: { _purchase_mode: 'single' }
          }];
        } else {
          const v1 = getDouble1();
          const v2 = getDouble2();
      
          items = [
            {
              id: v1.id,
              quantity: 1,
              selling_plan: sellingPlanId,
              properties: { _purchase_mode: 'double', _slot: 'Flavor 1' }
            },
            {
              id: v2.id,
              quantity: 1,
              selling_plan: sellingPlanId,
              properties: { _purchase_mode: 'double', _slot: 'Flavor 2' }
            }
          ];
        }
      
        const btn = $('#CpdpATC');
        btn.disabled = true;
        btn.textContent = 'Adding...';
      
        try {
          // Dawn-friendly: request sections in the SAME /cart/add.js call [web:122][web:123]
          const res = await fetch(window.Shopify.routes.root + 'cart/add.js', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items,
              sections: sectionsToRender,
              sections_url: window.location.pathname
            })
          });
      
          if (!res.ok) throw new Error('Add failed');
      
          const response = await res.json();
      
          // Update + open drawer
          if (cartDrawer && typeof cartDrawer.renderContents === 'function') {
            cartDrawer.classList.remove('is-empty');
            cartDrawer.renderContents(response);
            if (typeof cartDrawer.open === 'function') cartDrawer.open();
          } else {
            // fallback
            window.location.href = window.Shopify.routes.root + 'cart';
          }
      
          btn.disabled = false;
          btn.textContent = 'Add to Cart';
        } catch (err) {
          console.error(err);
          alert('Add to cart failed. Check variant availability / selling plan setup.');
          btn.disabled = false;
          btn.textContent = 'Add to Cart';
        }
      }
      
  
    $('#CpdpATC')?.addEventListener('click', addToCart);
  
    // Init defaults
    $$('.cpdp__swatches', section).forEach(syncActive);
    setMode('single');
    renderPrices();
  
    // warm-cache selling plan in background
    getSellingPlanId();
  })();
  
(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  
    const section = $('[data-pdp-sub]');
    if (!section) return;
  
    const moneyFormat = window.PDP_SUB_MONEY_FORMAT || '${{amount}}';
    const formatMoney = (cents) => {
      const amount = (cents / 100).toFixed(2);
      return moneyFormat.replace('{{amount}}', amount).replace('{{amount_with_comma_separator}}', amount.replace('.', ','));
    };
  
    const single = JSON.parse($('#PdpSubSingleJson').textContent);
    const doubleEl = $('#PdpSubDoubleJson');
    const double = doubleEl ? JSON.parse(doubleEl.textContent) : null;
  
    // ---------- Gallery ----------
    const mainImg = $('#PdpSubMainImg');
    const thumbs = $$('#PdpSubThumbs .pdp-sub__thumb');
    const dots = $$('#PdpSubDots .pdp-sub__dot');
    let imgIndex = 0;
  
    const setImage = (i) => {
      const url = single.images[i];
      if (!url) return;
      imgIndex = i;
      mainImg.src = url;
      thumbs.forEach((b, idx) => b.classList.toggle('is-active', idx === i));
      dots.forEach((b, idx) => b.classList.toggle('is-active', idx === i));
    };
  
    thumbs.forEach(b => b.addEventListener('click', () => setImage(parseInt(b.dataset.index, 10))));
    dots.forEach(b => b.addEventListener('click', () => setImage(parseInt(b.dataset.index, 10))));
    $('.pdp-sub__nav--prev')?.addEventListener('click', () => setImage((imgIndex - 1 + single.images.length) % single.images.length));
    $('.pdp-sub__nav--next')?.addEventListener('click', () => setImage((imgIndex + 1) % single.images.length));
  
    // ---------- Helpers ----------
    // Selling plans must be applied using the selling_plan id when adding to cart. [web:61]
    const getFirstSellingPlanId = (productObj) => {
      const groups = productObj?.selling_plan_groups || [];
      return groups?.[0]?.selling_plans?.[0]?.id || null;
    };
  
    const modeRadio = () => $('input[name="pdp_mode"]:checked', section)?.value || 'single';
  
    const getSelectedSingleVariant = () => {
      const id = Number($('input[name="single_variant"]:checked', section)?.value);
      return single.variants.find(v => v.id === id) || single.variants[0];
    };
  
    // Double: 2 options, 9 variants
    let doubleOpt1 = null;
    let doubleOpt2 = null;
  
    const buildDoublePills = () => {
      if (!double) return;
  
      const opt1 = double.options?.[0];
      const opt2 = double.options?.[1];
      if (!opt1 || !opt2) return;
  
      const wrap1 = $('[data-double-opt="1"]', section);
      const wrap2 = $('[data-double-opt="2"]', section);
  
      const pill = (name, val, checked) => `
        <label class="pdp-sub__pill ${checked ? 'is-active' : ''}">
          <input type="radio" name="${name}" value="${val}" ${checked ? 'checked' : ''}>
          <span>${val}</span>
        </label>
      `;
  
      wrap1.innerHTML = opt1.values.map((v, i) => pill('double_opt1', v, i === 0)).join('');
      wrap2.innerHTML = opt2.values.map((v, i) => pill('double_opt2', v, i === 0)).join('');
  
      doubleOpt1 = $('input[name="double_opt1"]:checked', section)?.value || opt1.values[0];
      doubleOpt2 = $('input[name="double_opt2"]:checked', section)?.value || opt2.values[0];
  
      const syncActive = (name) => {
        $$(`input[name="${name}"]`, section).forEach(inp => inp.closest('.pdp-sub__pill')?.classList.toggle('is-active', inp.checked));
      };
  
      wrap1.addEventListener('change', (e) => {
        if (e.target.name !== 'double_opt1') return;
        doubleOpt1 = e.target.value;
        syncActive('double_opt1');
        renderPrices();
      });
  
      wrap2.addEventListener('change', (e) => {
        if (e.target.name !== 'double_opt2') return;
        doubleOpt2 = e.target.value;
        syncActive('double_opt2');
        renderPrices();
      });
    };
  
    const getSelectedDoubleVariant = () => {
      if (!double) return null;
      return double.variants.find(v => v.option1 === doubleOpt1 && v.option2 === doubleOpt2) || double.variants[0];
    };
  
    // Price rendering:
    // - Sale discount is already in Shopify as price/compare_at_price (backend-driven).
    // - Subscription discount comes from selling plan allocation in cart/checkout; here we display approx by applying 25% for UI only.
    //   (If your product JSON includes selling_plan_allocations, we can display exact subscription price; many themes don’t expose it.)
    // Note: Cart add will still use selling_plan, which is the source of truth. [web:62][web:61]
    const SUBSCRIPTION_OFF = 0.25;
    const subPrice = (priceCents) => Math.round(priceCents * (1 - SUBSCRIPTION_OFF));
  
    const renderPrices = () => {
      const singleV = getSelectedSingleVariant();
      const doubleV = getSelectedDoubleVariant();
  
      const spSingle = $('[data-price="single"]', section);
      const scSingle = $('[data-compare="single"]', section);
      spSingle.textContent = formatMoney(subPrice(singleV.price));
      if (singleV.compare_at_price) {
        scSingle.textContent = formatMoney(singleV.compare_at_price);
        scSingle.style.display = '';
      } else {
        scSingle.style.display = 'none';
      }
  
      const spDouble = $('[data-price="double"]', section);
      const scDouble = $('[data-compare="double"]', section);
      if (doubleV && spDouble) {
        spDouble.textContent = formatMoney(subPrice(doubleV.price));
        if (doubleV.compare_at_price) {
          scDouble.textContent = formatMoney(doubleV.compare_at_price);
          scDouble.style.display = '';
        } else {
          scDouble.style.display = 'none';
        }
      }
    };
  
    // ---------- Mode toggle ----------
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
  
    $$('input[name="pdp_mode"]', section).forEach(r => r.addEventListener('change', () => setMode(modeRadio())));
  
    // ---------- Swatch active + image sync ----------
    $('[data-swatches="single"]', section)?.addEventListener('change', (e) => {
      if (e.target.name !== 'single_variant') return;
      $$('.pdp-sub__swatch', section).forEach(l => l.classList.remove('is-active'));
      e.target.closest('.pdp-sub__swatch')?.classList.add('is-active');
  
      const v = getSelectedSingleVariant();
      if (v?.featured_image?.src) mainImg.src = v.featured_image.src;
  
      renderPrices();
    });
  
    // ---------- Add to cart ----------
    const atcBtn = $('#PdpSubATC');
  
    async function addToCart() {
      const m = modeRadio();
      const item = { quantity: 1 };
  
      if (m === 'single') {
        const v = getSelectedSingleVariant();
        const sellingPlanId = getFirstSellingPlanId(single);
        item.id = v.id;
        if (sellingPlanId) item.selling_plan = sellingPlanId;
        item.properties = { _purchase_mode: 'single' };
      } else {
        const v = getSelectedDoubleVariant();
        if (!v) return alert('Select both flavors.');
        const sellingPlanId = getFirstSellingPlanId(double);
        item.id = v.id;
        if (sellingPlanId) item.selling_plan = sellingPlanId;
        item.properties = { _purchase_mode: 'double', _flavor_1: doubleOpt1, _flavor_2: doubleOpt2 };
      }
  
      atcBtn.disabled = true;
      atcBtn.textContent = 'Adding...';
  
      try {
        const res = await fetch(window.Shopify.routes.root + 'cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: [item] })
        });
  
        if (!res.ok) throw new Error('Add failed');
  
        // redirect to cart (or update drawer)
        window.location.href = window.Shopify.routes.root + 'cart';
      } catch (err) {
        console.error(err);
        alert('Add to cart failed. Check selling plan/variant availability.');
        atcBtn.disabled = false;
        atcBtn.textContent = 'Add to Cart';
      }
    }
  
    atcBtn?.addEventListener('click', addToCart);
  
    // Init
    buildDoublePills();
    renderPrices();
    setMode('single'); // default single + first variant (Chocolate if arranged that way)
  })();
  
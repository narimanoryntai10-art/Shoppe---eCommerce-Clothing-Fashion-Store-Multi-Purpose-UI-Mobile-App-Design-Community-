(() => {
  const STORAGE_KEY = "shoppe_kz_state_v1";

  const defaultState = {
    started: false,
    theme: "light",
    activeNav: "home",
    search: "",
    gender: "all",
    category: "all",
    size: "all",
    sort: "popular",
    orderStatusFilter: "all",
    address: "Алматы қ., Достық даңғылы, 105, 24-пәтер",
    promoCode: "",
    wishlist: [1, 3, 7],
    cart: [
      { id: 2, color: "Көк", size: "M", qty: 1 },
      { id: 5, color: "Ақ", size: "40", qty: 1 },
    ],
    orders: [...window.SHOPPE_DATA.initialOrders],
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();
  let activeProductId = null;
  let modalColor = "";
  let modalSize = "";
  let toastTimer = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }

  function formatKzt(value) {
    return `${Math.round(value).toLocaleString("ru-RU")} ₸`;
  }

  function discountedPrice(product) {
    if (!product.discount) return product.price;
    return Math.round((product.price * (100 - product.discount)) / 100);
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 2400);
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const icon = document.getElementById("themeIcon");
    if (icon) icon.textContent = state.theme === "dark" ? "☀️" : "🌙";
  }

  function updateBadges() {
    const wishBadge = document.getElementById("wishlistBadge");
    const cartBadge = document.getElementById("cartBadge");
    const wishCount = state.wishlist.length;
    const cartCount = state.cart.reduce((sum, item) => sum + item.qty, 0);

    wishBadge.textContent = wishCount;
    wishBadge.classList.toggle("hidden", wishCount === 0);

    cartBadge.textContent = cartCount;
    cartBadge.classList.toggle("hidden", cartCount === 0);
  }

  function renderProductCard(product) {
    const finalPrice = discountedPrice(product);
    const isWished = state.wishlist.includes(product.id);
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-img-box" data-open-id="${product.id}">
        <img src="${product.image}" alt="${product.title}" loading="lazy" />
        ${product.discount ? `<span class="discount-badge">-${product.discount}%</span>` : ""}
        <button class="wish-float-btn ${isWished ? "active" : ""}" data-wish-id="${product.id}" type="button" aria-label="Таңдаулыға қосу">
          ${isWished ? "♥" : "♡"}
        </button>
      </div>
      <div class="product-body">
        <div class="product-title" data-open-id="${product.id}">${product.title}</div>
        <div class="product-meta">★ ${product.rating} • ${product.categoryLabel}</div>
        <div class="product-bottom">
          <div class="price-col">
            <span class="price-now">${formatKzt(finalPrice)}</span>
            ${product.discount ? `<span class="price-old">${formatKzt(product.price)}</span>` : ""}
          </div>
          <button class="quick-add-btn" data-quick-add="${product.id}" type="button" aria-label="Себетке қосу">+</button>
        </div>
      </div>
    `;
    return card;
  }

  function renderHome() {
    const { categories, products } = window.SHOPPE_DATA;

    const catWrap = document.getElementById("homeCategories");
    catWrap.innerHTML = "";
    categories.forEach((cat) => {
      const count = products.filter((p) => p.category === cat.id).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-card";
      btn.innerHTML = `
        <img class="cat-thumb" src="${cat.image}" alt="${cat.name}" />
        <span class="cat-name">${cat.name}</span>
        <span class="cat-count">${count} тауар</span>
      `;
      btn.addEventListener("click", () => {
        state.category = cat.id;
        state.activeNav = "catalog";
        saveState();
        renderAll();
      });
      catWrap.appendChild(btn);
    });

    const topStrip = document.getElementById("topProductsStrip");
    topStrip.innerHTML = "";
    products.slice(0, 6).forEach((prod) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "top-story";
      item.innerHTML = `
        <img src="${prod.image}" alt="${prod.title}" />
        <span>${prod.title}</span>
      `;
      item.addEventListener("click", () => openProductModal(prod.id));
      topStrip.appendChild(item);
    });

    const flashGrid = document.getElementById("flashSaleGrid");
    flashGrid.innerHTML = "";
    products
      .filter((p) => p.isFlashSale)
      .slice(0, 4)
      .forEach((p) => flashGrid.appendChild(renderProductCard(p)));

    const jfyGrid = document.getElementById("justForYouGrid");
    jfyGrid.innerHTML = "";
    products.slice(0, 6).forEach((p) => jfyGrid.appendChild(renderProductCard(p)));
  }

  function renderWishlist() {
    const { products } = window.SHOPPE_DATA;
    const wishedProducts = products.filter((p) => state.wishlist.includes(p.id));
    const grid = document.getElementById("wishlistGrid");
    const empty = document.getElementById("wishlistEmpty");
    const countText = document.getElementById("wishlistCountText");

    countText.textContent = `${wishedProducts.length} тауар сақталған`;
    grid.innerHTML = "";
    empty.classList.toggle("hidden", wishedProducts.length > 0);
    wishedProducts.forEach((p) => grid.appendChild(renderProductCard(p)));
  }

  function renderCatalog() {
    const { categories, products } = window.SHOPPE_DATA;
    const catChips = document.getElementById("categoryChips");
    catChips.innerHTML = "";

    const allChip = document.createElement("button");
    allChip.type = "button";
    allChip.className = `chip ${state.category === "all" ? "active" : ""}`;
    allChip.textContent = "Барлық санат";
    allChip.addEventListener("click", () => {
      state.category = "all";
      saveState();
      renderCatalog();
    });
    catChips.appendChild(allChip);

    categories.forEach((cat) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `chip ${state.category === cat.id ? "active" : ""}`;
      chip.textContent = cat.name;
      chip.addEventListener("click", () => {
        state.category = cat.id;
        saveState();
        renderCatalog();
      });
      catChips.appendChild(chip);
    });

    document.querySelectorAll("#genderChips .chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.gender === state.gender);
    });
    document.getElementById("sizeFilter").value = state.size;
    document.getElementById("sortSelect").value = state.sort;

    const q = state.search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (state.gender !== "all" && p.gender !== state.gender) return false;
      if (state.category !== "all" && p.category !== state.category) return false;
      if (state.size !== "all" && !p.sizes.includes(state.size)) return false;
      if (q && !`${p.title} ${p.categoryLabel} ${p.description}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (state.sort === "price-asc") {
      list.sort((a, b) => discountedPrice(a) - discountedPrice(b));
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => discountedPrice(b) - discountedPrice(a));
    } else if (state.sort === "discount") {
      list.sort((a, b) => (b.discount || 0) - (a.discount || 0));
    } else {
      list.sort((a, b) => b.rating - a.rating);
    }

    document.getElementById("catalogCountText").textContent = `Табылған тауар саны: ${list.length}`;
    const grid = document.getElementById("catalogGrid");
    const empty = document.getElementById("catalogEmpty");
    grid.innerHTML = "";
    empty.classList.toggle("hidden", list.length > 0);
    list.forEach((p) => grid.appendChild(renderProductCard(p)));
  }

  function calculateCartTotals() {
    const { products, vouchers } = window.SHOPPE_DATA;
    let subtotal = 0;
    state.cart.forEach((item) => {
      const prod = products.find((p) => p.id === item.id);
      if (prod) subtotal += discountedPrice(prod) * item.qty;
    });

    const voucher = vouchers.find((v) => v.code === state.promoCode.toUpperCase());
    const discountAmount = voucher ? Math.round((subtotal * voucher.percent) / 100) : 0;
    const total = Math.max(0, subtotal - discountAmount);
    return { subtotal, discountAmount, total, voucher };
  }

  function renderCart() {
    const { products } = window.SHOPPE_DATA;
    const cartContent = document.getElementById("cartContent");
    const cartEmpty = document.getElementById("cartEmpty");
    const listWrap = document.getElementById("cartItemsList");

    document.getElementById("addressText").textContent = state.address;
    document.getElementById("addressInput").value = state.address;

    const isEmpty = state.cart.length === 0;
    cartContent.classList.toggle("hidden", isEmpty);
    cartEmpty.classList.toggle("hidden", !isEmpty);
    if (isEmpty) return;

    listWrap.innerHTML = "";
    state.cart.forEach((item, index) => {
      const prod = products.find((p) => p.id === item.id);
      if (!prod) return;
      const unitPrice = discountedPrice(prod);
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <img src="${prod.image}" alt="${prod.title}" />
        <div class="cart-item-info">
          <div class="cart-item-top">
            <span class="cart-item-title">${prod.title}</span>
            <button class="remove-btn" data-cart-remove="${index}" type="button" aria-label="Жою">✕</button>
          </div>
          <span class="muted-text">Түсі: ${item.color} • Өлшемі: ${item.size}</span>
          <div class="cart-item-bottom">
            <strong>${formatKzt(unitPrice * item.qty)}</strong>
            <div class="qty-control">
              <button class="qty-btn" data-cart-dec="${index}" type="button">−</button>
              <span>${item.qty}</span>
              <button class="qty-btn" data-cart-inc="${index}" type="button">+</button>
            </div>
          </div>
        </div>
      `;
      listWrap.appendChild(row);
    });

    const { subtotal, discountAmount, total, voucher } = calculateCartTotals();
    document.getElementById("subtotalVal").textContent = formatKzt(subtotal);
    document.getElementById("discountVal").textContent = `-${formatKzt(discountAmount)}`;
    document.getElementById("totalVal").textContent = formatKzt(total);
    document.getElementById("promoInput").value = state.promoCode;
    const feedback = document.getElementById("promoFeedback");
    if (voucher) {
      feedback.textContent = `✓ ${voucher.code} промокоды қолданылды (-${voucher.percent}%)`;
      feedback.style.color = "var(--success)";
    } else if (state.promoCode) {
      feedback.textContent = "Промокод жарамсыз";
      feedback.style.color = "var(--danger)";
    } else {
      feedback.textContent = "";
    }
  }

  function renderProfile() {
    const ordersWrap = document.getElementById("ordersList");
    ordersWrap.innerHTML = "";

    document.querySelectorAll("#orderStatusTabs .chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.orderStatus === state.orderStatusFilter);
    });

    const filteredOrders = state.orders.filter(
      (o) => state.orderStatusFilter === "all" || o.status === state.orderStatusFilter
    );

    if (filteredOrders.length === 0) {
      ordersWrap.innerHTML = `<p class="muted-text">Бұл санатта тапсырыстар жоқ.</p>`;
    } else {
      filteredOrders.forEach((order) => {
        const card = document.createElement("div");
        card.className = "order-card";
        card.innerHTML = `
          <div class="order-card-top">
            <strong>${order.id}</strong>
            <span class="order-status-pill">${order.statusLabel}</span>
          </div>
          <p class="muted-text">${order.date} • ${order.itemsCount} тауар • ${order.payment}</p>
          <div style="margin-top:6px;"><strong>Сомасы: ${formatKzt(order.total)}</strong></div>
        `;
        ordersWrap.appendChild(card);
      });
    }

    const vouchersWrap = document.getElementById("vouchersList");
    vouchersWrap.innerHTML = "";
    window.SHOPPE_DATA.vouchers.forEach((v) => {
      const card = document.createElement("div");
      card.className = "voucher-card";
      card.innerHTML = `
        <div>
          <div class="voucher-code">${v.code} (-${v.percent}%)</div>
          <p class="muted-text">${v.desc}</p>
        </div>
        <button class="btn-soft-sm" data-use-voucher="${v.code}" type="button">Қолдану</button>
      `;
      vouchersWrap.appendChild(card);
    });
  }

  function renderNavigation() {
    const titleMap = {
      home: "Дүкен",
      wishlist: "Таңдаулылар",
      catalog: "Каталог",
      cart: "Себет",
      profile: "Профиль",
    };

    document.getElementById("headerTitle").textContent = titleMap[state.activeNav] || "Дүкен";
    document.getElementById("searchWrap").classList.toggle(
      "hidden",
      state.activeNav === "cart" || state.activeNav === "profile"
    );

    document.querySelectorAll(".app-view").forEach((view) => {
      view.classList.toggle("active", view.id === `view-${state.activeNav}`);
    });

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === state.activeNav);
    });
  }

  function renderAll() {
    applyTheme();
    updateBadges();
    renderNavigation();
    renderHome();
    renderWishlist();
    renderCatalog();
    renderCart();
    renderProfile();
  }

  function toggleWishlist(id) {
    const idx = state.wishlist.indexOf(id);
    if (idx === -1) {
      state.wishlist.push(id);
      showToast("Таңдаулыларға қосылды");
    } else {
      state.wishlist.splice(idx, 1);
      showToast("Таңдаулыдан алынды");
    }
    saveState();
    renderAll();
  }

  function addToCart(id, color, size) {
    const prod = window.SHOPPE_DATA.products.find((p) => p.id === id);
    if (!prod) return;
    const chosenColor = color || prod.colors[0].name;
    const chosenSize = size || prod.sizes[0];
    const existing = state.cart.find(
      (i) => i.id === id && i.color === chosenColor && i.size === chosenSize
    );
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id, color: chosenColor, size: chosenSize, qty: 1 });
    }
    saveState();
    renderAll();
    showToast(`«${prod.title}» себетке қосылды`);
  }

  function openProductModal(id) {
    const prod = window.SHOPPE_DATA.products.find((p) => p.id === id);
    if (!prod) return;
    activeProductId = id;
    modalColor = prod.colors[0].name;
    modalSize = prod.sizes[0];

    document.getElementById("modalImg").src = prod.image;
    document.getElementById("modalImg").alt = prod.title;
    document.getElementById("modalCategory").textContent = prod.categoryLabel;
    document.getElementById("modalRating").textContent = `★ ${prod.rating} (${prod.reviewsCount} пікір)`;
    document.getElementById("modalTitle").textContent = prod.title;
    document.getElementById("modalPrice").textContent = formatKzt(discountedPrice(prod));
    document.getElementById("modalDesc").textContent = prod.description;

    const oldPriceEl = document.getElementById("modalOldPrice");
    const discEl = document.getElementById("modalDiscountBadge");
    if (prod.discount) {
      oldPriceEl.textContent = formatKzt(prod.price);
      oldPriceEl.classList.remove("hidden");
      discEl.textContent = `-${prod.discount}%`;
      discEl.classList.remove("hidden");
    } else {
      oldPriceEl.classList.add("hidden");
      discEl.classList.add("hidden");
    }

    const renderModalOptions = () => {
      document.getElementById("selectedColorName").textContent = modalColor;
      const colorsWrap = document.getElementById("modalColors");
      colorsWrap.innerHTML = "";
      prod.colors.forEach((c) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `color-dot ${c.name === modalColor ? "active" : ""}`;
        dot.style.background = c.hex;
        dot.title = c.name;
        dot.addEventListener("click", () => {
          modalColor = c.name;
          renderModalOptions();
        });
        colorsWrap.appendChild(dot);
      });

      const sizesWrap = document.getElementById("modalSizes");
      sizesWrap.innerHTML = "";
      prod.sizes.forEach((s) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = `size-pill ${s === modalSize ? "active" : ""}`;
        pill.textContent = s;
        pill.addEventListener("click", () => {
          modalSize = s;
          renderModalOptions();
        });
        sizesWrap.appendChild(pill);
      });

      const isWished = state.wishlist.includes(prod.id);
      const wishBtn = document.getElementById("modalWishlistBtn");
      wishBtn.textContent = isWished ? "♥" : "♡";
      wishBtn.style.color = isWished ? "var(--danger)" : "var(--text-main)";
    };

    renderModalOptions();

    const revWrap = document.getElementById("modalReviewsList");
    revWrap.innerHTML = "";
    prod.reviews.forEach((r) => {
      const box = document.createElement("div");
      box.className = "review-box";
      box.innerHTML = `<strong>${r.author}</strong> • ★ ${r.rating}<p style="margin:4px 0 0;">${r.text}</p>`;
      revWrap.appendChild(box);
    });

    document.getElementById("productModal").classList.remove("hidden");
  }

  function startCountdown() {
    let secondsLeft = 2 * 3600 + 45 * 60 + 18;
    setInterval(() => {
      secondsLeft = secondsLeft > 0 ? secondsLeft - 1 : 2 * 3600 + 45 * 60;
      const h = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
      const m = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
      const s = String(secondsLeft % 60).padStart(2, "0");
      const hEl = document.getElementById("timerHours");
      const mEl = document.getElementById("timerMins");
      const sEl = document.getElementById("timerSecs");
      if (hEl && mEl && sEl) {
        hEl.textContent = h;
        mEl.textContent = m;
        sEl.textContent = s;
      }
    }, 1000);
  }

  function bindEvents() {
    document.getElementById("startAppBtn").addEventListener("click", () => {
      state.started = true;
      saveState();
      document.getElementById("welcomeScreen").classList.add("hidden");
      document.getElementById("mainApp").classList.remove("hidden");
    });

    document.getElementById("frameToggleBtn").addEventListener("click", (e) => {
      const shell = document.getElementById("appShell");
      const isMobile = shell.classList.contains("mobile-frame");
      shell.classList.toggle("mobile-frame", !isMobile);
      shell.classList.toggle("full-width", isMobile);
      e.target.textContent = isMobile ? "Мобильді режим" : "Толық экран";
    });

    const toggleTheme = () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      saveState();
      applyTheme();
    };
    document.getElementById("themeToggleBtn").addEventListener("click", toggleTheme);
    document.getElementById("profileThemeBtn").addEventListener("click", toggleTheme);

    document.getElementById("openVouchersShortcut").addEventListener("click", () => {
      state.activeNav = "profile";
      saveState();
      renderAll();
      showToast("Белсенді купондар ашылды");
    });

    document.getElementById("heroExploreBtn").addEventListener("click", () => {
      state.activeNav = "catalog";
      state.sort = "discount";
      saveState();
      renderAll();
    });

    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeNav = btn.dataset.nav;
        saveState();
        renderAll();
      });
    });

    const searchInput = document.getElementById("searchInput");
    const clearSearchBtn = document.getElementById("clearSearchBtn");
    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      clearSearchBtn.classList.toggle("hidden", !state.search);
      if (state.activeNav !== "catalog" && state.search.trim().length > 0) {
        state.activeNav = "catalog";
      }
      saveState();
      renderNavigation();
      renderCatalog();
    });
    clearSearchBtn.addEventListener("click", () => {
      state.search = "";
      searchInput.value = "";
      clearSearchBtn.classList.add("hidden");
      saveState();
      renderCatalog();
    });

    document.querySelectorAll("#genderChips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.gender = chip.dataset.gender;
        saveState();
        renderCatalog();
      });
    });
    document.getElementById("sizeFilter").addEventListener("change", (e) => {
      state.size = e.target.value;
      saveState();
      renderCatalog();
    });
    document.getElementById("sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      saveState();
      renderCatalog();
    });
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      state.search = "";
      state.gender = "all";
      state.category = "all";
      state.size = "all";
      state.sort = "popular";
      searchInput.value = "";
      saveState();
      renderCatalog();
    });

    document.getElementById("addAllWishlistBtn").addEventListener("click", () => {
      if (state.wishlist.length === 0) return;
      state.wishlist.forEach((id) => addToCart(id));
      state.activeNav = "cart";
      saveState();
      renderAll();
    });

    document.getElementById("editAddressBtn").addEventListener("click", () => {
      document.getElementById("addressEditBox").classList.toggle("hidden");
    });
    document.getElementById("saveAddressBtn").addEventListener("click", () => {
      const val = document.getElementById("addressInput").value.trim();
      if (val) {
        state.address = val;
        saveState();
        renderCart();
        document.getElementById("addressEditBox").classList.add("hidden");
        showToast("Жеткізу мекенжайы сақталды");
      }
    });

    document.getElementById("applyPromoBtn").addEventListener("click", () => {
      state.promoCode = document.getElementById("promoInput").value.trim().toUpperCase();
      saveState();
      renderCart();
    });

    document.getElementById("checkoutOpenBtn").addEventListener("click", () => {
      const { total } = calculateCartTotals();
      document.getElementById("checkoutAddressPreview").textContent = state.address;
      document.getElementById("checkoutTotalPreview").textContent = formatKzt(total);
      document.getElementById("checkoutModal").classList.remove("hidden");
    });

    document.getElementById("closeCheckoutModal").addEventListener("click", () => {
      document.getElementById("checkoutModal").classList.add("hidden");
    });

    document.getElementById("confirmOrderBtn").addEventListener("click", () => {
      const { total } = calculateCartTotals();
      const payMethod = document.querySelector('input[name="payMethod"]:checked').value;
      const itemsCount = state.cart.reduce((s, i) => s + i.qty, 0);
      const newOrder = {
        id: `SHP-${Math.floor(10000 + Math.random() * 89999)}`,
        date: new Date().toLocaleDateString("kk-KZ"),
        status: "shipping",
        statusLabel: "Жолда",
        itemsCount,
        total,
        payment: payMethod,
      };
      state.orders.unshift(newOrder);
      state.cart = [];
      state.promoCode = "";
      state.activeNav = "profile";
      saveState();
      document.getElementById("checkoutModal").classList.add("hidden");
      renderAll();
      showToast(`Тапсырыс ${newOrder.id} сәтті рәсімделді!`);
    });

    document.querySelectorAll("#orderStatusTabs .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.orderStatusFilter = chip.dataset.orderStatus;
        saveState();
        renderProfile();
      });
    });

    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      state = { ...structuredClone(defaultState), started: true };
      saveState();
      renderAll();
      showToast("Демо деректер қалпына келтірілді");
    });

    // Global delegated clicks for product cards, cart rows, and vouchers
    document.addEventListener("click", (e) => {
      const openEl = e.target.closest("[data-open-id]");
      if (openEl && !e.target.closest("[data-wish-id]")) {
        openProductModal(Number(openEl.dataset.openId));
        return;
      }
      const wishEl = e.target.closest("[data-wish-id]");
      if (wishEl) {
        toggleWishlist(Number(wishEl.dataset.wishId));
        return;
      }
      const addEl = e.target.closest("[data-quick-add]");
      if (addEl) {
        addToCart(Number(addEl.dataset.quickAdd));
        return;
      }
      const incEl = e.target.closest("[data-cart-inc]");
      if (incEl) {
        state.cart[Number(incEl.dataset.cartInc)].qty += 1;
        saveState();
        renderAll();
        return;
      }
      const decEl = e.target.closest("[data-cart-dec]");
      if (decEl) {
        const idx = Number(decEl.dataset.cartDec);
        if (state.cart[idx].qty > 1) {
          state.cart[idx].qty -= 1;
        } else {
          state.cart.splice(idx, 1);
        }
        saveState();
        renderAll();
        return;
      }
      const remEl = e.target.closest("[data-cart-remove]");
      if (remEl) {
        state.cart.splice(Number(remEl.dataset.cartRemove), 1);
        saveState();
        renderAll();
        return;
      }
      const voucherEl = e.target.closest("[data-use-voucher]");
      if (voucherEl) {
        state.promoCode = voucherEl.dataset.useVoucher;
        state.activeNav = "cart";
        saveState();
        renderAll();
        showToast(`${state.promoCode} промокоды себетке қолданылды`);
      }
    });

    document.getElementById("closeProductModal").addEventListener("click", () => {
      document.getElementById("productModal").classList.add("hidden");
    });
    document.getElementById("modalWishlistBtn").addEventListener("click", () => {
      if (activeProductId) {
        toggleWishlist(activeProductId);
        openProductModal(activeProductId);
      }
    });
    document.getElementById("modalAddCartBtn").addEventListener("click", () => {
      if (activeProductId) {
        addToCart(activeProductId, modalColor, modalSize);
        document.getElementById("productModal").classList.add("hidden");
      }
    });
    document.getElementById("modalBuyNowBtn").addEventListener("click", () => {
      if (activeProductId) {
        addToCart(activeProductId, modalColor, modalSize);
        state.activeNav = "cart";
        saveState();
        document.getElementById("productModal").classList.add("hidden");
        renderAll();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (state.started) {
      document.getElementById("welcomeScreen").classList.add("hidden");
      document.getElementById("mainApp").classList.remove("hidden");
    }
    bindEvents();
    renderAll();
    startCountdown();
  });
})();

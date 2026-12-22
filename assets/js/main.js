const API_URL = "https://fakestoreapi.com/products?limit=8";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const THEME_STORAGE_KEY = "techshop_theme";
const DRAFT_ORDER_KEY = "techshop_order_draft";

let globalStoreProducts = [];
let cart = loadCartFromStorage();
let favoriteProductIds = loadFavoritesFromStorage();

const container =
  document.querySelector(".product-grid") || document.querySelector(".products-grid");
const searchInput = document.getElementById("searchInput");
const searchResultCount = document.getElementById("searchResultCount");
const favoritesZone = document.getElementById("favoritesZone");
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartTotalSum = document.getElementById("cartTotalSum");
const orderForm = document.getElementById("checkoutOrderForm");
const themeToggleBtn = document.getElementById("themeToggleBtn");

const priceFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// --- Тема оформлення (localStorage + системні налаштування) ---
function applyTheme(themeName) {
  const isDark = themeName === "dark";
  document.documentElement.classList.toggle("dark-theme", isDark);
  document.body.classList.toggle("dark-theme", isDark);

  const themeIcon = themeToggleBtn?.querySelector(".theme-icon");
  const themeText = themeToggleBtn?.querySelector(".theme-text");

  if (themeIcon) themeIcon.textContent = isDark ? "☀️" : "🌙";
  if (themeText) themeText.textContent = isDark ? "Світла тема" : "Темна тема";
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
    return;
  }

  const prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("dark-theme") ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Помилка збереження теми:", error);
    }
  });
}

initTheme();

// --- Завантаження товарів ---
async function fetchProducts() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    throw error;
  }
}

// --- Кошик (localStorage) ---
function loadCartFromStorage() {
  const rawData = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawData) return [];

  try {
    const parsedCart = JSON.parse(rawData);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    console.error("Помилка парсингу кошика з localStorage:", error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Помилка збереження кошика у Web Storage:", error);
  }
}

function clearCart() {
  cart = [];
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartSummary();
  renderCartItems();
}

// --- Обране / Favorites (localStorage) ---
function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!rawData) return [];
    const parsed = JSON.parse(rawData);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((entry) => (typeof entry === "object" && entry !== null ? Number(entry.id) : Number(entry))).filter(Boolean);
  } catch (error) {
    console.error("Помилка завантаження Favorites:", error);
    return [];
  }
}

function saveFavoritesToStorage() {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
  } catch (error) {
    console.error("Помилка збереження Favorites:", error);
  }
}

function renderFavoritesZone() {
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = '<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>';
    return;
  }

  const favoriteItems = globalStoreProducts.filter((product) =>
    favoriteProductIds.includes(Number(product.id))
  );

  const chipsHtml =
    favoriteItems.length > 0
      ? favoriteItems
          .map(
            (item) => `
              <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                ${String(item.title).slice(0, 22)}${item.title.length > 22 ? "..." : ""}
                <button type="button" class="btn-remove-fav" data-id="${item.id}" style="border:none; background:none; cursor:pointer; color:#dc2626; font-weight:700;">&times;</button>
              </span>
            `
          )
          .join("")
      : favoriteProductIds
          .map(
            (id) => `
              <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                Товар #${id}
                <button type="button" class="btn-remove-fav" data-id="${id}" style="border:none; background:none; cursor:pointer; color:#dc2626; font-weight:700;">&times;</button>
              </span>
            `
          )
          .join("");

  favoritesZone.innerHTML = `
    <p class="empty-fav">Перетягніть сюди товари в Улюблене</p>
    <h4>Обрані товари (${favoriteProductIds.length}):</h4>
    <div class="fav-chips" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;">${chipsHtml}</div>
  `;
}

// --- Чернетка форми замовлення (sessionStorage) ---
function saveOrderFormDraft() {
  if (!orderForm) return;

  const draftData = {
    clientName: document.getElementById("clientName")?.value || "",
    clientPhone: document.getElementById("clientPhone")?.value || "",
    clientEmail: document.getElementById("clientEmail")?.value || "",
    orderPromo: document.getElementById("orderPromo")?.value || "",
  };

  try {
    sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
  } catch (error) {
    console.error("Помилка збереження чернетки замовлення:", error);
  }
}

function restoreOrderFormDraft() {
  const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!rawDraft || !orderForm) return;

  try {
    const draft = JSON.parse(rawDraft);
    const nameEl = document.getElementById("clientName");
    const phoneEl = document.getElementById("clientPhone");
    const emailEl = document.getElementById("clientEmail");
    const promoEl = document.getElementById("orderPromo");

    if (nameEl && draft.clientName) nameEl.value = draft.clientName;
    if (phoneEl && draft.clientPhone) phoneEl.value = draft.clientPhone;
    if (emailEl && draft.clientEmail) emailEl.value = draft.clientEmail;
    if (promoEl && draft.orderPromo) promoEl.value = draft.orderPromo;
  } catch (error) {
    console.error("Помилка відновлення чернетки замовлення:", error);
  }
}

// --- Рендеринг каталогу та кошика ---
function renderProducts(productsToDisplay, targetElement = container) {
  if (!targetElement) return;

  if (!productsToDisplay || productsToDisplay.length === 0) {
    targetElement.innerHTML = '<p class="no-products">Товарів не знайдено</p>';
    return;
  }

  const htmlString = productsToDisplay
    .map((product) => {
      const altText = String(product.title).replace(/"/g, "&quot;");
      return `
        <article class="product-card" draggable="true" data-id="${product.id}" data-category="${product.category}">
          <img src="${product.image}" alt="${altText}" draggable="false">
          <h3>${product.title}</h3>
          <p>${product.description}</p>
          <p class="price">$${priceFormatter.format(product.price)}</p>
          <button type="button" class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `;
    })
    .join("");

  targetElement.innerHTML = htmlString;
}

function addToCart(productId) {
  const product = globalStoreProducts.find((item) => item.id === Number(productId));
  if (!product) return;

  const existingCartItem = cart.find((item) => item.id === product.id);
  if (existingCartItem) {
    existingCartItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      image: product.image,
      alt: product.title,
      quantity: 1,
    });
  }

  saveCartToStorage();
  updateCartSummary();
  renderCartItems();
}

function changeCartQuantity(productId, delta) {
  const itemIndex = cart.findIndex((item) => item.id === Number(productId));
  if (itemIndex === -1) return;

  cart[itemIndex].quantity += delta;
  if (cart[itemIndex].quantity <= 0) {
    cart.splice(itemIndex, 1);
  }

  saveCartToStorage();
  updateCartSummary();
  renderCartItems();
}

function removeFromCart(productId) {
  cart = cart.filter((entry) => entry.id !== Number(productId));
  saveCartToStorage();
  updateCartSummary();
  renderCartItems();
}

function calculateTotal() {
  return cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0);
}

function updateCartSummary() {
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotalSum = calculateTotal();

  const cartBadge =
    document.querySelector(".cart-counter") ||
    document.getElementById("num") ||
    document.getElementById("cartCountBadge");
  const cartPriceElement =
    document.getElementById("total") || document.getElementById("cartTotalPrice");

  if (cartBadge) cartBadge.textContent = totalItems;
  if (cartPriceElement) cartPriceElement.textContent = `$${priceFormatter.format(subtotalSum)}`;
  if (cartTotalSum) cartTotalSum.textContent = `$${priceFormatter.format(subtotalSum)}`;

  return subtotalSum;
}

function renderCartItems() {
  updateCartSummary();
  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Кошик порожній.</p>";
    return;
  }

  cartItemsContainer.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-item" data-id="${item.id}">
          <img src="${item.image}" alt="${item.alt || item.title}">
          <div>
            <div class="cart-item-title">${item.title}</div>
            <div class="cart-item-price">$${priceFormatter.format(item.price)} × ${item.quantity}</div>
          </div>
          <div class="cart-item-controls">
            <button type="button" class="qty-btn" data-action="dec" data-id="${item.id}" aria-label="Зменшити кількість">−</button>
            <span>${item.quantity}</span>
            <button type="button" class="qty-btn" data-action="inc" data-id="${item.id}" aria-label="Збільшити кількість">+</button>
            <button type="button" class="remove-btn" data-action="remove" data-id="${item.id}" aria-label="Видалити товар">&times;</button>
          </div>
        </div>
      `
    )
    .join("");
}

function updateUI() {
  const subtotal = updateCartSummary();
  renderCartItems();
  renderFavoritesZone();

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", subtotal, "$");
}

function openCartModal(event) {
  if (event) event.preventDefault();
  if (!cartOverlay) return;

  cartOverlay.classList.remove("hidden");
  renderCartItems();
}

function closeCartModal() {
  if (!cartOverlay) return;
  cartOverlay.classList.add("hidden");
}

// --- Валідація та оформлення замовлення ---
function validateCheckoutForm(name, phone, email) {
  let isValid = true;

  const nameError = document.getElementById("nameError");
  const phoneError = document.getElementById("phoneError");
  const emailError = document.getElementById("emailError");

  if (nameError) nameError.textContent = "";
  if (phoneError) phoneError.textContent = "";
  if (emailError) emailError.textContent = "";

  const words = name.split(" ").filter(Boolean);
  if (words.length < 2 || name.length < 5) {
    if (nameError) {
      nameError.textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    }
    isValid = false;
  }

  const phonePattern = /^\+?380\d{9}$/;
  if (!phonePattern.test(phone)) {
    if (phoneError) {
      phoneError.textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    }
    isValid = false;
  }

  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailPattern.test(email)) {
    if (emailError) {
      emailError.textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    }
    isValid = false;
  }

  return isValid;
}

function completeCheckoutProcess(name, phone, email, promo) {
  if (cart.length === 0) {
    alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
    return;
  }

  const subtotal = calculateTotal();
  const discountPercent = promo === "SALE10" ? 10 : 0;
  const discountAmount = Number((subtotal * (discountPercent / 100)).toFixed(2));
  const finalAmount = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));

  const orderData = {
    customer: { name, phone, email },
    items: cart.map((item) => ({
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      price: Number(item.price),
      cost: Number((Number(item.price) * item.quantity).toFixed(2)),
    })),
    promoCode: promo || null,
    discountAmount,
    totalToPay: finalAmount,
    createdAt: new Date().toISOString(),
  };

  console.log("Замовлення сформовано (JSON Payload):", orderData);
  alert(`Дякуємо, ${name}! Замовлення на суму $${priceFormatter.format(finalAmount)} успішно прийнято.`);

  clearCart();
  sessionStorage.removeItem(DRAFT_ORDER_KEY);
  if (orderForm) orderForm.reset();
  closeCartModal();
}

// --- Ініціалізація та події ---
async function initShop() {
  const loader = document.getElementById("loader");

  if (loader) loader.classList.remove("hidden");
  if (container) container.innerHTML = "";

  try {
    const data = await fetchProducts();
    globalStoreProducts = Array.isArray(data) ? data : [];

    if (loader) loader.classList.add("hidden");
    renderProducts(globalStoreProducts, container);
    updateUI();
  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) {
      container.innerHTML = `<p class="error">Помилка мережі: ${error.message}</p>`;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartSummary();
  renderFavoritesZone();
  restoreOrderFormDraft();
});

if (searchInput) {
  searchInput.addEventListener("input", (event) => {
    const searchQuery = event.target.value.trim().toLowerCase();
    const matchedProducts = globalStoreProducts.filter((product) =>
      String(product.title).toLowerCase().includes(searchQuery)
    );

    if (searchResultCount) {
      searchResultCount.textContent =
        searchQuery.length > 0 ? `Знайдено товарів: ${matchedProducts.length}` : "";
    }

    renderProducts(matchedProducts, container);
  });
}

if (container) {
  container.addEventListener("click", (event) => {
    const buyButton = event.target.closest(".btn-buy");
    if (!buyButton) return;
    addToCart(Number(buyButton.dataset.id));
  });

  container.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".product-card");
    if (!card) return;
    event.dataTransfer.setData("text/plain", card.dataset.id);
    event.dataTransfer.effectAllowed = "copy";
    card.classList.add("dragging");
  });

  container.addEventListener("dragend", (event) => {
    const card = event.target.closest(".product-card");
    if (!card) return;
    card.classList.remove("dragging");
  });
}

if (favoritesZone) {
  favoritesZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    favoritesZone.classList.add("drag-over");
  });

  favoritesZone.addEventListener("dragleave", (event) => {
    if (!favoritesZone.contains(event.relatedTarget)) {
      favoritesZone.classList.remove("drag-over");
    }
  });

  favoritesZone.addEventListener("drop", (event) => {
    event.preventDefault();
    favoritesZone.classList.remove("drag-over");

    const productId = Number(event.dataTransfer.getData("text/plain"));
    if (productId && !favoriteProductIds.includes(productId)) {
      favoriteProductIds.push(productId);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });

  favoritesZone.addEventListener("click", (event) => {
    const removeBtn = event.target.closest(".btn-remove-fav");
    if (!removeBtn) return;

    const idToRemove = Number(removeBtn.dataset.id);
    favoriteProductIds = favoriteProductIds.filter((id) => id !== idToRemove);
    saveFavoritesToStorage();
    renderFavoritesZone();
  });
}

if (cartButton) cartButton.addEventListener("click", openCartModal);
if (closeBtn) closeBtn.addEventListener("click", closeCartModal);

if (cartOverlay) {
  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) closeCartModal();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cartOverlay && !cartOverlay.classList.contains("hidden")) {
    closeCartModal();
  }
});

if (cartItemsContainer) {
  cartItemsContainer.addEventListener("click", (event) => {
    const actionBtn = event.target.closest("[data-action]");
    if (!actionBtn) return;

    const productId = Number(actionBtn.dataset.id);
    const action = actionBtn.dataset.action;

    if (action === "inc") changeCartQuantity(productId, 1);
    if (action === "dec") changeCartQuantity(productId, -1);
    if (action === "remove") removeFromCart(productId);
  });
}

if (orderForm) {
  orderForm.addEventListener("input", saveOrderFormDraft);

  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(orderForm);
    const cleanName = String(formData.get("clientName") || "").trim().replace(/\s+/g, " ");
    const cleanPhone = String(formData.get("clientPhone") || "").replaceAll(/[\s()-]/g, "");
    const cleanEmail = String(formData.get("clientEmail") || "").trim().toLowerCase();
    const cleanPromo = String(formData.get("orderPromo") || "").trim().toUpperCase();

    if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) return;
    completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
  });
}

window.addEventListener("storage", (event) => {
  if (event.key === CART_STORAGE_KEY) {
    cart = loadCartFromStorage();
    updateCartSummary();
    renderCartItems();
  }

  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || "light");
  }

  if (event.key === FAVORITES_STORAGE_KEY) {
    favoriteProductIds = loadFavoritesFromStorage();
    renderFavoritesZone();
  }
});

initShop();
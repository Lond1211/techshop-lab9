const API_URL = "https://fakestoreapi.com/products";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const THEME_STORAGE_KEY = "techshop_theme";
const DRAFT_ORDER_KEY = "techshop_order_draft";

// ===================== ЛР №17: стан каталогу =====================
const CATALOG_DEFAULTS = Object.freeze({
  q: "",
  category: "all",
  sort: "default",
  page: 1,
  perPage: 6,
  minPrice: null,
  maxPrice: null,
});

const ALLOWED_SORTS = ["default", "price_asc", "price_desc", "title_asc", "rating_desc"];
const ALLOWED_PER_PAGE = [4, 6, 8, 12];
const MAX_QUERY_LENGTH = 50;

let catalogState = { ...CATALOG_DEFAULTS };
let globalStoreProducts = [];
let cart = loadCartFromStorage();
let favoriteProductIds = loadFavoritesFromStorage();
let lastGeneratedDTO = null;

// ===================== ЛР №18: сервіс замовлень =====================
const orderService =
  typeof OrderProcessingService === "function" ? new OrderProcessingService() : null;

const container =
  document.querySelector(".product-grid") || document.querySelector(".products-grid");
const searchInput = document.getElementById("searchInput");
const searchResultCount = document.getElementById("searchResultCount");
const categorySelect = document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const minPriceInput = document.getElementById("minPriceInput");
const maxPriceInput = document.getElementById("maxPriceInput");
const perPageSelect = document.getElementById("perPageSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const shareLinkBtn = document.getElementById("shareLinkBtn");
const paginationContainer = document.getElementById("pagination");
const catalogInfo = document.getElementById("catalogInfo");

const favoritesZone = document.getElementById("favoritesZone");
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartTotalSum = document.getElementById("cartTotalSum");
const orderForm = document.getElementById("checkoutOrderForm");
const dtoPreviewOutput = document.getElementById("dtoPreviewOutput");
const copyDtoBtn = document.getElementById("copyDtoBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");

const priceFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// --- Тема оформлення (ЛР №16) ---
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

// --- Завантаження даних ---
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

// --- Web Storage: кошик, обране, чернетка ---
function loadCartFromStorage() {
  const rawData = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawData) return [];
  try {
    const parsed = JSON.parse(rawData);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Помилка збереження кошика:", error);
  }
}

function clearCart() {
  cart = [];
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartSummary();
  renderCartItems();
}

function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!rawData) return [];
    const parsed = JSON.parse(rawData);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) =>
        typeof entry === "object" && entry !== null ? Number(entry.id) : Number(entry)
      )
      .filter(Boolean);
  } catch {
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

function saveOrderFormDraft() {
  if (!orderForm) return;
  const draftData = {
    clientName: document.getElementById("clientName")?.value || "",
    clientPhone: document.getElementById("clientPhone")?.value || "",
    clientEmail: document.getElementById("clientEmail")?.value || "",
    orderPromo: document.getElementById("orderPromo")?.value || "",
    deliveryCity: document.getElementById("deliveryCity")?.value || "",
    deliveryBranch: document.getElementById("deliveryBranch")?.value || "",
    paymentType: document.getElementById("paymentType")?.value || "card_online",
    orderComment: document.getElementById("orderComment")?.value || "",
  };
  try {
    sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
  } catch (error) {
    console.error("Помилка збереження чернетки:", error);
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
    const cityEl = document.getElementById("deliveryCity");
    const branchEl = document.getElementById("deliveryBranch");
    const paymentEl = document.getElementById("paymentType");
    const commentEl = document.getElementById("orderComment");

    if (nameEl && draft.clientName) nameEl.value = draft.clientName;
    if (phoneEl && draft.clientPhone) phoneEl.value = draft.clientPhone;
    if (emailEl && draft.clientEmail) emailEl.value = draft.clientEmail;
    if (promoEl && draft.orderPromo) promoEl.value = draft.orderPromo;
    if (cityEl && draft.deliveryCity) cityEl.value = draft.deliveryCity;
    if (branchEl && draft.deliveryBranch) branchEl.value = draft.deliveryBranch;
    if (paymentEl && draft.paymentType) paymentEl.value = draft.paymentType;
    if (commentEl && draft.orderComment) commentEl.value = draft.orderComment;
  } catch (error) {
    console.error("Помилка відновлення чернетки:", error);
  }
}

// --- ЛР №17: URLSearchParams & History API ---
function parsePriceParam(rawValue) {
  if (rawValue === null || rawValue.trim() === "") return null;
  const num = Number(rawValue);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function readStateFromURL() {
  const params = new URLSearchParams(window.location.search);

  const q = (params.get("q") || "").trim().slice(0, MAX_QUERY_LENGTH);
  const category = params.get("category") || CATALOG_DEFAULTS.category;

  const rawSort = params.get("sort");
  const sort = ALLOWED_SORTS.includes(rawSort) ? rawSort : CATALOG_DEFAULTS.sort;

  const rawPage = Number.parseInt(params.get("page"), 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : CATALOG_DEFAULTS.page;

  const rawPerPage = Number.parseInt(params.get("perPage"), 10);
  const perPage = ALLOWED_PER_PAGE.includes(rawPerPage)
    ? rawPerPage
    : CATALOG_DEFAULTS.perPage;

  let minPrice = parsePriceParam(params.get("minPrice"));
  let maxPrice = parsePriceParam(params.get("maxPrice"));
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  return { q, category, sort, page, perPage, minPrice, maxPrice };
}

function getAvailableCategories(products) {
  return [...new Set(products.map((product) => product.category))];
}

function validateCategory(category) {
  const categories = getAvailableCategories(globalStoreProducts);
  return categories.includes(category) ? category : CATALOG_DEFAULTS.category;
}

function buildCatalogURL(state) {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();

  if (state.q) params.set("q", state.q);
  if (state.category !== CATALOG_DEFAULTS.category) params.set("category", state.category);
  if (state.sort !== CATALOG_DEFAULTS.sort) params.set("sort", state.sort);
  if (state.page !== CATALOG_DEFAULTS.page) params.set("page", String(state.page));
  if (state.perPage !== CATALOG_DEFAULTS.perPage) params.set("perPage", String(state.perPage));
  if (state.minPrice !== null) params.set("minPrice", String(state.minPrice));
  if (state.maxPrice !== null) params.set("maxPrice", String(state.maxPrice));

  url.search = params.toString();
  return url;
}

function syncURL(mode = "push") {
  const newURL = buildCatalogURL(catalogState);
  if (newURL.href === window.location.href) return;

  const stateSnapshot = { ...catalogState };
  if (mode === "replace") {
    history.replaceState(stateSnapshot, "", newURL);
  } else {
    history.pushState(stateSnapshot, "", newURL);
  }
}

// --- ЛР №17: конвеєр обробки ---
function filterProducts(products, { q, category, minPrice, maxPrice }) {
  const normalizedQuery = q.toLowerCase();

  return products.filter((product) => {
    const matchesQuery = String(product.title).toLowerCase().includes(normalizedQuery);
    const matchesCategory = category === "all" || product.category === category;
    const price = Number(product.price);
    const matchesMin = minPrice === null || price >= minPrice;
    const matchesMax = maxPrice === null || price <= maxPrice;
    return matchesQuery && matchesCategory && matchesMin && matchesMax;
  });
}

function sortProducts(products, sort) {
  const sorted = [...products];

  switch (sort) {
    case "price_asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price_desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "title_asc":
      return sorted.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    case "rating_desc":
      return sorted.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
    default:
      return sorted;
  }
}

function paginateProducts(products, page, perPage) {
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const startIndex = (currentPage - 1) * perPage;
  const endIndex = startIndex + perPage;

  return {
    items: products.slice(startIndex, endIndex),
    totalItems,
    totalPages,
    currentPage,
    startIndex,
  };
}

function renderCatalogInfo(totalItems, startIndex, shownCount) {
  if (!catalogInfo) return;

  if (totalItems === 0) {
    catalogInfo.textContent = catalogState.q
      ? `За запитом «${catalogState.q}» нічого не знайдено`
      : "У цій категорії або діапазоні цін поки немає товарів";
    return;
  }

  const from = startIndex + 1;
  const to = startIndex + shownCount;
  catalogInfo.textContent = `Показано ${from}–${to} з ${totalItems} товарів`;
}

function renderPagination(currentPage, totalPages) {
  if (!paginationContainer) return;

  if (totalPages <= 1) {
    paginationContainer.innerHTML = "";
    return;
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  paginationContainer.innerHTML = `
    <button type="button" class="page-btn" data-page="${currentPage - 1}"
      ${currentPage === 1 ? "disabled" : ""} aria-label="Попередня сторінка">‹</button>

    ${pageNumbers
      .map(
        (number) => `
          <button type="button" class="page-btn ${number === currentPage ? "is-active" : ""}"
            data-page="${number}"
            ${number === currentPage ? 'aria-current="page"' : ""}>${number}</button>
        `
      )
      .join("")}

    <button type="button" class="page-btn" data-page="${currentPage + 1}"
      ${currentPage === totalPages ? "disabled" : ""} aria-label="Наступна сторінка">›</button>
  `;
}

function updateCatalog(historyMode = null) {
  const filtered = filterProducts(globalStoreProducts, catalogState);
  const sorted = sortProducts(filtered, catalogState.sort);
  const { items, totalItems, totalPages, currentPage, startIndex } = paginateProducts(
    sorted,
    catalogState.page,
    catalogState.perPage
  );

  if (currentPage !== catalogState.page) {
    catalogState.page = currentPage;
    historyMode = historyMode || "replace";
  }

  if (searchResultCount) {
    searchResultCount.textContent =
      catalogState.q.length > 0 ? `Знайдено товарів: ${totalItems}` : "";
  }

  renderProducts(items, container);
  renderPagination(currentPage, totalPages);
  renderCatalogInfo(totalItems, startIndex, items.length);

  if (historyMode) {
    syncURL(historyMode);
  }
}

function populateCategorySelect(products) {
  if (!categorySelect) return;

  const categories = getAvailableCategories(products);
  categorySelect.innerHTML = '<option value="all">Усі категорії</option>';

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    categorySelect.append(option);
  });
}

function applyStateToControls() {
  if (searchInput) searchInput.value = catalogState.q;
  if (categorySelect) categorySelect.value = catalogState.category;
  if (sortSelect) sortSelect.value = catalogState.sort;
  if (perPageSelect) perPageSelect.value = String(catalogState.perPage);
  if (minPriceInput) {
    minPriceInput.value = catalogState.minPrice !== null ? String(catalogState.minPrice) : "";
  }
  if (maxPriceInput) {
    maxPriceInput.value = catalogState.maxPrice !== null ? String(catalogState.maxPrice) : "";
  }
}

function debounce(callback, delay = 300) {
  let timerId = null;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}

// --- Рендеринг карток ---
function renderProducts(productsToDisplay, targetElement = container) {
  if (!targetElement) return;

  if (!productsToDisplay || productsToDisplay.length === 0) {
    targetElement.innerHTML = '<p class="no-products">Товарів не знайдено</p>';
    return;
  }

  const htmlString = productsToDisplay
    .map((product) => {
      const altText = String(product.title).replace(/"/g, "&quot;");
      const ratingText = product.rating?.rate
        ? `★ ${product.rating.rate} (${product.rating.count})`
        : "";
      return `
        <article class="product-card" draggable="true" data-id="${product.id}" data-category="${product.category}">
          <img src="${product.image}" alt="${altText}" draggable="false">
          <h3>${product.title}</h3>
          <p>${product.description}</p>
          ${ratingText ? `<p class="product-rating">${ratingText}</p>` : ""}
          <p class="price">$${priceFormatter.format(product.price)}</p>
          <button type="button" class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `;
    })
    .join("");

  targetElement.innerHTML = htmlString;
}

// --- ЛР №18: імутабельний кошик ---
function toCartItemSnapshot(product) {
  if (orderService && typeof orderService.sanitizeProductForCart === "function") {
    return orderService.sanitizeProductForCart(product);
  }
  const { description, rating, ...cleanFields } = product;
  return {
    ...cleanFields,
    price: Number(product.price),
    quantity: 1,
  };
}

function updateCartQuantityImmutable(currentCart, productId, delta) {
  return currentCart
    .map((item) =>
      item.id === Number(productId) ? { ...item, quantity: item.quantity + delta } : item
    )
    .filter((item) => item.quantity > 0);
}

function addToCart(productId) {
  const product = globalStoreProducts.find((item) => item.id === Number(productId));
  if (!product) return;

  const existing = cart.find((item) => item.id === product.id);
  cart = existing
    ? updateCartQuantityImmutable(cart, product.id, 1)
    : [...cart, toCartItemSnapshot(product)];

  saveCartToStorage();
  updateCartSummary();
  renderCartItems();
}

function changeCartQuantity(productId, delta) {
  cart = updateCartQuantityImmutable(cart, productId, delta);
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
    if (nameError) nameError.textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    isValid = false;
  }

  if (!/^\+?380\d{9}$/.test(phone)) {
    if (phoneError) phoneError.textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    isValid = false;
  }

  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
    if (emailError) emailError.textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    isValid = false;
  }

  return isValid;
}

// --- Ініціалізація та обробники ---
async function initShop() {
  const loader = document.getElementById("loader");
  if (loader) loader.classList.remove("hidden");
  if (container) container.innerHTML = "";

  try {
    const data = await fetchProducts();
    globalStoreProducts = Array.isArray(data) ? data : [];

    if (loader) loader.classList.add("hidden");

    populateCategorySelect(globalStoreProducts);
    catalogState = readStateFromURL();
    catalogState.category = validateCategory(catalogState.category);

    applyStateToControls();
    updateCatalog("replace");
    renderFavoritesZone();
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
  const handleSearch = debounce((value) => {
    catalogState.q = value.trim().slice(0, MAX_QUERY_LENGTH);
    catalogState.page = 1;
    updateCatalog("replace");
  }, 300);

  searchInput.addEventListener("input", (event) => handleSearch(event.target.value));
}

if (categorySelect) {
  categorySelect.addEventListener("change", (event) => {
    catalogState.category = event.target.value;
    catalogState.page = 1;
    updateCatalog("push");
  });
}

if (sortSelect) {
  sortSelect.addEventListener("change", (event) => {
    catalogState.sort = event.target.value;
    catalogState.page = 1;
    updateCatalog("push");
  });
}

if (perPageSelect) {
  perPageSelect.addEventListener("change", (event) => {
    const nextPerPage = Number.parseInt(event.target.value, 10);
    catalogState.perPage = ALLOWED_PER_PAGE.includes(nextPerPage)
      ? nextPerPage
      : CATALOG_DEFAULTS.perPage;
    catalogState.page = 1;
    updateCatalog("push");
  });
}

const handlePriceFilter = debounce(() => {
  let minPrice = parsePriceParam(minPriceInput?.value ?? "");
  let maxPrice = parsePriceParam(maxPriceInput?.value ?? "");
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }
  catalogState.minPrice = minPrice;
  catalogState.maxPrice = maxPrice;
  catalogState.page = 1;
  updateCatalog("push");
}, 350);

if (minPriceInput) minPriceInput.addEventListener("input", handlePriceFilter);
if (maxPriceInput) maxPriceInput.addEventListener("input", handlePriceFilter);

if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener("click", () => {
    catalogState = { ...CATALOG_DEFAULTS };
    applyStateToControls();
    updateCatalog("push");
  });
}

if (shareLinkBtn) {
  shareLinkBtn.addEventListener("click", async () => {
    const originalText = shareLinkBtn.textContent;
    try {
      await navigator.clipboard.writeText(window.location.href);
      shareLinkBtn.textContent = "✅ Скопійовано";
    } catch {
      window.prompt("Скопіюйте посилання вручну:", window.location.href);
    }
    setTimeout(() => {
      shareLinkBtn.textContent = originalText;
    }, 2000);
  });
}

if (copyDtoBtn) {
  copyDtoBtn.addEventListener("click", async () => {
    if (!lastGeneratedDTO) return;
    const formatted = JSON.stringify(lastGeneratedDTO, null, 2);
    const originalText = copyDtoBtn.textContent;
    try {
      await navigator.clipboard.writeText(formatted);
      copyDtoBtn.textContent = "✅ Скопійовано";
    } catch {
      window.prompt("Скопіюйте JSON DTO:", formatted);
    }
    setTimeout(() => {
      copyDtoBtn.textContent = originalText;
    }, 2000);
  });
}

if (paginationContainer) {
  paginationContainer.addEventListener("click", (event) => {
    const button = event.target.closest(".page-btn");
    if (!button || button.disabled) return;

    const targetPage = Number(button.dataset.page);
    if (targetPage === catalogState.page) return;

    catalogState.page = targetPage;
    updateCatalog("push");
    document.querySelector(".catalog-toolbar")?.scrollIntoView({ behavior: "smooth" });
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cartOverlay && !cartOverlay.classList.contains("hidden")) {
    closeCartModal();
    return;
  }

  const activeTag = document.activeElement?.tagName;
  if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
    return;
  }

  const filtered = filterProducts(globalStoreProducts, catalogState);
  const totalPages = Math.max(1, Math.ceil(filtered.length / catalogState.perPage));

  if (event.key === "ArrowLeft" && catalogState.page > 1) {
    catalogState.page -= 1;
    updateCatalog("push");
  } else if (event.key === "ArrowRight" && catalogState.page < totalPages) {
    catalogState.page += 1;
    updateCatalog("push");
  }
});

window.addEventListener("popstate", (event) => {
  console.log("popstate → history.state:", event.state);
  catalogState = readStateFromURL();
  catalogState.category = validateCategory(catalogState.category);
  applyStateToControls();
  updateCatalog();
});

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

    const rawFormObject = Object.fromEntries(new FormData(orderForm).entries());
    const cleanName = String(rawFormObject.clientName || "").trim().replace(/\s+/g, " ");
    const cleanPhone = String(rawFormObject.clientPhone || "").replaceAll(/[\s()-]/g, "");
    const cleanEmail = String(rawFormObject.clientEmail || "").trim().toLowerCase();

    if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) return;

    if (!orderService) {
      alert("Сервіс оформлення замовлень не ініціалізовано.");
      return;
    }

    try {
      const normalizedFormInput = {
        client_name: cleanName,
        client_phone: cleanPhone,
        client_email: cleanEmail,
        delivery_city: rawFormObject.delivery_city || "",
        delivery_branch: rawFormObject.delivery_branch || "",
        payment_type: rawFormObject.payment_type || "card_online",
        order_comment: rawFormObject.order_comment || "",
        promo_code: rawFormObject.orderPromo || "",
      };

      const orderDTO = orderService.buildOrderDTO(normalizedFormInput, cart);
      const requestConfig = orderService.prepareRequestPayload(orderDTO);
      const formattedJson = JSON.stringify(orderDTO, null, 2);

      lastGeneratedDTO = orderDTO;
      window.lastOrderDTO = orderDTO;

      console.log("ЛР №18 — Заморожений DTO:", orderDTO);
      console.log("ЛР №18 — Payload для fetch():", requestConfig);

      if (dtoPreviewOutput) {
        dtoPreviewOutput.textContent = formattedJson;
      }

      const mockServerResponse = {
        success: true,
        status: 201,
        data: {
          order_id: `ORD-${Date.now()}`,
          created_at: new Date().toISOString(),
        },
      };

      const parsedResponse = orderService.parseServerResponse(mockServerResponse);
      if (!parsedResponse.success) {
        alert(parsedResponse.error);
        return;
      }

      alert(parsedResponse.confirmationMessage);
      clearCart();
      sessionStorage.removeItem(DRAFT_ORDER_KEY);
      orderForm.reset();
      closeCartModal();
    } catch (error) {
      console.error("Помилка підготовки замовлення:", error.message);
      alert(error.message);
    }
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
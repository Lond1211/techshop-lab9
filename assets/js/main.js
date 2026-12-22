const API_URL = "https://fakestoreapi.com/products?limit=8";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";

let globalStoreProducts = [];
let cart = loadCart();
let favorites = loadFavorites();

const container =
  document.querySelector(".product-grid") || document.querySelector(".products-grid");
const favoritesZone = document.getElementById("favoritesZone");
const favoritesList = document.getElementById("favoritesList");
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartTotalSum = document.getElementById("cartTotalSum");

const priceFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

async function fetchProducts() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    const realProducts = await response.json();
    return realProducts;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    throw error;
  }
}

function loadStorageArray(key) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function loadCart() {
  return loadStorageArray(CART_STORAGE_KEY);
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ігноруємо помилки сховища
  }
}

function loadFavorites() {
  return loadStorageArray(FAVORITES_STORAGE_KEY);
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    // Ігноруємо помилки сховища
  }
}

function renderFavorites() {
  if (!favoritesList) return;

  if (favorites.length === 0) {
    favoritesList.innerHTML = "";
    return;
  }

  favoritesList.innerHTML = favorites
    .map((item) => `<div class="fav-item">Товар #${item.id} — ${item.title}</div>`)
    .join("");
}

function renderProducts(items, targetElement) {
  if (!targetElement) return;

  const htmlString = items
    .map((product) => {
      const altText = String(product.title).replace(/"/g, "&quot;");
      return `
        <article class="product-card" draggable="true" data-id="${product.id}" data-category="${product.category}">
          <img src="${product.image}" alt="${altText}">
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

function addToCart(product) {
  if (!product) return;

  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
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

  saveCart();
  updateUI();
}

function changeQuantity(productId, delta) {
  const item = cart.find((entry) => entry.id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter((entry) => entry.id !== productId);
  }

  saveCart();
  updateUI();
}

function removeFromCart(productId) {
  cart = cart.filter((entry) => entry.id !== productId);
  saveCart();
  updateUI();
}

function calculateTotal() {
  return cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0);
}

function renderCartItems() {
  const total = calculateTotal();

  if (cartTotalSum) {
    cartTotalSum.textContent = `$${priceFormatter.format(total)}`;
  }

  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Кошик порожній.</p>";
    return;
  }

  cartItemsContainer.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-item" data-id="${item.id}">
          <img src="${item.image}" alt="${item.alt}">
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
  const cartCounter = document.querySelector(".cart-counter");
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

  renderCartItems();
  renderFavorites();

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal(), "$");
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

if (container) {
  container.addEventListener("click", (event) => {
    const buyButton = event.target.closest(".btn-buy");
    if (!buyButton) return;

    const productId = Number(buyButton.dataset.id);
    const selectedProduct = globalStoreProducts.find((p) => p.id === productId);

    console.log("Клік по товару з ID:", productId);
    addToCart(selectedProduct);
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
    if (!productId) return;

    const product = globalStoreProducts.find((p) => p.id === productId);
    const exists = favorites.some((fav) => fav.id === productId);

    if (!exists) {
      favorites.push({
        id: productId,
        title: product ? product.title : `Товар #${productId}`,
      });
      saveFavorites();
      renderFavorites();
    }
  });
}

if (cartButton) {
  cartButton.addEventListener("click", openCartModal);
}

if (closeBtn) {
  closeBtn.addEventListener("click", closeCartModal);
}

if (cartOverlay) {
  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
      closeCartModal();
    }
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

    if (action === "inc") changeQuantity(productId, 1);
    if (action === "dec") changeQuantity(productId, -1);
    if (action === "remove") removeFromCart(productId);
  });
}

initShop();
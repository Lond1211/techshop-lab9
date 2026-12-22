const products = [
  {
    id: 1,
    title: "Смартфон X Pro",
    description: "Потужний процесор та чудова камера для твоїх фото.",
    price: 25000,
    category: "smartphones",
    image: "https://images.unsplash.com/photo-1727417084792-e8404868224e?q=80&w=1170&auto=format&fit=crop",
    alt: "Смартфон X Pro",
  },
  {
    id: 2,
    title: "Ноутбук MacBook Pro",
    description: "Ідеальне рішення для роботи та програмування.",
    price: 42000,
    category: "laptops",
    image: "https://images.unsplash.com/photo-1645027718556-912d8aee9684?q=80&w=1171&auto=format&fit=crop",
    alt: "Ноутбук DevBook",
  },
  {
    id: 3,
    title: "Навушники BassMax",
    description: "Бездротові навушники з активним шумозаглушенням.",
    price: 4500,
    category: "accessories",
    image: "https://images.unsplash.com/photo-1723961617032-ef69c454cb31?q=80&w=880&auto=format&fit=crop",
    alt: "Навушники BassMax",
  },
  {
    id: 4,
    title: "Смарт-годинник",
    description: "Твій персональний асистент на зап'ясті.",
    price: 8200,
    category: "accessories",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=500",
    alt: "Смарт-годинник",
  },
  {
    id: 5,
    title: "Ноутбук Ultrabook Air",
    description: "Легкий корпус та автономність на цілий робочий день.",
    price: 36500,
    category: "laptops",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1000&auto=format&fit=crop",
    alt: "Ноутбук Ultrabook Air",
  },
  {
    id: 6,
    title: "Смартфон Pixel Lite",
    description: "Плавний екран 120 Гц та швидка зарядка.",
    price: 19800,
    category: "smartphones",
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=1000&auto=format&fit=crop",
    alt: "Смартфон Pixel Lite",
  },
];

const CART_STORAGE_KEY = "techshop_cart";
let cart = loadCart();

const container =
  document.querySelector(".product-grid") || document.querySelector(".products-grid");
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartTotalSum = document.getElementById("cartTotalSum");
const priceFormatter = new Intl.NumberFormat("uk-UA");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchProducts(shouldFail = false) {
  await delay(1500);
  if (shouldFail) {
    throw new Error("Не вдалося підключитися до бази даних");
  }
  return products;
}

function loadCart() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ігноруємо помилки сховища
  }
}

function renderProducts(items, targetElement) {
  if (!targetElement) return;

  const htmlString = items
    .map(
      (product) => `
        <article class="product-card" data-category="${product.category}">
          <img src="${product.image}" alt="${product.alt}">
          <h3>${product.title}</h3>
          <p>${product.description}</p>
          <p class="price">${priceFormatter.format(product.price)} грн</p>
          <button type="button" class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");

  targetElement.innerHTML = htmlString;
}

function addToCart(product) {
  if (!product) return;

  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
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
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function renderCartItems() {
  const total = calculateTotal();

  if (cartTotalSum) {
    cartTotalSum.textContent = priceFormatter.format(total);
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
            <div class="cart-item-price">${priceFormatter.format(item.price)} грн × ${item.quantity}</div>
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

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal(), "грн");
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
    const data = await fetchProducts(false);
    if (loader) loader.classList.add("hidden");
    renderProducts(data, container);
    updateUI();
  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) {
      container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
    }
    console.error(error);
  }
}

if (container) {
  container.addEventListener("click", (event) => {
    const buyButton = event.target.closest(".btn-buy");
    if (!buyButton) return;

    const productId = Number(buyButton.dataset.id);
    const selectedProduct = products.find((p) => p.id === productId);

    addToCart(selectedProduct);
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
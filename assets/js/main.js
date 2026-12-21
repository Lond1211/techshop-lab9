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
  
  const container = document.querySelector(".product-grid");
  const priceFormatter = new Intl.NumberFormat("uk-UA");
  
  if (container) {
    const htmlString = products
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
  
    container.innerHTML = htmlString;
  }
  
  products.forEach((product) => {
    console.log(`#${product.id}: ${product.title} (${product.price} грн)`);
  });
import { formatPrice } from "./utils.js";

export function renderMenuCards(items) {
  const menuGrid = document.querySelector("#menu-grid");

  menuGrid.innerHTML = items.map((item) => {
    const { id, name, category, image, price, available } = item;

    return `
      <article class="menu-card">
        <img class="food-photo" src="${image}" alt="${name}" />

        <div class="card-details">
          <div class="card-top">
            <span class="category-tag">${category}</span>
            <span class="availability">
              ${available ? "Available now" : "Unavailable"}
            </span>
          </div>

          <h3>
              <a class="item-details-link" href="./details.html?id=${id}">
              ${name}
              </a>
          </h3>

          <div class="card-bottom">
            <span class="price">${formatPrice(price)}</span>

            <button
              class="add-order-button"
              type="button"
              data-id="${id}"
            >
              Order this
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

export function renderFilters(items, selectedCategory) {
  const filters = document.querySelector("#category-filters");

  const categories = [
    "All",
    ...new Set(items.map((item) => item.category))
  ];

  filters.innerHTML = categories.map((category) => `
    <button
      class="filter-button"
      type="button"
      data-category="${category}"
      aria-pressed="${category === selectedCategory}"
    >
      ${category}
    </button>
  `).join("");
}
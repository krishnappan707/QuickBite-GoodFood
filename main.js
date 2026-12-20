import { fetchMenu } from "./api.js";
import { renderMenuCards, renderFilters } from "./ui.js";
import { formatPrice, calculateTotal } from "./utils.js";

let menuItems = [];
let selectedCategory = "All";

const find = (selector) => document.querySelector(selector);
const searchInput = find("#menu-search");
const menuGrid = find("#menu-grid");
const filters = find("#category-filters");
const resultCount = find("#result-count");
const menuMessage = find("#menu-message");
const themeToggle = find("#theme-toggle");
const comboTable = find("#combo-table-body");
const foodSelect = find("#food-item");
const quantityInput = find("#quantity");
const bill = find("#estimated-bill");
const orderForm = find("#order-form");
const feedback = find("#order-feedback");
const recent = find("#recent-orders");
const empty = find("#recent-empty");
const priceSort = document.querySelector("#price-sort");

const combos = [
  { id: "desk-reset", name: "Desk Reset", itemIds: [1, 3], discount: 30 },
  { id: "green-room-lunch", name: "Green Room Lunch", itemIds: [2, 5], discount: 40 },
  { id: "full-plate-finish", name: "Full Plate Finish", itemIds: [6, 4], discount: 40 }
];

function showMenu() {
  const search = searchInput.value.trim().toLowerCase();

  const filtered = menuItems.filter(({ name, category }) => {
    const matchesCategory =
      selectedCategory === "All" ||
      category === selectedCategory;

    const matchesSearch =
      `${name} ${category}`.toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });

  let sorted = [...filtered];

  if (priceSort.value === "low") {
    sorted = [...filtered].sort((a, b) => a.price - b.price);
  } else if (priceSort.value === "high") {
    sorted = [...filtered].sort((a, b) => b.price - a.price);
  }

  renderMenuCards(sorted);
  renderFilters(menuItems, selectedCategory);

  resultCount.textContent = `${sorted.length} items`;
  menuMessage.textContent = sorted.length
    ? ""
    : "No matching items found.";
}

function comboDetails(combo) {
  const items = combo.itemIds.map((id) => menuItems.find((item) => item.id === id)).filter(Boolean);
  const regularPrice = items.reduce((sum, item) => sum + Number(item.price), 0);
  return {
    items,
    regularPrice,
    price: Math.max(0, regularPrice - combo.discount),
    available: items.length === combo.itemIds.length && items.every((item) => item.available)
  };
}

function renderCombos() {
  comboTable.innerHTML = combos.map((combo) => {
    const details = comboDetails(combo);
    const names = details.items.map((item) => item.name).join(" + ");
    return `<tr>
      <td>${combo.name}</td><td>${names}</td>
      <td>${formatPrice(details.regularPrice)}</td><td>${formatPrice(details.price)}</td>
      <td><button type="button" class="combo-order-button" data-combo="${combo.id}"
        ${details.available ? "" : "disabled"}>Choose pairing</button></td>
    </tr>`;
  }).join("");
}

function renderFoodOptions() {
  const items = menuItems.map(({ id, name, price, available }) =>
    `<option value="item:${id}" ${available ? "" : "disabled"}>${name} — ${formatPrice(price)}</option>`
  ).join("");
  const pairings = combos.map((combo) => {
    const { price, available } = comboDetails(combo);
    return `<option value="combo:${combo.id}" ${available ? "" : "disabled"}>${combo.name} — ${formatPrice(price)}</option>`;
  }).join("");
  foodSelect.innerHTML = `<option value="">Select an item or combo</option>
    <optgroup label="Menu items">${items}</optgroup>
    <optgroup label="House pairings">${pairings}</optgroup>`;
}

function getSelection() {
  const [kind, id] = foodSelect.value.split(":");
  if (kind === "item") {
    const item = menuItems.find((entry) => String(entry.id) === id);
    return item?.available ? item : null;
  }
  if (kind === "combo") {
    const combo = combos.find((entry) => entry.id === id);
    if (!combo) return null;
    const details = comboDetails(combo);
    return details.available ? { name: combo.name, price: details.price } : null;
  }
  return null;
}

function updateBill() {
  const selection = getSelection();
  const quantity = Number(quantityInput.value);
  bill.textContent = formatPrice(selection && quantity > 0 ? calculateTotal(selection.price, quantity) : 0);
}

function goToOrder(value) {
  foodSelect.value = value;
  updateBill();
  find("#order").scrollIntoView({ behavior: "smooth" });
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  selectedCategory = button.dataset.category;
  showMenu();
});
function debounce(callback, delay) {
  let timer;

  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delay);
  };
}

searchInput.addEventListener("input", debounce(showMenu, 300));
priceSort.addEventListener("change", showMenu);
menuGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (button) goToOrder(`item:${button.dataset.id}`);
});
comboTable.addEventListener("click", (event) => {
  const button = event.target.closest("[data-combo]");
  if (button) goToOrder(`combo:${button.dataset.combo}`);
});
foodSelect.addEventListener("change", updateBill);
quantityInput.addEventListener("input", updateBill);

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("quickbite-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

function loadOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem("quickbite-orders") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
let orders = loadOrders();

function renderOrders() {
  recent.replaceChildren();
  empty.hidden = orders.length > 0;
  [...orders].reverse().forEach((order) => {
    const card = document.createElement("article");
    card.className = "recent-order-card";
    const title = document.createElement("h3");
    title.textContent = `${order.customerName} ordered ${order.itemName} × ${order.quantity}`;
    const details = document.createElement("p");
    details.textContent = `${formatPrice(order.total)} · ${new Date(order.placedAt).toLocaleString()}`;
    card.append(title, details);
    recent.append(card);
  });
}

orderForm.addEventListener("submit", (event) => {
  const modal = document.querySelector("#confirm-modal");
const modalSummary = document.querySelector("#modal-summary");
const closeModal = document.querySelector("#close-modal");
const cancelOrder = document.querySelector("#cancel-order");
const confirmOrder = document.querySelector("#confirm-order");
const toast = document.querySelector("#toast");

let pendingOrder = null;
let toastTimer;

function showToast(message) {
  clearTimeout(toastTimer);

  toast.textContent = message;
  toast.hidden = false;

  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const selection = getSelection();
  const quantity = Number(quantityInput.value);
  const customerName = document
    .querySelector("#customer-name")
    .value.trim();

  if (
    !selection ||
    !customerName ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 99
  ) {
    feedback.textContent = "Please enter valid order details.";
    return;
  }

  const total = calculateTotal(selection.price, quantity);

  pendingOrder = {
    customerName,
    itemName: selection.name,
    quantity,
    total,
    placedAt: new Date().toISOString()
  };

  modalSummary.textContent =
    `${selection.name} × ${quantity} — ${formatPrice(total)}`;

  modal.showModal();
});

closeModal.addEventListener("click", () => {
  modal.close();
});

cancelOrder.addEventListener("click", () => {
  modal.close();
});

// Close when clicking outside the modal
modal.addEventListener("click", (event) => {
  const bounds = modal.getBoundingClientRect();

  const outside =
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom;

  if (event.target === modal && outside) {
    modal.close();
  }
});

// Escape also closes a native dialog
modal.addEventListener("close", () => {
  pendingOrder = null;
});

// Save only after confirmation
confirmOrder.addEventListener("click", () => {
  if (!pendingOrder) return;

  orders.push(pendingOrder);

  localStorage.setItem(
    "quickbite-orders",
    JSON.stringify(orders)
  );

  renderOrders();

  feedback.textContent =
    `Order confirmed! Total: ${formatPrice(pendingOrder.total)}`;

  modal.close();
  orderForm.reset();
  updateBill();
  showToast("Added to cart!");
});
});

find("#clear-orders").addEventListener("click", () => {
  orders = [];
  localStorage.removeItem("quickbite-orders");
  renderOrders();
  feedback.textContent = "Recent orders cleared.";
});

async function startApp() {
  setTheme(localStorage.getItem("quickbite-theme") === "dark" ? "dark" : "light");
  renderOrders();
  try {
    menuItems = await fetchMenu();
    showMenu();
    renderCombos();
    renderFoodOptions();
  } catch (error) {
    resultCount.textContent = "Menu unavailable";
    menuMessage.textContent = "Could not load the menu.";
    comboTable.textContent = "Could not load pairings.";
    foodSelect.innerHTML = '<option value="">Menu unavailable</option>';
    console.error(error);
  } finally {
    menuGrid.setAttribute("aria-busy", "false");
  }
}
startApp();

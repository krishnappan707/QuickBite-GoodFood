import { supabase } from "./supabaseClient.js";

const { data: { session } } = await supabase.auth.getSession();
if (!session) {
  window.location.href = "./login.html";
  throw new Error("Not logged in — redirecting.");
}
import {
  addToCart,
  removeFromCart,
  getCart,
  getCartTotal,
  getCartCustomer,
  setCartCustomer,
  clearCart,
  changeCartQuantity
} from "./cart.js";
import { fetchMenu } from "./api.js";
import { renderMenuCards, renderFilters } from "./ui.js";
import { formatPrice, calculateTotal } from "./utils.js";
import { saveOrder } from "./save-order.js";
import { requireSession } from "./auth.js";
import { logout } from "./auth.js";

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

find(".sign-out-button")?.addEventListener("click", logout);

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
    title.textContent = order.items
  ? `${order.customerName} ordered ${order.itemName}`
  : `${order.customerName} ordered ${order.itemName} × ${order.quantity}`;
    const details = document.createElement("p");
    details.textContent = `${formatPrice(order.total)} · ${new Date(order.placedAt).toLocaleString()}`;
    card.append(title, details);
    recent.append(card);
  });
}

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

function renderCart() {
  const list = find("#cart-list");
  list.replaceChildren();
  const items = getCart();
  find("#cart-customer").textContent = items.length ? (getCartCustomer() || "Name needed") : "—";
  find("#checkout-button").disabled = items.length === 0;
  find("#clear-cart").disabled = items.length === 0;

  items.forEach((item) => {
    const row = document.createElement("li");
    row.className = "cart-row";
    const label = document.createElement("span");
    label.textContent =
      `${item.name} × ${item.qty} — ${formatPrice(item.price * item.qty)} `;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "remove-cart-button";
    button.textContent = "Remove";
    button.setAttribute("aria-label", `Remove ${item.name} from cart`);
    button.dataset.key = item.key;
    button.dataset.action = "remove";

    const controls = document.createElement("div");
    controls.className = "cart-quantity-controls";
    for (const [action, symbol, disabled] of [
      ["decrease", "−", item.qty <= 1],
      ["increase", "+", item.qty >= 99]
    ]) {
      const control = document.createElement("button");
      control.type = "button";
      control.textContent = symbol;
      control.dataset.key = item.key;
      control.dataset.action = action;
      control.disabled = disabled;
      control.setAttribute("aria-label", `${action === "increase" ? "Increase" : "Decrease"} quantity of ${item.name}`);
      controls.append(control);
    }
    controls.append(button);

    row.append(label, controls);
    list.append(row);
  });

  if (items.length === 0) {
    const message = document.createElement("li");
    message.className = "cart-empty";
    message.textContent = "Your cart is empty. Add a food item to get started.";
    list.append(message);
  }

  find("#cart-total").textContent = formatPrice(getCartTotal());
}

function fieldError(input, errorId, message = "") {
  find(errorId).textContent = message;
  input.setAttribute("aria-invalid", String(Boolean(message)));
}

for (const [input, errorId] of [
  [find("#customer-name"), "#name-error"],
  [foodSelect, "#item-error"],
  [quantityInput, "#quantity-error"]
]) {
  input.addEventListener("input", () => fieldError(input, errorId));
  input.addEventListener("change", () => fieldError(input, errorId));
}

find("#add-to-cart").addEventListener("click", () => {
  const nameInput = find("#customer-name");
  const customerName = nameInput.value.trim();
  if (!customerName) {
    fieldError(nameInput, "#name-error", "Enter your name before adding to the cart.");
    nameInput.focus();
    return;
  }
  const item = getSelection();
  const qty = Number(quantityInput.value);

  if (!item || !Number.isInteger(qty) || qty < 1 || qty > 99) {
    fieldError(foodSelect, "#item-error", item ? "" : "Select a menu item or combo.");
    fieldError(quantityInput, "#quantity-error", Number.isInteger(qty) && qty >= 1 && qty <= 99 ? "" : "Enter a whole number from 1 to 99.");
    return;
  }

  setCartCustomer(customerName);
  if (!addToCart(foodSelect.value, item, qty)) {
    feedback.textContent = "A cart item can have at most 99 units.";
    return;
  }
  renderCart();
  feedback.textContent = "";
  showToast("Added to cart!");
});

find("#cart-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-key]");
  if (!button) return;

  const { key, action } = button.dataset;
  if (action === "remove") removeFromCart(key);
  else if (action === "increase" || action === "decrease") {
    changeCartQuantity(key, action === "increase" ? 1 : -1);
  } else return;
  renderCart();
  if (action !== "remove") {
    const controls = [...find("#cart-list").querySelectorAll("button[data-key]")];
    const sameItem = controls.filter((control) => control.dataset.key === key && !control.disabled);
    (sameItem.find((control) => control.dataset.action === action) || sameItem[0])?.focus();
  }
});

find("#clear-cart").addEventListener("click", () => {
  if (!getCart().length || !window.confirm("Clear all items from your cart?")) return;
  clearCart();
  renderCart();
  showToast("Cart cleared.");
});

find("#customer-name").value = getCartCustomer();
find("#customer-name").addEventListener("input", (event) => {
  if (getCart().length) {
    setCartCustomer(event.target.value.trim());
    renderCart();
  }
});
renderCart();

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const items = getCart();
  const customerName = getCartCustomer();

  if (!customerName || items.length === 0) {
    if (!customerName) {
      const nameInput = find("#customer-name");
      fieldError(nameInput, "#name-error", "Enter your name to place the order.");
      nameInput.focus();
    }
    if (!items.length) feedback.textContent = "Add at least one item to your cart.";
    return;
  }

  const total = getCartTotal();
  const itemNames = items
    .map((item) => `${item.name} × ${item.qty}`)
    .join(", ");

  pendingOrder = {
    customerName,
    itemName: itemNames,
    items,
    quantity: items.reduce((sum, item) => sum + item.qty, 0),
    total,
    placedAt: new Date().toISOString()
  };

  modalSummary.textContent = `${itemNames} — ${formatPrice(total)}`;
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
function showReceipt(order) {
  find("#receipt-customer").textContent = order.customerName;
  find("#receipt-date").textContent = new Date(order.placedAt).toLocaleString();
  find("#receipt-total").textContent = formatPrice(order.total);
  const list = find("#receipt-items");
  list.replaceChildren();
  for (const item of order.items) {
    const row = document.createElement("li");
    row.className = "receipt-columns";
    for (const value of [item.name, item.qty, formatPrice(item.price), formatPrice(item.price * item.qty)]) {
      const cell = document.createElement("span");
      cell.textContent = value;
      row.append(cell);
    }
    list.append(row);
  }
  find("#receipt-modal").showModal();
}

find("#close-receipt").addEventListener("click", () => find("#receipt-modal").close());
find("#print-receipt").addEventListener("click", () => window.print());

confirmOrder.addEventListener("click", async () => {
  if (!pendingOrder || confirmOrder.disabled) return;

  const session = await requireSession();
  if (!session) return; // already redirected to login.html

  const confirmedOrder = pendingOrder;
  confirmOrder.disabled = true;
  confirmOrder.textContent = "Saving...";

  try {
    const orderId = await saveOrder(session.user.id, {
      items: confirmedOrder.items,
      customerName: confirmedOrder.customerName
    });
    confirmedOrder.orderId = orderId;

    const updatedOrders = [...orders, confirmedOrder];
    localStorage.setItem("quickbite-orders", JSON.stringify(updatedOrders));
    orders = updatedOrders;
  } catch (error) {
    modalSummary.textContent = "Could not save your order. Please try again.";
    console.error(error);
    confirmOrder.disabled = false;
    confirmOrder.textContent = "Confirm order";
    return;
  }

  confirmOrder.disabled = false;
  confirmOrder.textContent = "Confirm order";

  renderOrders();

  feedback.textContent =
    `Order confirmed! Total: ${formatPrice(pendingOrder.total)}`;

  modal.close();
  clearCart();
  renderCart();
  orderForm.reset();
  updateBill();
  showToast("Order confirmed!");
  showReceipt(confirmedOrder);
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

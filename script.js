const menuGrid = document.querySelector("#menu-grid");
const filtersElement = document.querySelector("#category-filters");
const searchInput = document.querySelector("#menu-search");
const resultCount = document.querySelector("#result-count");
const menuMessage = document.querySelector("#menu-message");
const foodSelect = document.querySelector("#food-item");
const quantityInput = document.querySelector("#quantity");
const estimatedBill = document.querySelector("#estimated-bill");
const orderForm = document.querySelector("#order-form");
const orderFeedback = document.querySelector("#order-feedback");
const recentOrdersElement = document.querySelector("#recent-orders");
const recentEmpty = document.querySelector("#recent-empty");
const clearOrdersButton = document.querySelector("#clear-orders");
const comboTableBody = document.querySelector("#combo-table-body");

let menuItems = [];
let selectedCategory = "All";
let recentOrders = loadSavedOrders();

const categoryIcons = { Coffee: "☕", Snacks: "🥨", Meals: "🍽️" };
const money = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;
const combos = [
  { id: "desk-reset", name: "Desk Reset", mood: "For a mid-afternoon refresh", itemIds: [1, 3], discount: 30 },
  { id: "green-room-lunch", name: "Green Room Lunch", mood: "A relaxed vegetarian lunch", itemIds: [2, 5], discount: 40 },
  { id: "full-plate-finish", name: "Full Plate Finish", mood: "For a properly hungry day", itemIds: [6, 4], discount: 40 },
];

function loadSavedOrders() {
  try {
    const savedOrders = JSON.parse(localStorage.getItem("quickbite-orders") || "[]");
    return Array.isArray(savedOrders) ? savedOrders : [];
  } catch {
    return [];
  }
}

function renderFilters() {
  const categories = ["All", ...new Set(menuItems.map((item) => item.category))];
  filtersElement.innerHTML = categories.map((category) => {
    const isSelected = category === selectedCategory;
    return `<button class="filter-button" type="button" data-category="${category}" aria-pressed="${isSelected}">${category}</button>`;
  }).join("");

  filtersElement.querySelectorAll(".filter-button").forEach((button) => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;
      renderFilters();
      renderMenu();
    });
  });
}

function renderFoodOptions() {
  const menuOptions = menuItems.map((item) => {
    const availability = item.available ? "" : " (unavailable)";
    return `<option value="item:${item.id}" ${item.available ? "" : "disabled"}>${item.name} — ${money(item.price)}${availability}</option>`;
  }).join("");
  const comboOptions = combos.map((combo) => {
    const offer = getComboDetails(combo);
    const availability = offer.available ? "" : " (unavailable)";
    return `<option value="combo:${combo.id}" ${offer.available ? "" : "disabled"}>${combo.name} — ${money(offer.price)}${availability}</option>`;
  }).join("");
  foodSelect.innerHTML = `<option value="">Select an item or combo</option><optgroup label="Menu items">${menuOptions}</optgroup><optgroup label="QuickBite pairings">${comboOptions}</optgroup>`;
  updateEstimatedBill();
}

function getComboDetails(combo) {
  const items = combo.itemIds.map((id) => menuItems.find((item) => item.id === id)).filter(Boolean);
  const regularPrice = items.reduce((sum, item) => sum + Number(item.price), 0);
  return { items, regularPrice, price: Math.max(0, regularPrice - combo.discount), available: items.length === combo.itemIds.length && items.every((item) => item.available) };
}

function renderCombos() {
  comboTableBody.innerHTML = combos.map((combo) => {
    const offer = getComboDetails(combo);
    const itemNames = offer.items.map((item) => item.name).join(" + ");
    const button = offer.available
      ? `<button class="combo-order-button" type="button" data-combo-order="${combo.id}">Choose pairing</button>`
      : `<button class="combo-order-button" type="button" disabled>Unavailable</button>`;
    return `<tr>
      <td><span class="combo-name">${combo.name}</span><span class="combo-vibe">${combo.mood}</span></td>
      <td class="combo-pairing">${itemNames}</td>
      <td><span class="regular-price">${money(offer.regularPrice)}</span></td>
      <td class="combo-price">${money(offer.price)}<span class="combo-saving">Keep ${money(combo.discount)} in your pocket</span></td>
      <td>${button}</td>
    </tr>`;
  }).join("");

  comboTableBody.querySelectorAll("[data-combo-order]").forEach((button) => {
    button.addEventListener("click", () => chooseCombo(button.dataset.comboOrder));
  });
}

function chooseCombo(comboId) {
  foodSelect.value = `combo:${comboId}`;
  updateEstimatedBill();
  document.querySelector("#order").scrollIntoView({ behavior: "smooth" });
  document.querySelector("#customer-name").focus({ preventScroll: true });
}

function renderMenu() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const visibleItems = menuItems.filter((item) => {
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    const matchesSearch = `${item.name} ${item.category}`.toLowerCase().includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  resultCount.textContent = `${visibleItems.length} ${visibleItems.length === 1 ? "item" : "items"}`;
  menuMessage.textContent = visibleItems.length ? "" : "No menu items match that search. Try another name or category.";
  menuGrid.innerHTML = visibleItems.map((item) => {
    const availabilityText = item.available ? "Available now" : "Currently unavailable";
    const availabilityClass = item.available ? "availability" : "availability unavailable";
    const icon = categoryIcons[item.category] || "🍴";
    const photo = item.image
      ? `<img class="food-photo" src="${item.image}" alt="${item.name}" loading="lazy" />`
      : `<div class="photo-placeholder"><span aria-hidden="true">${icon}</span><small>Add a photo in menu.json<br />Example: images/${item.id}-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.jpg</small></div>`;
    const orderButton = item.available
      ? `<button class="add-order-button" type="button" data-order-item="item:${item.id}">Order this</button>`
      : `<button class="add-order-button" type="button" disabled>Unavailable</button>`;

    return `<article class="menu-card">
      ${photo}
      <div class="card-details">
        <div class="card-top"><span class="category-tag">${item.category}</span><span class="${availabilityClass}">${availabilityText}</span></div>
        <h3>${item.name}</h3>
        <div class="card-bottom"><span class="price">${money(item.price)}</span>${orderButton}</div>
      </div>
    </article>`;
  }).join("");

  menuGrid.querySelectorAll("[data-order-item]").forEach((button) => {
    button.addEventListener("click", () => {
      foodSelect.value = button.dataset.orderItem;
      updateEstimatedBill();
      document.querySelector("#order").scrollIntoView({ behavior: "smooth" });
      document.querySelector("#customer-name").focus({ preventScroll: true });
    });
  });
}

function updateEstimatedBill() {
  const [kind, id] = foodSelect.value.split(":");
  const item = kind === "item" ? menuItems.find((menuItem) => String(menuItem.id) === id) : null;
  const combo = kind === "combo" ? combos.find((menuCombo) => menuCombo.id === id) : null;
  const totalPrice = item?.price ?? (combo ? getComboDetails(combo).price : 0);
  const quantity = Math.max(1, Number(quantityInput.value) || 1);
  estimatedBill.textContent = money(totalPrice * quantity);
}

function renderRecentOrders() {
  recentEmpty.hidden = recentOrders.length > 0;
  recentOrdersElement.innerHTML = [...recentOrders].reverse().map((order) => {
    const date = new Date(order.placedAt).toLocaleString();
    return `<article class="recent-order-card">
      <div><h3>${order.customerName} ordered ${order.itemName} × ${order.quantity}</h3><p>${date}</p></div>
      <strong>${money(order.total)}</strong>
    </article>`;
  }).join("");
}

async function loadMenu() {
  try {
    const res = await fetch("./menu.json");
    if (!res.ok) throw new Error(`Menu request failed with status ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("The menu JSON should contain a list of items.");

    menuItems = data;
    renderFilters();
    renderFoodOptions();
    renderMenu();
    renderCombos();
  } catch (error) {
    console.error("Could not load the menu:", error);
    resultCount.textContent = "Menu unavailable";
    menuMessage.textContent = "We couldn’t load the menu. Check that menu.json is in this folder, then refresh the page.";
    foodSelect.innerHTML = '<option value="">Menu unavailable</option>';
  } finally {
    menuGrid.setAttribute("aria-busy", "false");
  }
}

searchInput.addEventListener("input", renderMenu);
foodSelect.addEventListener("change", updateEstimatedBill);
quantityInput.addEventListener("input", updateEstimatedBill);

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const [kind, id] = foodSelect.value.split(":");
  const item = kind === "item" ? menuItems.find((menuItem) => String(menuItem.id) === id) : null;
  const combo = kind === "combo" ? combos.find((menuCombo) => menuCombo.id === id) : null;
  const comboDetails = combo ? getComboDetails(combo) : null;
  if ((!item || !item.available) && (!comboDetails || !comboDetails.available)) return;

  const quantity = Math.max(1, Math.min(99, Number(quantityInput.value) || 1));
  const unitPrice = item ? Number(item.price) : comboDetails.price;
  const orderName = item ? item.name : `${combo.name} (${comboDetails.items.map((comboItem) => comboItem.name).join(" + ")})`;
  const order = {
    customerName: document.querySelector("#customer-name").value.trim(),
    itemName: orderName,
    quantity,
    total: unitPrice * quantity,
    placedAt: new Date().toISOString(),
  };

  recentOrders.push(order);
  localStorage.setItem("quickbite-orders", JSON.stringify(recentOrders));
  renderRecentOrders();
  orderFeedback.textContent = `Order placed successfully! Total: ${money(order.total)}`;
  orderForm.reset();
  quantityInput.value = "1";
  updateEstimatedBill();
});

clearOrdersButton.addEventListener("click", () => {
  recentOrders = [];
  localStorage.removeItem("quickbite-orders");
  renderRecentOrders();
  orderFeedback.textContent = "Recent orders cleared.";
});

renderRecentOrders();
loadMenu();

import { fetchMenu } from "./api.js";
import { renderMenuCards, renderFilters } from "./ui.js";

let menuItems = [];
let selectedCategory = "All";

const searchInput = document.querySelector("#menu-search");
const menuGrid = document.querySelector("#menu-grid");
const filters = document.querySelector("#category-filters");
const resultCount = document.querySelector("#result-count");
const menuMessage = document.querySelector("#menu-message");
const themeToggle = document.querySelector("#theme-toggle");

function showMenu() {
  const search = searchInput.value.trim().toLowerCase();

  const filtered = menuItems.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" || item.category === selectedCategory;

    const matchesSearch =
      `${item.name} ${item.category}`.toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });

  renderMenuCards(filtered);
  renderFilters(menuItems, selectedCategory);

  resultCount.textContent = `${filtered.length} items`;
  menuMessage.textContent =
    filtered.length ? "" : "No matching items found.";
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  selectedCategory = button.dataset.category;
  showMenu();
});

searchInput.addEventListener("input", showMenu);

menuGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (!button) return;

  const select = document.querySelector("#food-item");
  select.value = `item:${button.dataset.id}`;
  select.dispatchEvent(new Event("change"));

  document.querySelector("#order").scrollIntoView({
    behavior: "smooth"
  });
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("quickbite-theme", theme);

  themeToggle.textContent =
    theme === "dark" ? "Light mode" : "Dark mode";
}

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.dataset.theme;
  setTheme(current === "dark" ? "light" : "dark");
});

async function startApp() {
  const savedTheme = localStorage.getItem("quickbite-theme");
  setTheme(savedTheme === "dark" ? "dark" : "light");

  try {
    menuItems = await fetchMenu();
    showMenu();
  } catch (error) {
    menuMessage.textContent = "Could not load the menu.";
    console.error(error);
  }
}

startApp();
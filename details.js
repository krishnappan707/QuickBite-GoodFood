import { fetchMenu } from "./api.js";
import { formatPrice } from "./utils.js";

const message = document.querySelector("#details-message");
const details = document.querySelector("#item-details");
const themeToggle = document.querySelector("#theme-toggle");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("quickbite-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}

setTheme(localStorage.getItem("quickbite-theme") === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

async function showDetails() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  try {
    const menu = await fetchMenu();
    const item = menu.find((entry) => String(entry.id) === id);

    if (!item) {
      message.textContent = "Item not found. Please return to the menu.";
      return;
    }

    const { name, category, image, price, available } = item;

    document.title = `${name} | QuickBite`;

    const photo = document.querySelector("#detail-image");
    photo.src = image;
    photo.alt = name;

    document.querySelector("#detail-name").textContent = name;
    document.querySelector("#detail-description").textContent =
      item.description || "No description available.";
    document.querySelector("#detail-category").textContent = category;
    document.querySelector("#detail-price").textContent = formatPrice(price);
    document.querySelector("#detail-availability").textContent =
      available ? "Available now" : "Currently unavailable";

    message.hidden = true;
    details.hidden = false;
  } catch (error) {
    message.textContent = "Could not load item details.";
    console.error(error);
  }
}

showDetails();

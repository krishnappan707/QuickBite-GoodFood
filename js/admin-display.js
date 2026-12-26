import { supabase } from "./supabaseClient.js";
import { logout } from "./auth.js";

// Admin-only route guard
const { data: { session } } = await supabase.auth.getSession();
if (!session) {
  window.location.href = "./login.html";
  throw new Error("Not logged in — redirecting.");
}
const { data: adminRow } = await supabase
  .from("admin_users")
  .select("user_id")
  .eq("user_id", session.user.id)
  .maybeSingle();
if (!adminRow) {
  window.location.href = "./login.html";
  throw new Error("Not an admin — redirecting.");
}

const orders = [];
let orderLoadState = "loading";
const find = (selector) => document.querySelector(selector);
const themeToggle = find("#admin-theme-toggle");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("quickbite-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}
setTheme(localStorage.getItem("quickbite-theme") === "dark" ? "dark" : "light");
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

find("#admin-sign-out").addEventListener("click", logout);

const price = (amount) => "₹" + amount.toLocaleString("en-IN");
const pageSize = 4;
let page = 1;

function updateSummary() {
  const ready = orderLoadState === "ready";
  find("#total-orders").textContent = ready ? orders.length : "—";
  find("#pending-orders").textContent = ready
    ? orders.filter((order) => order.status === "pending").length : "—";
  find("#total-value").textContent = ready
    ? price(orders.reduce((sum, order) => sum + Number(order.total_amount), 0)) : "—";
  find("#export-orders").disabled = !ready || orders.length === 0;
}

find("#export-orders").addEventListener("click", () => {
  const query = find("#search").value.trim().toLowerCase();
  const status = find("#status").value;
  const matching = orders.filter((order) =>
    String(order.id).includes(query) && (!status || order.status === status)
  );
  const quote = (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"';
  const rows = [
    ["Order ID", "Created at", "Status", "Total amount"],
    ...matching.map((order) => [order.id, order.created_at, order.status, order.total_amount])
  ];
  const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "orders-report.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function render() {
  const query = find("#search").value.trim().toLowerCase();
  const status = find("#status").value;
  const matching = orders.filter((order) =>
    String(order.id).includes(query) && (!status || order.status === status)
  );
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  page = Math.min(page, pages);
  const rows = find("#order-rows");
  rows.replaceChildren();
  for (const order of matching.slice((page - 1) * pageSize, page * pageSize)) {
    const row = document.createElement("tr");
    for (const value of [
      "#" + order.id,
      order.customer_name || "Not recorded",
      new Date(order.created_at).toLocaleString("en-IN")
    ]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    const statusCell = row.insertCell();
    const statusSelect = document.createElement("select");
    statusSelect.setAttribute("aria-label", "Status for order " + order.id);
    for (const status of ["pending", "completed", "cancelled"]) {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status[0].toUpperCase() + status.slice(1);
      statusSelect.append(option);
    }
    statusSelect.value = order.status;
    statusSelect.addEventListener("change", async () => {
      const nextStatus = statusSelect.value;
      statusSelect.disabled = true;
      find("#order-message").textContent = "Saving order status…";
      try {
        const { data, error } = await supabase.from("orders")
          .update({ status: nextStatus }).eq("id", order.id).select("status").single();
        if (error || !data) throw error || new Error("Order not updated.");
        order.status = data.status;
        find("#order-message").textContent = "Order status updated.";
        updateSummary();
        render();
      } catch (error) {
        statusSelect.value = order.status;
        find("#order-message").textContent = "Could not update order status.";
      } finally {
        statusSelect.disabled = false;
      }
    });
    statusCell.append(statusSelect);
    row.insertCell().textContent = price(Number(order.total_amount));
    rows.append(row);
  }
  if (!matching.length) {
    const cell = rows.insertRow().insertCell();
    cell.colSpan = 5;
    cell.textContent = orderLoadState === "loading" ? "Loading orders…"
      : orderLoadState === "error" ? "Could not load orders. Please refresh to try again."
      : "No matching orders.";
  }
  find("#page-label").textContent = `Page ${page} of ${pages}`;
  find("#previous").disabled = page === 1;
  find("#next").disabled = page === pages;
}
for (const selector of ["#search", "#status"]) {
  find(selector).addEventListener("input", () => { page = 1; render(); });
}
find("#previous").addEventListener("click", () => { page--; render(); });
find("#next").addEventListener("click", () => { page++; render(); });

async function loadOrders() {
  updateSummary();
  render();
  try {
    const loaded = [];
    const batchSize = 500;
    let total;
    do {
      const { data, error, count } = await supabase.from("orders")
        .select("id,customer_name,created_at,status,total_amount", { count: "exact" })
        .order("id", { ascending: false })
        .range(loaded.length, loaded.length + batchSize - 1);
      if (error) throw error;
      total = count;
      if (!data.length) break;
      loaded.push(...data);
    } while (total === null ? loaded.length % batchSize === 0 : loaded.length < total);
    orders.push(...loaded);
    orderLoadState = "ready";
  } catch (error) {
    orderLoadState = "error";
  }
  updateSummary();
  render();
}
loadOrders();

const catalog = find("#catalog-items");
const catalogMessage = find("#catalog-message");

function showCatalogItem(item) {
  const card = document.createElement("article");
  card.className = "catalog-card";
  const title = document.createElement("h3");
  title.textContent = item.name;
  const amount = document.createElement("p");
  amount.textContent = price(Number(item.price));
  card.append(title, amount);

  const buttons = [true, false].map((available) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stock-button";
    button.dataset.stock = available ? "in" : "out";
    button.textContent = available ? "In Stock" : "Out of Stock";
    button.setAttribute("aria-pressed", String(item.is_available === available));
    button.addEventListener("click", async () => {
      if (item.is_available === available) return;
      buttons.forEach((control) => { control.disabled = true; });
      catalogMessage.textContent = "Saving availability…";
      try {
        const { data, error } = await supabase.from("items")
          .update({ is_available: available }).eq("id", item.id)
          .select("id,is_available").single();
        if (error || !data) throw error || new Error("No updated item returned.");
        item.is_available = data.is_available;
        buttons.forEach((control) => {
          control.setAttribute("aria-pressed", String((control.dataset.stock === "in") === item.is_available));
        });
        catalogMessage.textContent = item.name + " availability updated.";
      } catch (error) {
        catalogMessage.textContent = "Could not update availability. Please try again.";
      } finally {
        buttons.forEach((control) => { control.disabled = false; });
      }
    });
    return button;
  });
  const controls = document.createElement("div");
  controls.className = "stock-controls";
  controls.append(...buttons);
  card.append(controls);
  const archive = document.createElement("button");
  archive.type = "button";
  archive.className = "archive-button";
  archive.textContent = "Archive item";
  const confirmation = document.createElement("div");
  confirmation.className = "archive-confirmation";
  confirmation.hidden = true;
  const prompt = document.createElement("p");
  prompt.textContent = "Remove this item from the active menu?";
  const confirm = document.createElement("button");
  confirm.type = "button";
  confirm.textContent = "Yes, archive";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  confirmation.append(prompt, confirm, cancel);
  archive.addEventListener("click", () => {
    confirmation.hidden = false;
    archive.hidden = true;
    confirm.focus();
  });
  cancel.addEventListener("click", () => {
    confirmation.hidden = true;
    archive.hidden = false;
    archive.focus();
  });
  confirm.addEventListener("click", async () => {
    confirm.disabled = true;
    cancel.disabled = true;
    buttons.forEach((button) => { button.disabled = true; });
    catalogMessage.textContent = "Archiving item…";
    try {
      const { data, error } = await supabase.from("items")
        .update({ is_archived: true }).eq("id", item.id)
        .select("id,is_archived").single();
      if (error || !data?.is_archived) throw error || new Error("Archive failed.");
      card.remove();
      catalogMessage.textContent = item.name + " archived.";
    } catch (error) {
      catalogMessage.textContent = "Could not archive item. Please try again.";
    } finally {
      confirm.disabled = false;
      cancel.disabled = false;
      buttons.forEach((button) => { button.disabled = false; });
    }
  });
  card.append(archive, confirmation);
  catalog.append(card);
}

async function loadCatalog() {
  try {
    const { data, error } = await supabase.from("items")
      .select("id,name,price,is_available").eq("is_archived", false).order("name");
    if (error) throw error;
    catalog.replaceChildren();
    data.forEach(showCatalogItem);
    catalogMessage.textContent = data.length ? "" : "No active menu items found.";
  } catch (error) {
    catalogMessage.textContent = "Could not load the catalog. Please try again.";
  }
}
loadCatalog();

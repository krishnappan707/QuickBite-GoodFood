let cart = JSON.parse(localStorage.getItem("cart") || "[]");

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

export function getCartCustomer() {
  return localStorage.getItem("quickbite-cart-customer") || "";
}

export function setCartCustomer(name) {
  if (name) localStorage.setItem("quickbite-cart-customer", name);
  else localStorage.removeItem("quickbite-cart-customer");
}

export function clearCart() {
  cart = [];
  saveCart();
  setCartCustomer("");
}

export function addToCart(key, item, qty) {
  const existing = cart.find((entry) => entry.key === key);
  if (!Number.isInteger(qty) || qty < 1 || qty + (existing?.qty || 0) > 99) return false;

  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      key,
      name: item.name,
      price: Number(item.price),
      qty
    });
  }

  saveCart();
  return true;
}

export function changeCartQuantity(key, delta) {
  const item = cart.find((entry) => entry.key === key);
  if (!item || !Number.isInteger(delta)) return;
  item.qty = Math.min(99, Math.max(1, item.qty + delta));
  saveCart();
}

export function removeFromCart(key) {
  cart = cart.filter((entry) => entry.key !== key);
  saveCart();
  if (cart.length === 0) setCartCustomer("");
}

export function getCart() {
  return [...cart];
}

export function getCartTotal() {
  return cart.reduce(
    (total, item) => total + item.price * item.qty,
    0
  );
}

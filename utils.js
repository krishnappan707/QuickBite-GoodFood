export function formatPrice(price) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

export function calculateTotal(price, quantity) {
  return Number(price) * Number(quantity);
}
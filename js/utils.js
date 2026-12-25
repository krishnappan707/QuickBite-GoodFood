export function formatPrice(price) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

export function calculateTotal(price, quantity) {
  return Number(price) * Number(quantity);
}

export function formatMenuItem(row) {
  const foodDetails = {
    1: { category: "Coffee", image: "coldbrew.jpg" },
    2: { category: "Coffee", image: "capa.webp" },
    3: { category: "Snacks", image: "nachos.avif" },
    4: { category: "Snacks", image: "peri.jpeg" },
    5: { category: "Meals", image: "panner.jpeg" },
    6: { category: "Meals", image: "sm chi.jpeg" }
  };

  const details = foodDetails[row.id];

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? details?.description ?? "",
    price: Number(row.price),
    available: row.is_available ?? row.available,
    category: details?.category ?? "Other",
    image: details?.image ?? ""
  };
}

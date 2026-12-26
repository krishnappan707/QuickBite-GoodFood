export function buildOrderData(order) {
  const items = order.items.map((item) => ({
    item_name: item.name,
    qty: item.qty,
    unit_price: item.price
  }));

  return {
    order: {
      customer_name: order.customerName,
      status: "pending",
      total_amount: items.reduce((total, item) => total + item.qty * item.unit_price, 0)
    },
    items
  };
}

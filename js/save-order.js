import { supabase } from "./supabaseClient.js";
import { buildOrderData } from "./order-data.js";

export async function saveOrder(userId, order) {
  if (!userId) throw new Error("A customer ID is required.");
  const data = buildOrderData(order);
  if (!data.items.length) throw new Error("The cart is empty.");

  const { data: savedOrder, error: orderError } = await supabase
    .from("orders")
    .insert({ ...data.order, user_id: userId })
    .select("id")
    .single();
  if (orderError) throw orderError;

  const { error: itemsError } = await supabase.from("order_items").insert(
    data.items.map((item) => ({ ...item, order_id: savedOrder.id }))
  );
  if (itemsError) throw new Error("The order was created, but its items could not be saved. Check the order before retrying.", { cause: itemsError });
  return savedOrder.id;
}

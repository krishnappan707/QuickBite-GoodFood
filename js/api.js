import { formatMenuItem } from "./utils.js";
import { supabase } from "./supabaseClient.js";

export async function fetchMenu() {
  const { data, error } = await supabase
    .from("items")
    .select("id,name,price,is_available,is_archived,description")
    .eq("is_archived", false);

  if (error) throw new Error("Could not load menu.", { cause: error });
  return data.map(formatMenuItem);
}

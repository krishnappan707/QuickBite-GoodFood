import { formatMenuItem } from "./utils.js";

export async function fetchMenu() {
  const response = await fetch("./menu.json");

  if (!response.ok) {
    throw new Error("Could not load menu.");
  }

  const rows = await response.json();

  return rows.map(formatMenuItem);
}
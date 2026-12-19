export async function fetchMenu() {
  const response = await fetch("./menu.json");

  if (!response.ok) {
    throw new Error("Could not load menu.json");
  }

  return response.json();
}
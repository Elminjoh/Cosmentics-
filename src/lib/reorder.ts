/** Move one id up/down in an ordered list; returns the new order. */
export function moveInList<T extends { id: string }>(items: T[], id: string, direction: "up" | "down"): T[] {
  const index = items.findIndex((i) => i.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

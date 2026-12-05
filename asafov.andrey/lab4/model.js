export class ClothingItem {
  constructor(id, name, size, colors = []) {
    this.id = id;
    this.name = name;
    this.size = size;
    this.colors = [...new Set(colors)];
  }

  addColor(color) {
    if (!this.colors.includes(color)) {
      this.colors.push(color);
    }
  }

  removeColor(color) {
    this.colors = this.colors.filter((value) => value !== color);
  }

  get colorsCount() {
    return this.colors.length;
  }
}

export function groupItemsBySize(items) {
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.size)) {
      map.set(item.size, []);
    }
    map.get(item.size).push(item);
  }
  return map;
}

export function getUniqueColors(items) {
  return [...new Set(items.flatMap((item) => item.colors))];
}

export function findItemsByColor(items, color) {
  return items.filter((item) => item.colors.includes(color));
}

export function groupItemsByColorCount(items) {
  const map = new Map();
  for (const item of items) {
    const key = item.colors.length;
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(item);
  }
  return map;
}

export function findItemsAboveColorCount(items, count) {
  return items.filter((item) => item.colors.length > count);
}

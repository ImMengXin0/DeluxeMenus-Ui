import type { InventoryType, MenuItem } from './types';

export interface InventoryGeometry {
  type: InventoryType;
  label: string;
  cols: number;
  defaultSize: number;
  maxSlots: number;
  supportsCustomSize: boolean;
  /** Optional custom slot positions for non-grid layouts */
  slotHint?: string;
}

export const INVENTORY_GEOMETRIES: Record<InventoryType, InventoryGeometry> = {
  CHEST: {
    type: 'CHEST',
    label: '箱子 (CHEST)',
    cols: 9,
    defaultSize: 54,
    maxSlots: 54,
    supportsCustomSize: true,
  },
  BARREL: {
    type: 'BARREL',
    label: '木桶 (BARREL)',
    cols: 9,
    defaultSize: 27,
    maxSlots: 27,
    supportsCustomSize: false,
  },
  ENDER_CHEST: {
    type: 'ENDER_CHEST',
    label: '末影箱 (ENDER_CHEST)',
    cols: 9,
    defaultSize: 27,
    maxSlots: 27,
    supportsCustomSize: false,
  },
  SHULKER_BOX: {
    type: 'SHULKER_BOX',
    label: '潜影盒 (SHULKER_BOX)',
    cols: 9,
    defaultSize: 27,
    maxSlots: 27,
    supportsCustomSize: false,
  },
  HOPPER: {
    type: 'HOPPER',
    label: '漏斗 (HOPPER · 5格)',
    cols: 5,
    defaultSize: 5,
    maxSlots: 5,
    supportsCustomSize: false,
  },
  DISPENSER: {
    type: 'DISPENSER',
    label: '发射器 (DISPENSER · 3x3)',
    cols: 3,
    defaultSize: 9,
    maxSlots: 9,
    supportsCustomSize: false,
  },
  DROPPER: {
    type: 'DROPPER',
    label: '投掷器 (DROPPER · 3x3)',
    cols: 3,
    defaultSize: 9,
    maxSlots: 9,
    supportsCustomSize: false,
  },
  WORKBENCH: {
    type: 'WORKBENCH',
    label: '工作台 (WORKBENCH · 10格)',
    cols: 5,
    defaultSize: 10,
    maxSlots: 10,
    supportsCustomSize: false,
    slotHint: '0=输出槽, 1-9=3x3合成格',
  },
  ANVIL: {
    type: 'ANVIL',
    label: '铁砧 (ANVIL · 3格)',
    cols: 3,
    defaultSize: 3,
    maxSlots: 3,
    supportsCustomSize: false,
    slotHint: '0=左输入, 1=右输入, 2=输出',
  },
  FURNACE: {
    type: 'FURNACE',
    label: '熔炉 (FURNACE · 3格)',
    cols: 3,
    defaultSize: 3,
    maxSlots: 3,
    supportsCustomSize: false,
    slotHint: '0=原料, 1=燃料, 2=产物',
  },
  BLAST_FURNACE: {
    type: 'BLAST_FURNACE',
    label: '高炉 (BLAST_FURNACE · 3格)',
    cols: 3,
    defaultSize: 3,
    maxSlots: 3,
    supportsCustomSize: false,
  },
  SMOKER: {
    type: 'SMOKER',
    label: '烟熏炉 (SMOKER · 3格)',
    cols: 3,
    defaultSize: 3,
    maxSlots: 3,
    supportsCustomSize: false,
  },
  GRINDSTONE: {
    type: 'GRINDSTONE',
    label: '砂轮 (GRINDSTONE · 3格)',
    cols: 3,
    defaultSize: 3,
    maxSlots: 3,
    supportsCustomSize: false,
  },
  CARTOGRAPHY: {
    type: 'CARTOGRAPHY',
    label: '制图台 (CARTOGRAPHY · 3格)',
    cols: 3,
    defaultSize: 3,
    maxSlots: 3,
    supportsCustomSize: false,
  },
  LOOM: {
    type: 'LOOM',
    label: '织布机 (LOOM · 4格)',
    cols: 4,
    defaultSize: 4,
    maxSlots: 4,
    supportsCustomSize: false,
  },
  BREWING: {
    type: 'BREWING',
    label: '酿造台 (BREWING · 5格)',
    cols: 5,
    defaultSize: 5,
    maxSlots: 5,
    supportsCustomSize: false,
    slotHint: '0-2=药水瓶, 3=原料, 4=烈焰粉',
  },
  BEACON: {
    type: 'BEACON',
    label: '信标 (BEACON · 1格)',
    cols: 1,
    defaultSize: 1,
    maxSlots: 1,
    supportsCustomSize: false,
  },
  ENCHANTING: {
    type: 'ENCHANTING',
    label: '附魔台 (ENCHANTING · 2格)',
    cols: 2,
    defaultSize: 2,
    maxSlots: 2,
    supportsCustomSize: false,
    slotHint: '0=物品, 1=青金石',
  },
  PLAYER: {
    type: 'PLAYER',
    label: '玩家背包 (PLAYER · 41格)',
    cols: 9,
    defaultSize: 41,
    maxSlots: 41,
    supportsCustomSize: false,
  },
};

export function getEffectiveSlotCount(inventoryType: InventoryType, size?: number): number {
  const geo = INVENTORY_GEOMETRIES[inventoryType] ?? INVENTORY_GEOMETRIES.CHEST;
  if (geo.supportsCustomSize) {
    const validSizes = [9, 18, 27, 36, 45, 54];
    if (typeof size === 'number' && validSizes.includes(size)) {
      return size;
    }
    if (typeof size === 'number' && size >= 9 && size <= 54) {
      return Math.ceil(size / 9) * 9;
    }
    return geo.defaultSize;
  }
  return geo.defaultSize;
}

/**
 * Parse a slot token like "0", "0-8", "0,1,2" into integer slot indices.
 */
export function parseSlotToken(token: number | string): number[] {
  if (typeof token === 'number') {
    return Number.isInteger(token) && token >= 0 ? [token] : [];
  }
  const trimmed = String(token).trim();
  if (!trimmed) return [];

  const result: number[] = [];
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      const low = Math.min(start, end);
      const high = Math.max(start, end);
      // Guard against huge typos like 0-999999
      if (high - low <= 256) {
        for (let i = low; i <= high; i++) {
          result.push(i);
        }
      }
      continue;
    }
    if (/^\d+$/.test(part)) {
      result.push(Number(part));
    }
  }
  return result;
}

/**
 * Resolve all integer slots occupied by a MenuItem (from `slot` and/or `slots`).
 */
export function resolveItemSlots(item: Pick<MenuItem, 'slot' | 'slots'>): number[] {
  const set = new Set<number>();
  if (typeof item.slot === 'number' && Number.isInteger(item.slot) && item.slot >= 0) {
    set.add(item.slot);
  }
  if (Array.isArray(item.slots)) {
    for (const entry of item.slots) {
      for (const s of parseSlotToken(entry)) {
        set.add(s);
      }
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

/**
 * Compact sorted integer slot list into DeluxeMenus-friendly slot/slots representation.
 * e.g. [0,1,2,3,4,5,6,7,8] -> ["0-8"]
 */
export function compactSlotsToRanges(slots: number[]): Array<number | string> {
  const sorted = Array.from(new Set(slots.filter((n) => Number.isInteger(n) && n >= 0))).sort(
    (a, b) => a - b
  );
  if (sorted.length === 0) return [];

  const out: Array<number | string> = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i <= sorted.length; i++) {
    const curr = sorted[i];
    if (curr === prev + 1) {
      prev = curr;
      continue;
    }
    if (prev - start >= 2) {
      out.push(`${start}-${prev}`);
    } else if (prev - start === 1) {
      out.push(start, prev);
    } else {
      out.push(start);
    }
    start = curr;
    prev = curr;
  }

  return out;
}

/**
 * Assign an array of integer slots back onto an item cleanly (`slot` if 1 slot, `slots` if multiple).
 */
export function assignSlotsToItem(item: MenuItem, slots: number[]): MenuItem {
  const clean = Array.from(new Set(slots.filter((n) => Number.isInteger(n) && n >= 0))).sort(
    (a, b) => a - b
  );
  if (clean.length === 0) {
    const next = { ...item };
    delete next.slot;
    delete next.slots;
    return next;
  }
  if (clean.length === 1) {
    const next = { ...item, slot: clean[0] };
    delete next.slots;
    return next;
  }
  const next = { ...item, slots: compactSlotsToRanges(clean) };
  delete next.slot;
  return next;
}

/**
 * Given all items in a menu, find items occupying `slotIndex`, sorted by priority ascending
 * (DeluxeMenus checks lowest priority number first! Default priority is 0 or 2147483647 if unset,
 * actually in DeluxeMenus smaller priority integer = evaluated FIRST; wait: let's support sorting cleanly).
 * Note: In DeluxeMenus, priority 1 is evaluated before priority 2 (lower number = higher precedence).
 */
export function getItemsForSlot(items: MenuItem[], slotIndex: number): MenuItem[] {
  return items
    .filter((item) => resolveItemSlots(item).includes(slotIndex))
    .sort((a, b) => {
      const pa = a.priority ?? 0;
      const pb = b.priority ?? 0;
      return pa - pb;
    });
}

import {
  assignSlotsToItem,
  getItemsForSlot,
  resolveItemSlots,
} from './slots';
import type { MenuItem } from './types';

export interface ClipboardSlotEntry {
  offset: number;
  items: MenuItem[];
}

export function makeUniqueItemId(base: string, items: MenuItem[]): string {
  const clean = base.toLowerCase().replace(/[^a-z0-9_]/g, '_') || 'item';
  const existing = new Set(items.map((i) => i.id));
  if (!existing.has(clean)) return clean;
  let n = 2;
  while (existing.has(`${clean}_${n}`)) n++;
  return `${clean}_${n}`;
}

/**
 * Move or copy all priority layers occupying `fromSlot` to `toSlot` (swapping if `toSlot` is occupied).
 */
export function moveOrCopySlotStack(
  items: MenuItem[],
  fromSlot: number,
  toSlot: number,
  copy: boolean
): MenuItem[] {
  if (fromSlot === toSlot) return items;

  if (copy) {
    const sourceItems = getItemsForSlot(items, fromSlot);
    if (sourceItems.length === 0) return items;

    // Clear target slot before copying all layers from source
    let next = items
      .map((it) => {
        const slots = resolveItemSlots(it);
        if (!slots.includes(toSlot)) return it;
        const rem = slots.filter((s) => s !== toSlot);
        return rem.length > 0 ? assignSlotsToItem(it, rem) : null;
      })
      .filter((it): it is MenuItem => it !== null);

    for (const src of sourceItems) {
      const cloned = structuredClone(src);
      cloned.id = makeUniqueItemId(`${src.id}_copy`, next);
      next.push(assignSlotsToItem(cloned, [toSlot]));
    }
    return next;
  }

  // Move = swap fromSlot <-> toSlot across all items (moves ALL priority layers together)
  return items.map((it) => {
    const slots = resolveItemSlots(it);
    const hasFrom = slots.includes(fromSlot);
    const hasTo = slots.includes(toSlot);
    if (hasFrom === hasTo) return it;
    const swapped = slots.map((s) =>
      s === fromSlot ? toSlot : s === toSlot ? fromSlot : s
    );
    return assignSlotsToItem(it, swapped);
  });
}

/**
 * Move (or copy) a multi-slot selection group by delta (`toSlot - fromSlot`), preserving all priority layers per slot.
 */
export function moveOrCopySlotGroup(
  items: MenuItem[],
  selectedSlots: number[],
  delta: number,
  totalSlots: number,
  copy: boolean
): { items: MenuItem[]; nextSelectedSlots: number[] } {
  const uniqueSelected = Array.from(new Set(selectedSlots)).sort((a, b) => a - b);
  if (delta === 0 || uniqueSelected.length === 0) {
    return { items, nextSelectedSlots: uniqueSelected };
  }

  const mapped = uniqueSelected.map((s) => s + delta);
  if (mapped.some((m) => m < 0 || m >= totalSlots)) {
    return { items, nextSelectedSlots: uniqueSelected };
  }

  const sourceSet = new Set(uniqueSelected);
  const destSet = new Set(mapped);

  // Build snapshot of all layers per source slot
  const slotSnapshots = uniqueSelected.map((s) => ({
    destSlot: s + delta,
    layers: getItemsForSlot(items, s),
  }));

  if (copy) {
    let next = items
      .map((it) => {
        const slots = resolveItemSlots(it);
        if (!slots.some((s) => destSet.has(s))) return it;
        const rem = slots.filter((s) => !destSet.has(s));
        return rem.length > 0 ? assignSlotsToItem(it, rem) : null;
      })
      .filter((it): it is MenuItem => it !== null);

    for (const snap of slotSnapshots) {
      for (const src of snap.layers) {
        const cloned = structuredClone(src);
        cloned.id = makeUniqueItemId(`${src.id}_copy`, next);
        next.push(assignSlotsToItem(cloned, [snap.destSlot]));
      }
    }
    return { items: next, nextSelectedSlots: mapped };
  }

  // Move: clear destination slots (excluding source slots), then shift source slots by +delta
  const next = items
    .map((it) => {
      const slots = resolveItemSlots(it);
      const touchesSource = slots.some((s) => sourceSet.has(s));
      const touchesDest = slots.some((s) => destSet.has(s));
      if (!touchesSource && !touchesDest) return it;

      const updatedSlots: number[] = [];
      for (const s of slots) {
        if (sourceSet.has(s)) {
          updatedSlots.push(s + delta);
        } else if (!destSet.has(s)) {
          updatedSlots.push(s);
        }
      }
      return updatedSlots.length > 0 ? assignSlotsToItem(it, updatedSlots) : null;
    })
    .filter((it): it is MenuItem => it !== null);

  return { items: next, nextSelectedSlots: mapped };
}

/**
 * Remove the given slots from ALL items occupying them (or remove an entire item if `wholeItem` is true).
 */
export function deleteSlotsFromItems(
  items: MenuItem[],
  targetSlots: number[],
  focusedItemId: string | null,
  wholeItem = false
): MenuItem[] {
  if (wholeItem && focusedItemId) {
    return items.filter((it) => it.id !== focusedItemId);
  }
  if (targetSlots.length === 0) return items;

  const slotSet = new Set(targetSlots);
  const next: MenuItem[] = [];
  for (const it of items) {
    const slots = resolveItemSlots(it);
    if (!slots.some((s) => slotSet.has(s))) {
      next.push(it);
      continue;
    }
    const remaining = slots.filter((s) => !slotSet.has(s));
    if (remaining.length > 0) {
      next.push(assignSlotsToItem(it, remaining));
    }
  }
  return next;
}

/**
 * Capture all priority layers across selected slots into a clipboard pattern.
 */
export function copySlotsToClipboard(
  items: MenuItem[],
  selectedSlots: number[]
): ClipboardSlotEntry[] {
  const sorted = Array.from(new Set(selectedSlots)).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const anchor = sorted[0];
  const entries: ClipboardSlotEntry[] = [];
  for (const s of sorted) {
    const layers = getItemsForSlot(items, s);
    if (layers.length > 0) {
      entries.push({
        offset: s - anchor,
        items: layers.map((l) => structuredClone(l)),
      });
    }
  }
  return entries;
}

/**
 * Paste clipboard slot entries (including multi-layer stacks) onto `targetSlots` or starting from `targetSlots[0]`.
 */
export function pasteClipboardToSlots(
  items: MenuItem[],
  clipboard: ClipboardSlotEntry[],
  targetSlots: number[],
  totalSlots: number
): { items: MenuItem[]; pastedItemIds: string[] } {
  if (clipboard.length === 0 || targetSlots.length === 0) {
    return { items, pastedItemIds: [] };
  }

  const sortedTargets = Array.from(new Set(targetSlots)).sort((a, b) => a - b);

  // Case A: Single-slot stack copied, pasted across multiple selected slots -> apply all layers to all selected slots
  if (clipboard.length === 1 && clipboard[0].offset === 0 && sortedTargets.length > 1) {
    const destSet = new Set(sortedTargets);
    let next = items
      .map((it) => {
        const slots = resolveItemSlots(it);
        if (!slots.some((s) => destSet.has(s))) return it;
        const rem = slots.filter((s) => !destSet.has(s));
        return rem.length > 0 ? assignSlotsToItem(it, rem) : null;
      })
      .filter((it): it is MenuItem => it !== null);

    const pastedItemIds: string[] = [];
    for (const layer of clipboard[0].items) {
      const cloned = structuredClone(layer);
      cloned.id = makeUniqueItemId(layer.id, next);
      next.push(assignSlotsToItem(cloned, sortedTargets));
      pastedItemIds.push(cloned.id);
    }
    return { items: next, pastedItemIds };
  }

  // Case B: Paste pattern anchored at sortedTargets[0]
  const anchor = sortedTargets[0];
  const destSlots = clipboard
    .map((e) => anchor + e.offset)
    .filter((s) => s >= 0 && s < totalSlots);
  const destSet = new Set(destSlots);

  let next = items
    .map((it) => {
      const slots = resolveItemSlots(it);
      if (!slots.some((s) => destSet.has(s))) return it;
      const rem = slots.filter((s) => !destSet.has(s));
      return rem.length > 0 ? assignSlotsToItem(it, rem) : null;
    })
    .filter((it): it is MenuItem => it !== null);

  const pastedItemIds: string[] = [];
  for (const entry of clipboard) {
    const dest = anchor + entry.offset;
    if (dest < 0 || dest >= totalSlots) continue;
    for (const layer of entry.items) {
      const cloned = structuredClone(layer);
      cloned.id = makeUniqueItemId(layer.id, next);
      next.push(assignSlotsToItem(cloned, [dest]));
      pastedItemIds.push(cloned.id);
    }
  }

  return { items: next, pastedItemIds };
}

export function moveGridCursor(
  currentSlot: number | null,
  dir: 'up' | 'down' | 'left' | 'right',
  cols: number,
  totalSlots: number
): number {
  if (totalSlots <= 0) return 0;
  if (currentSlot === null) return 0;

  let next = currentSlot;
  if (dir === 'left') next = currentSlot - 1;
  else if (dir === 'right') next = currentSlot + 1;
  else if (dir === 'up') next = currentSlot - cols;
  else if (dir === 'down') next = currentSlot + cols;

  if (next < 0) return currentSlot;
  if (next >= totalSlots) return currentSlot;
  return next;
}

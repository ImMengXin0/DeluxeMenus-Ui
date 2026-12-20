import rawCatalog from './mc12111Catalog.json';

export type MaterialCategory =
  | 'border'
  | 'ui'
  | 'gem'
  | 'gear'
  | 'block'
  | 'head'
  | 'potion';

export interface MaterialDef {
  id: string;
  zh: string;
  category: MaterialCategory;
  color: string;
  /** Exact path under 1.21.11 textures/ (e.g. 'item/diamond' or 'block/oak_planks') */
  textureSubpath?: string;
  /** Optional custom icon shape hint when textureSubpath is absent */
  shape?: 'pane' | 'gem' | 'sword' | 'star' | 'head' | 'book' | 'potion' | 'chest' | 'barrier' | 'compass' | 'clock' | 'arrow' | 'light' | 'block';
}

interface RawCatalogEntry {
  id: string;
  zh: string;
  c: MaterialCategory;
  t?: string;
}

const PRIORITY_MENU_IDS = [
  'GRAY_STAINED_GLASS_PANE',
  'BLACK_STAINED_GLASS_PANE',
  'WHITE_STAINED_GLASS_PANE',
  'CYAN_STAINED_GLASS_PANE',
  'LIGHT_BLUE_STAINED_GLASS_PANE',
  'BLUE_STAINED_GLASS_PANE',
  'PURPLE_STAINED_GLASS_PANE',
  'RED_STAINED_GLASS_PANE',
  'LIME_STAINED_GLASS_PANE',
  'YELLOW_STAINED_GLASS_PANE',
  'BARRIER',
  'ARROW',
  'COMPASS',
  'CLOCK',
  'PAPER',
  'BOOK',
  'ENCHANTED_BOOK',
  'CHEST',
  'ENDER_CHEST',
  'NETHER_STAR',
  'DIAMOND',
  'EMERALD',
  'GOLD_INGOT',
  'IRON_INGOT',
  'NETHERITE_INGOT',
  'GRASS_BLOCK',
  'PLAYER_HEAD',
  'head-%player_name%',
  'MACE',
  'DIAMOND_SWORD',
  'POTION',
  'EXPERIENCE_BOTTLE',
  'LIME_DYE',
  'GRAY_DYE',
  'RED_DYE',
  'LIGHT',
];

function inferColorAndShape(
  id: string,
  category: MaterialCategory
): { color: string; shape: MaterialDef['shape'] } {
  const lower = id.toLowerCase();
  let color = '#94A3B8';
  if (lower.includes('creeper') || lower.includes('zombie') || lower.includes('emerald') || lower.includes('lime')) {
    color = '#22C55E';
  } else if (lower.includes('wither')) {
    color = '#374151';
  } else if (lower.includes('dragon') || lower.includes('purple') || lower.includes('amethyst')) {
    color = '#A855F7';
  } else if (lower.includes('diamond') || lower.includes('light_blue') || lower.includes('aqua')) {
    color = '#38BDF8';
  } else if (lower.includes('gold') || lower.includes('yellow') || lower.includes('sunflower')) {
    color = '#FACC15';
  } else if (lower.includes('red') || lower.includes('crimson') || lower.includes('barrier')) {
    color = '#EF4444';
  } else if (lower.includes('blue') || lower.includes('lapis')) {
    color = '#3B82F6';
  } else if (lower.includes('cyan')) {
    color = '#06B6D4';
  } else if (lower.includes('copper') || lower.includes('orange')) {
    color = '#F97316';
  } else if (lower.includes('player_head') || lower.includes('piglin')) {
    color = '#FDBA74';
  } else if (lower.includes('skeleton')) {
    color = '#E5E7EB';
  } else if (lower.includes('netherite') || lower.includes('black') || lower.includes('obsidian')) {
    color = '#44403C';
  }

  let shape: MaterialDef['shape'] = 'block';
  if (lower.includes('head') || lower.includes('skull')) shape = 'head';
  else if (category === 'border') shape = 'pane';
  else if (lower === 'barrier') shape = 'barrier';
  else if (lower.includes('arrow')) shape = 'arrow';
  else if (lower.includes('compass')) shape = 'compass';
  else if (lower === 'clock') shape = 'clock';
  else if (lower.includes('book') || lower === 'paper' || lower.includes('map')) shape = 'book';
  else if (lower.includes('potion') || lower === 'experience_bottle') shape = 'potion';
  else if (lower.includes('chest') || lower === 'vault') shape = 'chest';
  else if (lower === 'light') shape = 'light';
  else if (category === 'gear') shape = 'sword';
  else if (category === 'gem') shape = 'gem';

  return { color, shape };
}

const fullEntries: MaterialDef[] = (rawCatalog as RawCatalogEntry[]).map((entry) => {
  const { color, shape } = inferColorAndShape(entry.id, entry.c);
  return {
    id: entry.id,
    zh: entry.zh,
    category: entry.c,
    color,
    textureSubpath: entry.t,
    shape,
  };
});

// Add DeluxeMenus dynamic player head shortcut
fullEntries.push({
  id: 'head-%player_name%',
  zh: '当前玩家头颅（动态）',
  category: 'head',
  color: '#FBBF24',
  shape: 'head',
});

const priorityRank = new Map(PRIORITY_MENU_IDS.map((id, i) => [id, i]));

export const MATERIAL_CATALOG: MaterialDef[] = [...fullEntries].sort((a, b) => {
  const ra = priorityRank.get(a.id);
  const rb = priorityRank.get(b.id);
  if (ra !== undefined && rb !== undefined) return ra - rb;
  if (ra !== undefined) return -1;
  if (rb !== undefined) return 1;
  return a.id.localeCompare(b.id);
});

const MATERIAL_BY_ID = new Map<string, MaterialDef>();
for (const entry of MATERIAL_CATALOG) {
  MATERIAL_BY_ID.set(entry.id.toLowerCase(), entry);
}

export interface ParsedMaterialInfo {
  raw: string;
  normalizedId: string;
  sourceBadge?: string;
  catalogEntry?: MaterialDef;
  textureUrl?: string;
  fallbackColor: string;
  fallbackShape: MaterialDef['shape'];
}

const ASSET_BASE_12111 = 'https://assets.mcasset.cloud/1.21.11/assets/minecraft/textures';

export function resolveMaterialInfo(rawMaterial: string): ParsedMaterialInfo {
  const raw = (rawMaterial || 'STONE').trim();
  const lower = raw.toLowerCase();

  let sourceBadge: string | undefined;
  let normalizedId = raw.toUpperCase();

  if (lower.startsWith('head-')) {
    sourceBadge = 'HEAD';
    normalizedId = 'PLAYER_HEAD';
  } else if (lower.startsWith('basehead-')) {
    sourceBadge = 'BASE64';
    normalizedId = 'PLAYER_HEAD';
  } else if (lower.startsWith('texture-')) {
    sourceBadge = 'TEX';
    normalizedId = 'PLAYER_HEAD';
  } else if (lower.startsWith('hdb-')) {
    sourceBadge = 'HDB';
    normalizedId = 'PLAYER_HEAD';
  } else if (lower.startsWith('itemsadder-')) {
    sourceBadge = 'IA';
  } else if (lower.startsWith('oraxen-')) {
    sourceBadge = 'ORX';
  } else if (lower.startsWith('nexo-')) {
    sourceBadge = 'NEXO';
  } else if (lower.startsWith('mmoitems-')) {
    sourceBadge = 'MMO';
  } else if (lower.startsWith('placeholder-')) {
    sourceBadge = 'PAPI';
  }

  const cleanVanillaSlug = normalizedId.replace(/^MINECRAFT:/, '').toLowerCase();
  const catalogEntry =
    MATERIAL_BY_ID.get(lower) || MATERIAL_BY_ID.get(cleanVanillaSlug);

  const isCustomPrefix = Boolean(sourceBadge);
  let textureUrl: string | undefined;
  if (!isCustomPrefix && catalogEntry?.textureSubpath) {
    textureUrl = `${ASSET_BASE_12111}/${catalogEntry.textureSubpath}.png`;
  }

  const fallback = inferColorAndShape(normalizedId, catalogEntry?.category ?? 'block');

  return {
    raw,
    normalizedId,
    sourceBadge,
    catalogEntry,
    textureUrl,
    fallbackColor: catalogEntry?.color ?? (isCustomPrefix && sourceBadge !== 'HEAD' ? '#C084FC' : fallback.color),
    fallbackShape:
      catalogEntry?.shape ??
      (sourceBadge === 'HEAD' || sourceBadge === 'BASE64' || sourceBadge === 'HDB' || sourceBadge === 'TEX'
        ? 'head'
        : fallback.shape),
  };
}

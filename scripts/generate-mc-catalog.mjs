import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://assets.mcasset.cloud/1.21.11/assets/minecraft';

async function fetchJson(subpath) {
  const url = `${BASE}/${subpath}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  return res.json();
}

function resolveTexture(slug, itemSet, blockSet) {
  // 1. Direct item or block texture match
  if (itemSet.has(slug)) return `item/${slug}`;
  if (blockSet.has(slug)) return `block/${slug}`;

  // 2. Special direct item variants
  const itemVariants = [
    `${slug}_16`,
    `${slug}_00`,
    `${slug}_15`,
    `${slug}_standby`,
    `${slug}_cast`,
    `${slug}_on`,
  ];
  for (const v of itemVariants) {
    if (itemSet.has(v)) return `item/${v}`;
  }

  // *_stained_glass_pane -> *_stained_glass (prefer full glass pane face over 2px _top edge!)
  if (slug.endsWith('_stained_glass_pane')) {
    const base = slug.replace(/_stained_glass_pane$/, '_stained_glass');
    if (blockSet.has(base)) return `block/${base}`;
  }
  if (slug === 'glass_pane' && blockSet.has('glass')) return 'block/glass';

  // 3. Block face variants
  const blockVariants = [
    `${slug}_side`,
    `${slug}_front`,
    `${slug}_front_off`,
    `${slug}_top`,
    `${slug}_off`,
    `${slug}_lit`,
    `${slug}_stage0`,
    `${slug}_0`,
    `${slug}_bottom`,
    `${slug}_outside`,
    `${slug}_still`,
  ];
  for (const v of blockVariants) {
    if (blockSet.has(v)) return `block/${v}`;
  }

  // 4. Special hand-mapped / Minecraft structural aliases
  const specialMap = {
    chest: 'block/oak_planks',
    trapped_chest: 'block/oak_planks',
    ender_chest: 'block/obsidian',
    decorated_pot: 'block/terracotta',
    shield: 'block/oak_planks',
    player_head: null,
    skeleton_skull: null,
    wither_skeleton_skull: null,
    zombie_head: null,
    creeper_head: null,
    piglin_head: null,
    dragon_head: null,
    conduit: 'block/prismarine',
    dried_kelp_block: 'block/dried_kelp_side',
    hay_block: 'block/hay_block_side',
    bone_block: 'block/bone_block_side',
    quartz_pillar: 'block/quartz_pillar',
    purpur_pillar: 'block/purpur_pillar',
    basalt: 'block/basalt_side',
    polished_basalt: 'block/polished_basalt_side',
    muddy_mangrove_roots: 'block/muddy_mangrove_roots_side',
    ochre_froglight: 'block/ochre_froglight_side',
    verdant_froglight: 'block/verdant_froglight_side',
    pearlescent_froglight: 'block/pearlescent_froglight_side',
    sculk_shrieker: 'block/sculk_shrieker_side',
    sculk_catalyst: 'block/sculk_catalyst_side',
    calibrated_sculk_sensor: 'block/calibrated_sculk_sensor_top',
    sculk_sensor: 'block/sculk_sensor_side',
    piston: 'block/piston_side',
    sticky_piston: 'block/piston_top_sticky',
    enchanting_table: 'block/enchanting_table_top',
    end_portal_frame: 'block/end_portal_frame_top',
    grass_block: 'block/grass_block_side',
    podzol: 'block/podzol_side',
    mycelium: 'block/mycelium_side',
    dirt_path: 'block/dirt_path_side',
    farmland: 'block/farmland',
    crimson_nylium: 'block/crimson_nylium_side',
    warped_nylium: 'block/warped_nylium_side',
    snow_block: 'block/snow',
    snow: 'block/snow',
    tall_grass: 'block/tall_grass_top',
    large_fern: 'block/large_fern_top',
    tall_seagrass: 'block/tall_seagrass_top',
    sunflower: 'block/sunflower_front',
    lilac: 'block/lilac_top',
    rose_bush: 'block/rose_bush_top',
    peony: 'block/peony_top',
    pitcher_plant: 'block/pitcher_crop_top_stage_4',
    small_dripleaf: 'block/small_dripleaf_top',
    big_dripleaf: 'block/big_dripleaf_top',
    cactus_flower: 'block/cactus_flower',
    pale_hanging_moss: 'block/pale_hanging_moss_tip',
    creaking_heart: 'block/creaking_heart',
    resin_clump: 'block/resin_clump',
    sweet_berries: 'item/sweet_berries',
    glow_berries: 'item/glow_berries',
    milk_bucket: 'item/milk_bucket',
    lava_bucket: 'item/lava_bucket',
    water_bucket: 'item/water_bucket',
    lingering_potion: 'item/lingering_potion',
    splash_potion: 'item/splash_potion',
    potion: 'item/potion',
    tipped_arrow: 'item/tipped_arrow_base',
    firework_star: 'item/firework_star',
    leather_helmet: 'item/leather_helmet',
    leather_chestplate: 'item/leather_chestplate',
    leather_leggings: 'item/leather_leggings',
    leather_boots: 'item/leather_boots',
    leather_horse_armor: 'item/leather_horse_armor',
    wolf_armor: 'item/wolf_armor',
    petrified_oak_slab: 'block/oak_planks',
    smooth_stone_slab: 'block/smooth_stone_slab_side',
    smooth_quartz: 'block/quartz_block_bottom',
    smooth_quartz_stairs: 'block/quartz_block_bottom',
    smooth_quartz_slab: 'block/quartz_block_bottom',
    quartz_block: 'block/quartz_block_side',
    quartz_stairs: 'block/quartz_block_side',
    quartz_slab: 'block/quartz_block_side',
    sandstone: 'block/sandstone',
    red_sandstone: 'block/red_sandstone',
    smooth_sandstone: 'block/sandstone_top',
    smooth_red_sandstone: 'block/red_sandstone_top',
    smooth_sandstone_stairs: 'block/sandstone_top',
    smooth_sandstone_slab: 'block/sandstone_top',
    smooth_red_sandstone_stairs: 'block/red_sandstone_top',
    smooth_red_sandstone_slab: 'block/red_sandstone_top',
    chiseled_bookshelf: 'block/chiseled_bookshelf_occupied',
    suspicious_sand: 'block/suspicious_sand_0',
    suspicious_gravel: 'block/suspicious_gravel_0',
    reinforced_deepslate: 'block/reinforced_deepslate_side',
    heavy_core: 'block/heavy_core',
    trial_spawner: 'block/trial_spawner_side_active',
    vault: 'block/vault_front_off',
    dried_ghast: 'block/dried_ghast_hydration_0_front',
    copper_golem_statue: 'block/copper_block',
    exposed_copper_golem_statue: 'block/exposed_copper',
    weathered_copper_golem_statue: 'block/weathered_copper',
    oxidized_copper_golem_statue: 'block/oxidized_copper',
    lightning_rod: 'block/lightning_rod',
    lectern: 'block/lectern_front',
    grindstone: 'block/grindstone_side',
    stonecutter: 'block/stonecutter_side',
    bell: 'item/bell',
    composter: 'block/composter_side',
    scaffolding: 'block/scaffolding_top',
    pointed_dripstone: 'block/pointed_dripstone_down_tip',
    bamboo_block: 'block/bamboo_block',
    stripped_bamboo_block: 'block/stripped_bamboo_block',
    copper_chest: 'block/copper_block',
    exposed_copper_chest: 'block/exposed_copper',
    weathered_copper_chest: 'block/weathered_copper',
    oxidized_copper_chest: 'block/oxidized_copper',
    debug_stick: 'item/stick',
    enchanted_golden_apple: 'item/golden_apple',
    heavy_weighted_pressure_plate: 'block/iron_block',
    light_weighted_pressure_plate: 'block/gold_block',
    magma_block: 'block/magma',
    moss_carpet: 'block/moss_block',
    test_block: 'block/test_block_start',
  };

  if (slug in specialMap) return specialMap[slug];

  // 5. Prefix/suffix rules for blocks
  let s = slug;
  if (s.startsWith('waxed_')) s = s.slice(6);
  if (s.startsWith('infested_')) s = s.slice(9);
  if (s.startsWith('potted_')) s = s.slice(7);
  if (s in specialMap) return specialMap[s];

  if (itemSet.has(s)) return `item/${s}`;
  if (blockSet.has(s)) return `block/${s}`;
  if (blockSet.has(`${s}_side`)) return `block/${s}_side`;
  if (blockSet.has(`${s}_front`)) return `block/${s}_front`;
  if (blockSet.has(`${s}_top`)) return `block/${s}_top`;

  // *_stained_glass_pane -> *_stained_glass
  if (s.endsWith('_stained_glass_pane')) {
    const base = s.replace(/_stained_glass_pane$/, '_stained_glass');
    if (blockSet.has(base)) return `block/${base}`;
  }
  if (s === 'glass_pane' && blockSet.has('glass')) return 'block/glass';

  // *_carpet -> *_wool
  if (s.endsWith('_carpet')) {
    const base = s.replace(/_carpet$/, '_wool');
    if (blockSet.has(base)) return `block/${base}`;
  }

  // *_shulker_box -> shulker_box
  if (s.endsWith('_shulker_box')) {
    if (blockSet.has(s)) return `block/${s}`;
    if (blockSet.has('shulker_box')) return 'block/shulker_box';
  }

  // *_wood / *_hyphae -> *_log / *_stem
  if (s.endsWith('_wood')) {
    const log = s.replace(/_wood$/, '_log');
    if (blockSet.has(log)) return `block/${log}`;
  }
  if (s.endsWith('_hyphae')) {
    const stem = s.replace(/_hyphae$/, '_stem');
    if (blockSet.has(stem)) return `block/${stem}`;
  }

  // *_shelf -> *_planks
  if (s.endsWith('_shelf')) {
    const base = s.replace(/_shelf$/, '');
    if (blockSet.has(`${base}_planks`)) return `block/${base}_planks`;
  }

  // *_bars / *_chain / *_lantern / *_golem_statue
  if (s.endsWith('_golem_statue')) {
    const base = s.replace(/_golem_statue$/, '');
    if (blockSet.has(base)) return `block/${base}`;
    if (blockSet.has(`${base}_block`)) return `block/${base}_block`;
  }

  // Derived variants: stairs, slab, wall, fence, fence_gate, pressure_plate, button
  const suffixes = [
    '_stairs',
    '_slab',
    '_wall',
    '_fence_gate',
    '_fence',
    '_pressure_plate',
    '_button',
  ];
  for (const suf of suffixes) {
    if (s.endsWith(suf)) {
      const base = s.slice(0, -suf.length);
      const candidates = [
        base,
        `${base}s`,
        `${base}_planks`,
        `${base}_block`,
        `${base}_side`,
        `${base}_top`,
        base.replace(/^polished_/, ''),
        base.replace(/_brick$/, '_bricks'),
        base.replace(/_tile$/, '_tiles'),
      ];
      for (const c of candidates) {
        if (blockSet.has(c)) return `block/${c}`;
        if (blockSet.has(`${c}_side`)) return `block/${c}_side`;
      }
    }
  }

  // Fallback for colored beds/banners -> wool
  if (s.endsWith('_bed')) {
    const wool = s.replace(/_bed$/, '_wool');
    if (blockSet.has(wool)) return `block/${wool}`;
  }
  if (s.endsWith('_banner')) {
    const wool = s.replace(/_banner$/, '_wool');
    if (blockSet.has(wool)) return `block/${wool}`;
  }

  return null;
}

function classifyItem(slug) {
  if (slug.includes('glass_pane') || slug === 'iron_bars' || slug.includes('chain')) {
    return 'border';
  }
  if (
    slug.endsWith('_sword') ||
    slug.endsWith('_axe') ||
    slug.endsWith('_pickaxe') ||
    slug.endsWith('_shovel') ||
    slug.endsWith('_hoe') ||
    slug.endsWith('_helmet') ||
    slug.endsWith('_chestplate') ||
    slug.endsWith('_leggings') ||
    slug.endsWith('_boots') ||
    slug.endsWith('_spear') ||
    slug.includes('bow') ||
    slug === 'mace' ||
    slug === 'trident' ||
    slug === 'shield' ||
    slug === 'elytra' ||
    slug.includes('armor')
  ) {
    return 'gear';
  }
  if (
    slug.includes('head') ||
    slug.includes('skull') ||
    slug.endsWith('_spawn_egg')
  ) {
    return 'head';
  }
  if (
    slug.includes('potion') ||
    slug.includes('dye') ||
    slug === 'experience_bottle' ||
    slug.includes('music_disc') ||
    slug.includes('banner_pattern') ||
    slug.includes('smithing_template') ||
    slug.includes('pottery_sherd')
  ) {
    return 'potion';
  }
  if (
    slug.includes('diamond') ||
    slug.includes('emerald') ||
    slug.includes('gold') ||
    slug.includes('iron') ||
    slug.includes('netherite') ||
    slug.includes('copper') ||
    slug.includes('amethyst') ||
    slug.includes('quartz') ||
    slug.includes('lapis') ||
    slug.includes('redstone') ||
    slug === 'nether_star' ||
    slug.includes('pearl') ||
    slug.includes('ingot') ||
    slug.includes('nugget') ||
    slug.includes('key') ||
    slug.includes('shard')
  ) {
    return 'gem';
  }
  if (
    slug.includes('sign') ||
    slug.includes('book') ||
    slug.includes('map') ||
    slug.includes('compass') ||
    slug === 'clock' ||
    slug === 'paper' ||
    slug === 'barrier' ||
    slug === 'light' ||
    slug.includes('arrow') ||
    slug === 'name_tag' ||
    slug.includes('chest') ||
    slug === 'bell'
  ) {
    return 'ui';
  }
  return 'block';
}

async function main() {
  console.log('Fetching Minecraft 1.21.11 item & texture lists...');
  const [itemsJson, itemTexJson, blockTexJson, zhJson] = await Promise.all([
    fetchJson('items/_list.json'),
    fetchJson('textures/item/_list.json'),
    fetchJson('textures/block/_list.json'),
    fetchJson('lang/zh_cn.json'),
  ]);

  const itemSet = new Set(itemTexJson.files.map((f) => f.replace(/\.png$/, '')));
  const blockSet = new Set(blockTexJson.files.map((f) => f.replace(/\.png$/, '')));

  const entries = [];
  let matched = 0;
  const unresolved = [];

  for (const file of itemsJson.files) {
    const slug = file.replace(/\.json$/, '');
    if (slug === 'air') continue;

    const zh =
      zhJson[`item.minecraft.${slug}`] ||
      zhJson[`block.minecraft.${slug}`] ||
      slug;

    const tex = resolveTexture(slug, itemSet, blockSet);
    if (tex) matched++;
    else unresolved.push(slug);

    entries.push({
      id: slug.toUpperCase(),
      zh,
      c: classifyItem(slug),
      t: tex || undefined,
    });
  }

  const outPath = path.resolve('src/core/mc12111Catalog.json');
  fs.writeFileSync(outPath, JSON.stringify(entries), 'utf-8');
  console.log(`Generated ${entries.length} items (${matched} with exact 1.21.11 textures, ${unresolved.length} SVG fallback).`);
  if (unresolved.length > 0) {
    console.log('Unresolved:', unresolved.join(', '));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

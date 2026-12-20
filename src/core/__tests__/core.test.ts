import { describe, expect, it } from 'vitest';
import {
  assignSlotsToItem,
  compactSlotsToRanges,
  getItemsForSlot,
  parseSlotToken,
  resolveItemSlots,
} from '../slots';
import {
  convertMiniMessageToLegacy,
  generateLegacyGradient,
  parseMinecraftText,
  stripMinecraftFormatting,
} from '../mcColors';
import { applyAllSafeAutoFixes, validateWorkspace } from '../menuValidator';
import { buildConfigSnippet } from '../zipExport';
import {
  parseDeluxeMenuYaml,
  parseDeluxeMenusMultiYaml,
  serializeDeluxeMenuYaml,
} from '../yamlCodec';
import {
  copySlotsToClipboard,
  deleteSlotsFromItems,
  moveGridCursor,
  moveOrCopySlotGroup,
  moveOrCopySlotStack,
  pasteClipboardToSlots,
} from '../editorOps';
import { MATERIAL_CATALOG, resolveMaterialInfo } from '../materials';
import { MENU_TEMPLATES } from '../templates';

describe('slots helpers', () => {
  it('parses single slot, comma lists, and dash ranges', () => {
    expect(parseSlotToken(4)).toEqual([4]);
    expect(parseSlotToken('0-3')).toEqual([0, 1, 2, 3]);
    expect(parseSlotToken('9, 17, 18-20')).toEqual([9, 17, 18, 19, 20]);
  });

  it('compacts contiguous integers into DeluxeMenus range tokens', () => {
    expect(compactSlotsToRanges([0, 1, 2, 3, 4, 9, 17, 18])).toEqual(['0-4', 9, 17, 18]);
  });

  it('assigns single vs multi slots cleanly and sorts by priority', () => {
    const item = assignSlotsToItem({ id: 'fill', material: 'STONE' }, [0, 1, 2, 8]);
    expect(item.slot).toBeUndefined();
    expect(item.slots).toEqual(['0-2', 8]);
    expect(resolveItemSlots(item)).toEqual([0, 1, 2, 8]);

    const ranked = getItemsForSlot(
      [
        { id: 'fallback', material: 'BARRIER', slot: 22, priority: 2 },
        { id: 'vip', material: 'NETHER_STAR', slot: 22, priority: 1 },
      ],
      22
    );
    expect(ranked.map((x) => x.id)).toEqual(['vip', 'fallback']);
  });
});

describe('mcColors parser', () => {
  it('parses legacy, hex &#RRGGBB, &x, and MiniMessage gradients', () => {
    const legacy = parseMinecraftText('&a&lHello &#38BDF8World');
    expect(legacy).toHaveLength(2);
    expect(legacy[0]).toMatchObject({ text: 'Hello ', color: '#55FF55', bold: true });
    expect(legacy[1]).toMatchObject({ text: 'World', color: '#38BDF8', bold: false });

    const gradient = parseMinecraftText('<gradient:#FF0000:#0000FF>ABC</gradient>');
    expect(stripMinecraftFormatting('<gradient:#FF0000:#0000FF>ABC</gradient>')).toBe('ABC');
    expect(gradient[0].color).toBe('#FF0000');
    expect(gradient[2].color).toBe('#0000FF');

    const nested = parseMinecraftText('<gradient:#38bdf8:#c084fc><b>✦ 导航</b></gradient>');
    expect(stripMinecraftFormatting('<gradient:#38bdf8:#c084fc><b>✦ 导航</b></gradient>')).toBe('✦ 导航');
    expect(nested[0].bold).toBe(true);
    expect(nested[0].color).toBe('#38BDF8');
  });
});

describe('DeluxeMenus 1.14.1 YAML codec', () => {
  it('round-trips 1.14.1 menu features accurately', () => {
    const sourceMenu = MENU_TEMPLATES[0].config;
    const yamlStr = serializeDeluxeMenuYaml(sourceMenu);
    const { menu: reparsed, warnings } = parseDeluxeMenuYaml(yamlStr);

    expect(warnings).toEqual([]);
    expect(reparsed.menu_title).toBe(sourceMenu.menu_title);
    expect(reparsed.parse_placeholders_after_arguments).toBe(false);
    expect(reparsed.args).toEqual(['target']);
    expect(reparsed.items).toHaveLength(sourceMenu.items.length);

    const border = reparsed.items.find((i) => i.id === 'border_glass');
    expect(border?.item_flags).toContain('HIDE_ADDITIONAL_TOOLTIP');
    expect(resolveItemSlots(border!)).toHaveLength(24);

    const vip = reparsed.items.find((i) => i.id === 'vip_reward_ready');
    expect(vip?.rarity).toBe('EPIC');
    expect(vip?.view_requirement?.requirements[0].type).toBe('has permission');
    expect(vip?.click_requirement?.requirements[0].type).toBe('>=');
  });

  it('supports string length, nbt_byte/short, light_level, lore_append_mode, and gui_menus wrapper', () => {
    const sample = `
gui_menus:
  test_menu:
    menu_title: '&6Test'
    inventory_type: HOPPER
    open_requirement:
      requirements:
        len_check:
          type: string length
          input: '{1}'
          min: 3
          max: 10
    items:
      glow_item:
        material: LIGHT
        slot: 2
        light_level: 12
        lore_append_mode: TOP
        item_model: 'my_pack:custom_lamp'
        tooltip_style: 'my_pack:gold_tip'
        rarity: EPIC
        nbt_byte: 'custom_flag:1'
        nbt_short: 'tier:5'
        unknown_custom_flag: 42
`;
    const { menu, warnings } = parseDeluxeMenuYaml(sample);
    expect(warnings.length).toBe(1);
    expect(menu.inventory_type).toBe('HOPPER');
    expect(menu.size).toBe(5);
    expect(menu.open_requirement?.requirements[0]).toMatchObject({
      type: 'string length',
      min: 3,
      max: 10,
    });

    const item = menu.items[0];
    expect(item.light_level).toBe(12);
    expect(item.lore_append_mode).toBe('TOP');
    expect(item.item_model).toBe('my_pack:custom_lamp');
    expect(item.tooltip_style).toBe('my_pack:gold_tip');
    expect(item.rarity).toBe('EPIC');
    expect(item.nbt_byte).toBe('custom_flag:1');
    expect(item.nbt_short).toBe('tier:5');
    expect(item.extraFields).toEqual({ unknown_custom_flag: 42 });

    const outYaml = serializeDeluxeMenuYaml(menu, { includeComments: true });
    expect(outYaml).toContain('# 菜单标题');
    expect(outYaml).toContain('light_level: 12');
    expect(outYaml).toContain('unknown_custom_flag: 42');
    expect(outYaml).not.toContain('size:'); // HOPPER omits size

    // Ensure commented YAML still parses cleanly on re-import
    const { menu: reparsedWithComments } = parseDeluxeMenuYaml(outYaml);
    expect(reparsedWithComments.items[0].light_level).toBe(12);
  });

  it('extracts multiple menus from gui_menus wrapper', () => {
    const multi = `
gui_menus:
  hub:
    menu_title: '&bHub'
    size: 27
    items:
      go_shop:
        material: EMERALD
        slot: 13
  shop:
    menu_title: '&aShop'
    size: 54
    items:
      buy_gem:
        material: DIAMOND
        slot: 22
`;
    const { menus } = parseDeluxeMenusMultiYaml(multi);
    expect(menus).toHaveLength(2);
    expect(menus.map((m) => m.name)).toEqual(['hub', 'shop']);
    expect(menus[0].menu.size).toBe(27);
    expect(menus[1].menu.size).toBe(54);
  });
});

describe('editorOps hotkeys & multi-slot actions', () => {
  it('deletes single slot from multi-slot item without destroying remaining slots', () => {
    const items = [
      { id: 'border', material: 'GRAY_STAINED_GLASS_PANE', slots: ['0-3'] },
      { id: 'btn', material: 'DIAMOND', slot: 13 },
    ];
    const afterSingle = deleteSlotsFromItems(items, [1], 'border', false);
    expect(afterSingle.find((i) => i.id === 'border')?.slots).toEqual([0, 2, 3]);

    const afterWhole = deleteSlotsFromItems(items, [1], 'border', true);
    expect(afterWhole.find((i) => i.id === 'border')).toBeUndefined();
  });

  it('pastes clipboard item onto single or multi-selected slots cleanly', () => {
    const items = [{ id: 'gem', material: 'DIAMOND', slot: 10, display_name: '&bGem' }];
    const clip = copySlotsToClipboard(items, [10]);
    const { items: next, pastedItemIds } = pasteClipboardToSlots(items, clip, [11, 12, 13], 54);
    expect(pastedItemIds).toEqual(['gem_2']);
    expect(next.find((i) => i.id === 'gem_2')?.slots).toEqual(['11-13']);
    expect(next).toHaveLength(2);
  });

  it('moves and swaps multi-layer (x2) slots together as a whole', () => {
    const items = [
      { id: 'sword_vip', material: 'DIAMOND_SWORD', slot: 18, priority: 1 },
      { id: 'sword_lock', material: 'IRON_SWORD', slot: 18, priority: 2 },
      { id: 'other', material: 'APPLE', slot: 27 },
    ];
    // Move x2 stack from 18 to 27 (swaps with slot 27)
    const moved = moveOrCopySlotStack(items, 18, 27, false);
    expect(moved.find((i) => i.id === 'sword_vip')?.slot).toBe(27);
    expect(moved.find((i) => i.id === 'sword_lock')?.slot).toBe(27);
    expect(moved.find((i) => i.id === 'other')?.slot).toBe(18);

    // Copy x2 stack from 27 to empty slot 10
    const copied = moveOrCopySlotStack(moved, 27, 10, true);
    expect(copied.filter((i) => i.slot === 10)).toHaveLength(2);

    // Group move slots [27] + [18] or multi-slot group [10, 11]
    const groupRes = moveOrCopySlotGroup(copied, [10], 1, 54, false);
    expect(groupRes.nextSelectedSlots).toEqual([11]);
    expect(groupRes.items.filter((i) => i.slot === 11)).toHaveLength(2);
  });

  it('moves grid cursor within bounds', () => {
    expect(moveGridCursor(10, 'right', 9, 54)).toBe(11);
    expect(moveGridCursor(10, 'down', 9, 54)).toBe(19);
    expect(moveGridCursor(1, 'up', 9, 54)).toBe(1);
    expect(moveGridCursor(53, 'right', 9, 54)).toBe(53);
  });
});

describe('MC 1.21.11 full material catalog', () => {
  it('contains 1500+ official 1.21.11 materials and resolves exact texture URLs', () => {
    expect(MATERIAL_CATALOG.length).toBeGreaterThan(1500);
    expect(resolveMaterialInfo('MACE').textureUrl).toBe(
      'https://assets.mcasset.cloud/1.21.11/assets/minecraft/textures/item/mace.png'
    );
    expect(resolveMaterialInfo('CYAN_STAINED_GLASS_PANE').textureUrl).toBe(
      'https://assets.mcasset.cloud/1.21.11/assets/minecraft/textures/block/cyan_stained_glass.png'
    );
    expect(resolveMaterialInfo('WAXED_COPPER_CHEST').textureUrl).toBe(
      'https://assets.mcasset.cloud/1.21.11/assets/minecraft/textures/block/copper_block.png'
    );
    expect(resolveMaterialInfo('hdb-12345').sourceBadge).toBe('HDB');
  });
});

describe('gradient converter, validator, and ZIP snippet', () => {
  it('generates and converts MiniMessage gradients to legacy &#RRGGBB codes', () => {
    const grad = generateLegacyGradient('AB', ['#FF0000', '#0000FF'], true);
    expect(grad).toBe('&#FF0000&lA&#0000FF&lB');

    const converted = convertMiniMessageToLegacy('<gradient:#FF0000:#0000FF><b>AB</b></gradient>');
    expect(converted).toBe('&#FF0000&lA&#0000FF&lB');
  });

  it('detects command conflicts, deprecated flags, MiniMessage tags, and auto-fixes safe issues', () => {
    const docs = [
      {
        docId: 'd1',
        fileName: 'menu_a.yml',
        config: {
          menu_title: '<gradient:#38bdf8:#c084fc><b>导航</b></gradient>',
          open_command: 'menu',
          inventory_type: 'CHEST' as const,
          size: 27,
          items: [
            {
              id: 'vip',
              material: 'NETHER_STAR',
              slot: 49,
              update: true,
              hide_enchantments: true,
            },
          ],
        },
      },
      {
        docId: 'd2',
        fileName: 'menu_b.yml',
        config: {
          menu_title: '&8Shop',
          open_command: 'menu',
          inventory_type: 'CHEST' as const,
          size: 27,
          items: [],
        },
      },
    ];

    const issues = validateWorkspace(docs);
    expect(issues.some((i) => i.title.includes('打开命令 /menu 冲突'))).toBe(true);
    expect(issues.some((i) => i.fixKind === 'deprecated_hide_flags')).toBe(true);
    expect(issues.some((i) => i.fixKind === 'minimessage_title')).toBe(true);
    expect(issues.some((i) => i.fixKind === 'clamp_oob_slots')).toBe(true);
    expect(issues.some((i) => i.fixKind === 'enable_update_interval')).toBe(true);

    const fixed = applyAllSafeAutoFixes(docs);
    expect(fixed[0].config.menu_title).not.toContain('<gradient');
    expect(fixed[0].config.update_interval).toBe(2);
    expect(fixed[0].config.items[0].hide_enchantments).toBeUndefined();
    expect(fixed[0].config.items[0].item_flags).toContain('HIDE_ENCHANTS');
    expect(fixed[0].config.items[0].slot).toBeUndefined();

    const snippet = buildConfigSnippet(docs);
    expect(snippet).toContain('file: menu_a.yml');
    expect(snippet).toContain('file: menu_b.yml');
  });
});

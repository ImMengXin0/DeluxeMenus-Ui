import { dump as yamlDump, load as yamlLoad } from 'js-yaml';
import type {
  InventoryType,
  ItemRarity,
  LoreAppendMode,
  MenuConfig,
  MenuItem,
  RequirementBlock,
  RequirementEntry,
  RequirementTriggerKey,
} from './types';
import { INVENTORY_GEOMETRIES, getEffectiveSlotCount } from './slots';

const KNOWN_MENU_KEYS = new Set([
  'menu_title',
  'open_command',
  'register_command',
  'args',
  'args_usage_message',
  'inventory_type',
  'size',
  'update_interval',
  'parse_placeholders_after_arguments',
  'open_requirement',
  'items',
]);

const KNOWN_ITEM_KEYS = new Set([
  'material',
  'slot',
  'slots',
  'priority',
  'amount',
  'dynamic_amount',
  'data',
  'damage',
  'update',
  'display_name',
  'name',
  'lore',
  'lore_append_mode',
  'item_model',
  'tooltip_style',
  'rarity',
  'light_level',
  'model_data',
  'nbt_byte',
  'nbt_bytes',
  'nbt_short',
  'nbt_shorts',
  'nbt_string',
  'nbt_strings',
  'nbt_int',
  'nbt_ints',
  'enchantments',
  'item_flags',
  'hide_attributes',
  'hide_enchantments',
  'hide_effects',
  'hide_unbreakable',
  'unbreakable',
  'rgb',
  'potion_effects',
  'banner_meta',
  'trim_material',
  'trim_pattern',
  'skull_owner',
  'click_commands',
  'left_click_commands',
  'right_click_commands',
  'shift_left_click_commands',
  'shift_right_click_commands',
  'middle_click_commands',
  'view_requirement',
  'click_requirement',
  'left_click_requirement',
  'right_click_requirement',
  'shift_left_click_requirement',
  'shift_right_click_requirement',
  'middle_click_requirement',
]);

const KNOWN_REQ_BLOCK_KEYS = new Set([
  'minimum_requirements',
  'stop_at_success',
  'requirements',
  'deny_commands',
]);

const KNOWN_REQ_ENTRY_KEYS = new Set([
  'type',
  'permission',
  'input',
  'output',
  'min',
  'max',
  'amount',
  'material',
  'data',
  'name',
  'lore',
  'strict',
  'expression',
  'key',
  'meta_type',
  'value',
  'location',
  'distance',
  'level',
  'regex',
  'success_commands',
  'deny_commands',
]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asStringArray(v: unknown): string[] | undefined {
  if (Array.isArray(v)) return v.map((x) => String(x));
  if (typeof v === 'string') return [v];
  return undefined;
}

function collectExtra(obj: Record<string, unknown>, known: Set<string>): Record<string, unknown> | undefined {
  const extra: Record<string, unknown> = {};
  let has = false;
  for (const [k, v] of Object.entries(obj)) {
    if (!known.has(k) && v !== undefined) {
      extra[k] = v;
      has = true;
    }
  }
  return has ? extra : undefined;
}

function parseRequirementEntry(id: string, raw: unknown): RequirementEntry {
  if (!isPlainObject(raw)) {
    return { id, type: 'has permission' };
  }
  const entry: RequirementEntry = {
    id,
    type: typeof raw.type === 'string' ? raw.type : 'has permission',
  };
  if (raw.permission !== undefined) entry.permission = String(raw.permission);
  if (raw.input !== undefined) entry.input = String(raw.input);
  if (raw.output !== undefined) {
    entry.output = typeof raw.output === 'number' ? raw.output : String(raw.output);
  }
  if (typeof raw.min === 'number') entry.min = raw.min;
  if (typeof raw.max === 'number') entry.max = raw.max;
  if (raw.amount !== undefined) {
    entry.amount = typeof raw.amount === 'number' ? raw.amount : String(raw.amount);
  }
  if (raw.material !== undefined) entry.material = String(raw.material);
  if (typeof raw.data === 'number') entry.data = raw.data;
  if (raw.name !== undefined) entry.name = String(raw.name);
  if (raw.lore !== undefined) entry.lore = asStringArray(raw.lore);
  if (typeof raw.strict === 'boolean') entry.strict = raw.strict;
  if (raw.expression !== undefined) entry.expression = String(raw.expression);
  if (raw.key !== undefined) entry.key = String(raw.key);
  if (raw.meta_type !== undefined) entry.meta_type = String(raw.meta_type);
  if (raw.value !== undefined) entry.value = String(raw.value);
  if (raw.location !== undefined) entry.location = String(raw.location);
  if (typeof raw.distance === 'number') entry.distance = raw.distance;
  if (typeof raw.level === 'boolean') entry.level = raw.level;
  if (raw.regex !== undefined) entry.regex = String(raw.regex);
  if (raw.success_commands !== undefined) entry.success_commands = asStringArray(raw.success_commands);
  if (raw.deny_commands !== undefined) entry.deny_commands = asStringArray(raw.deny_commands);
  entry.extraFields = collectExtra(raw, KNOWN_REQ_ENTRY_KEYS);
  return entry;
}

function parseRequirementBlock(raw: unknown): RequirementBlock | undefined {
  if (!isPlainObject(raw)) return undefined;
  const reqs: RequirementEntry[] = [];
  if (isPlainObject(raw.requirements)) {
    for (const [reqId, reqVal] of Object.entries(raw.requirements)) {
      reqs.push(parseRequirementEntry(reqId, reqVal));
    }
  }
  const block: RequirementBlock = {
    requirements: reqs,
  };
  if (typeof raw.minimum_requirements === 'number') block.minimum_requirements = raw.minimum_requirements;
  if (typeof raw.stop_at_success === 'boolean') block.stop_at_success = raw.stop_at_success;
  if (raw.deny_commands !== undefined) block.deny_commands = asStringArray(raw.deny_commands);
  block.extraFields = collectExtra(raw, KNOWN_REQ_BLOCK_KEYS);
  return block;
}

function parseItem(id: string, raw: unknown): MenuItem {
  if (!isPlainObject(raw)) {
    return { id, material: 'STONE' };
  }
  const item: MenuItem = {
    id,
    material: raw.material !== undefined ? String(raw.material) : 'STONE',
  };

  if (typeof raw.slot === 'number') item.slot = raw.slot;
  else if (typeof raw.slot === 'string' && /^\d+$/.test(raw.slot.trim())) {
    item.slot = Number(raw.slot.trim());
  }

  if (Array.isArray(raw.slots)) {
    item.slots = raw.slots.map((s) => (typeof s === 'number' ? s : String(s)));
  } else if (typeof raw.slots === 'string' || typeof raw.slots === 'number') {
    item.slots = [raw.slots];
  }

  if (typeof raw.priority === 'number') item.priority = raw.priority;
  if (typeof raw.amount === 'number') item.amount = raw.amount;
  if (raw.dynamic_amount !== undefined) item.dynamic_amount = String(raw.dynamic_amount);
  if (typeof raw.data === 'number') item.data = raw.data;
  else if (typeof raw.damage === 'number') item.data = raw.damage;
  if (typeof raw.update === 'boolean') item.update = raw.update;

  if (raw.display_name !== undefined) item.display_name = String(raw.display_name);
  else if (raw.name !== undefined) item.display_name = String(raw.name);

  if (raw.lore !== undefined) item.lore = asStringArray(raw.lore);

  // 1.14.1 fields
  if (typeof raw.lore_append_mode === 'string') {
    item.lore_append_mode = raw.lore_append_mode.toUpperCase() as LoreAppendMode;
  }
  if (raw.item_model !== undefined) item.item_model = String(raw.item_model);
  if (raw.tooltip_style !== undefined) item.tooltip_style = String(raw.tooltip_style);
  if (typeof raw.rarity === 'string') item.rarity = raw.rarity.toUpperCase() as ItemRarity;
  if (typeof raw.light_level === 'number') item.light_level = raw.light_level;
  if (typeof raw.model_data === 'number') item.model_data = raw.model_data;

  if (raw.nbt_byte !== undefined) item.nbt_byte = String(raw.nbt_byte);
  if (raw.nbt_bytes !== undefined) item.nbt_bytes = asStringArray(raw.nbt_bytes);
  if (raw.nbt_short !== undefined) item.nbt_short = String(raw.nbt_short);
  if (raw.nbt_shorts !== undefined) item.nbt_shorts = asStringArray(raw.nbt_shorts);
  if (raw.nbt_string !== undefined) item.nbt_string = String(raw.nbt_string);
  if (raw.nbt_strings !== undefined) item.nbt_strings = asStringArray(raw.nbt_strings);
  if (raw.nbt_int !== undefined) item.nbt_int = String(raw.nbt_int);
  if (raw.nbt_ints !== undefined) item.nbt_ints = asStringArray(raw.nbt_ints);

  // Meta
  if (raw.enchantments !== undefined) item.enchantments = asStringArray(raw.enchantments);
  if (raw.item_flags !== undefined) item.item_flags = asStringArray(raw.item_flags);
  if (typeof raw.hide_attributes === 'boolean') item.hide_attributes = raw.hide_attributes;
  if (typeof raw.hide_enchantments === 'boolean') item.hide_enchantments = raw.hide_enchantments;
  if (typeof raw.hide_effects === 'boolean') item.hide_effects = raw.hide_effects;
  if (typeof raw.hide_unbreakable === 'boolean') item.hide_unbreakable = raw.hide_unbreakable;
  if (typeof raw.unbreakable === 'boolean') item.unbreakable = raw.unbreakable;
  if (raw.rgb !== undefined) item.rgb = String(raw.rgb);
  if (raw.potion_effects !== undefined) item.potion_effects = asStringArray(raw.potion_effects);
  if (raw.banner_meta !== undefined) item.banner_meta = asStringArray(raw.banner_meta);
  if (raw.trim_material !== undefined) item.trim_material = String(raw.trim_material);
  if (raw.trim_pattern !== undefined) item.trim_pattern = String(raw.trim_pattern);
  if (raw.skull_owner !== undefined) item.skull_owner = String(raw.skull_owner);

  // Commands
  if (raw.click_commands !== undefined) item.click_commands = asStringArray(raw.click_commands);
  if (raw.left_click_commands !== undefined) item.left_click_commands = asStringArray(raw.left_click_commands);
  if (raw.right_click_commands !== undefined) item.right_click_commands = asStringArray(raw.right_click_commands);
  if (raw.shift_left_click_commands !== undefined) {
    item.shift_left_click_commands = asStringArray(raw.shift_left_click_commands);
  }
  if (raw.shift_right_click_commands !== undefined) {
    item.shift_right_click_commands = asStringArray(raw.shift_right_click_commands);
  }
  if (raw.middle_click_commands !== undefined) {
    item.middle_click_commands = asStringArray(raw.middle_click_commands);
  }

  // Requirements
  const reqKeys: RequirementTriggerKey[] = [
    'view_requirement',
    'click_requirement',
    'left_click_requirement',
    'right_click_requirement',
    'shift_left_click_requirement',
    'shift_right_click_requirement',
    'middle_click_requirement',
  ];
  for (const rk of reqKeys) {
    if (raw[rk] !== undefined) {
      const parsed = parseRequirementBlock(raw[rk]);
      if (parsed) item[rk] = parsed;
    }
  }

  item.extraFields = collectExtra(raw, KNOWN_ITEM_KEYS);
  return item;
}

export interface ParsedMenuEntry {
  name: string;
  menu: MenuConfig;
}

function parseSingleMenuRoot(
  root: Record<string, unknown>,
  warnings: string[]
): MenuConfig {
  const rawInvType =
    typeof root.inventory_type === 'string'
      ? (root.inventory_type.toUpperCase() as InventoryType)
      : 'CHEST';
  const inventory_type: InventoryType = INVENTORY_GEOMETRIES[rawInvType] ? rawInvType : 'CHEST';
  if (typeof root.inventory_type === 'string' && !INVENTORY_GEOMETRIES[rawInvType]) {
    warnings.push(`未知容器类型 "${root.inventory_type}"，已回退为 CHEST。`);
  }

  const size = getEffectiveSlotCount(
    inventory_type,
    typeof root.size === 'number' ? root.size : undefined
  );

  const items: MenuItem[] = [];
  if (isPlainObject(root.items)) {
    for (const [itemId, itemVal] of Object.entries(root.items)) {
      items.push(parseItem(itemId, itemVal));
    }
  }

  let open_command: string | string[] | undefined;
  if (typeof root.open_command === 'string') {
    open_command = root.open_command;
  } else if (Array.isArray(root.open_command)) {
    open_command = root.open_command.map(String);
  }

  return {
    menu_title: root.menu_title !== undefined ? String(root.menu_title) : '&8未命名菜单',
    open_command,
    register_command: typeof root.register_command === 'boolean' ? root.register_command : undefined,
    args: root.args !== undefined ? asStringArray(root.args) : undefined,
    args_usage_message:
      root.args_usage_message !== undefined ? String(root.args_usage_message) : undefined,
    inventory_type,
    size,
    update_interval: typeof root.update_interval === 'number' ? root.update_interval : undefined,
    parse_placeholders_after_arguments:
      typeof root.parse_placeholders_after_arguments === 'boolean'
        ? root.parse_placeholders_after_arguments
        : undefined,
    open_requirement: parseRequirementBlock(root.open_requirement),
    items,
    extraFields: collectExtra(root, KNOWN_MENU_KEYS),
  };
}

export function parseDeluxeMenusMultiYaml(
  yamlText: string,
  fallbackName = 'menu'
): { menus: ParsedMenuEntry[]; warnings: string[] } {
  const warnings: string[] = [];
  const doc = yamlLoad(yamlText);
  if (!isPlainObject(doc)) {
    throw new Error('YAML 根节点必须是一个对象（例如包含 menu_title 和 items）。');
  }

  if (isPlainObject(doc.gui_menus) && !doc.items && !doc.menu_title) {
    const entries = Object.entries(doc.gui_menus);
    if (entries.length === 0) {
      throw new Error('gui_menus 中没有任何菜单定义。');
    }
    const menus: ParsedMenuEntry[] = [];
    for (const [menuKey, candidate] of entries) {
      if (!isPlainObject(candidate)) {
        warnings.push(`跳过无效菜单项 gui_menus.${menuKey}。`);
        continue;
      }
      menus.push({
        name: menuKey,
        menu: parseSingleMenuRoot(candidate, warnings),
      });
    }
    if (menus.length === 0) {
      throw new Error('gui_menus 中没有可解析的有效菜单。');
    }
    warnings.push(`从 gui_menus 中提取了 ${menus.length} 个菜单。`);
    return { menus, warnings };
  }

  return {
    menus: [{ name: fallbackName, menu: parseSingleMenuRoot(doc, warnings) }],
    warnings,
  };
}

export function parseDeluxeMenuYaml(yamlText: string): { menu: MenuConfig; warnings: string[] } {
  const { menus, warnings } = parseDeluxeMenusMultiYaml(yamlText);
  return { menu: menus[0].menu, warnings };
}

function serializeRequirementEntry(entry: RequirementEntry): Record<string, unknown> {
  const out: Record<string, unknown> = {
    type: entry.type,
  };
  if (entry.permission) out.permission = entry.permission;
  if (entry.input !== undefined && entry.input !== '') out.input = entry.input;
  if (entry.output !== undefined && entry.output !== '') out.output = entry.output;
  if (entry.min !== undefined) out.min = entry.min;
  if (entry.max !== undefined) out.max = entry.max;
  if (entry.amount !== undefined && entry.amount !== '') out.amount = entry.amount;
  if (entry.material) out.material = entry.material;
  if (entry.data !== undefined) out.data = entry.data;
  if (entry.name) out.name = entry.name;
  if (entry.lore && entry.lore.length > 0) out.lore = entry.lore;
  if (entry.strict !== undefined) out.strict = entry.strict;
  if (entry.expression) out.expression = entry.expression;
  if (entry.key) out.key = entry.key;
  if (entry.meta_type) out.meta_type = entry.meta_type;
  if (entry.value !== undefined && entry.value !== '') out.value = entry.value;
  if (entry.location) out.location = entry.location;
  if (entry.distance !== undefined) out.distance = entry.distance;
  if (entry.level !== undefined) out.level = entry.level;
  if (entry.regex) out.regex = entry.regex;
  if (entry.success_commands && entry.success_commands.length > 0) {
    out.success_commands = entry.success_commands;
  }
  if (entry.deny_commands && entry.deny_commands.length > 0) {
    out.deny_commands = entry.deny_commands;
  }
  if (entry.extraFields) {
    Object.assign(out, entry.extraFields);
  }
  return out;
}

function serializeRequirementBlock(block?: RequirementBlock): Record<string, unknown> | undefined {
  if (!block) return undefined;
  if (
    block.requirements.length === 0 &&
    (!block.deny_commands || block.deny_commands.length === 0) &&
    !block.extraFields
  ) {
    return undefined;
  }
  const out: Record<string, unknown> = {};
  if (block.minimum_requirements !== undefined) {
    out.minimum_requirements = block.minimum_requirements;
  }
  if (block.stop_at_success !== undefined) {
    out.stop_at_success = block.stop_at_success;
  }
  const reqMap: Record<string, unknown> = {};
  block.requirements.forEach((req, idx) => {
    const key = req.id.trim() || `req_${idx + 1}`;
    reqMap[key] = serializeRequirementEntry(req);
  });
  out.requirements = reqMap;
  if (block.deny_commands && block.deny_commands.length > 0) {
    out.deny_commands = block.deny_commands;
  }
  if (block.extraFields) {
    Object.assign(out, block.extraFields);
  }
  return out;
}

function serializeItem(item: MenuItem): Record<string, unknown> {
  const out: Record<string, unknown> = {
    material: item.material || 'STONE',
  };

  if (item.slot !== undefined) out.slot = item.slot;
  if (item.slots && item.slots.length > 0) out.slots = item.slots;
  if (item.priority !== undefined) out.priority = item.priority;
  if (item.amount !== undefined && item.amount !== 1) out.amount = item.amount;
  if (item.dynamic_amount) out.dynamic_amount = item.dynamic_amount;
  if (item.data !== undefined && item.data !== 0) out.data = item.data;
  if (item.update !== undefined) out.update = item.update;

  if (item.display_name !== undefined && item.display_name !== '') {
    out.display_name = item.display_name;
  }
  if (item.lore && item.lore.length > 0) {
    out.lore = item.lore;
  }
  if (item.lore_append_mode) out.lore_append_mode = item.lore_append_mode;

  // 1.14.1 visual / component fields
  if (item.model_data !== undefined) out.model_data = item.model_data;
  if (item.item_model) out.item_model = item.item_model;
  if (item.tooltip_style) out.tooltip_style = item.tooltip_style;
  if (item.rarity) out.rarity = item.rarity;
  if (item.light_level !== undefined) out.light_level = item.light_level;

  if (item.nbt_byte) out.nbt_byte = item.nbt_byte;
  if (item.nbt_bytes && item.nbt_bytes.length > 0) out.nbt_bytes = item.nbt_bytes;
  if (item.nbt_short) out.nbt_short = item.nbt_short;
  if (item.nbt_shorts && item.nbt_shorts.length > 0) out.nbt_shorts = item.nbt_shorts;
  if (item.nbt_string) out.nbt_string = item.nbt_string;
  if (item.nbt_strings && item.nbt_strings.length > 0) out.nbt_strings = item.nbt_strings;
  if (item.nbt_int) out.nbt_int = item.nbt_int;
  if (item.nbt_ints && item.nbt_ints.length > 0) out.nbt_ints = item.nbt_ints;

  if (item.enchantments && item.enchantments.length > 0) out.enchantments = item.enchantments;
  if (item.item_flags && item.item_flags.length > 0) out.item_flags = item.item_flags;
  if (item.hide_attributes) out.hide_attributes = true;
  if (item.hide_enchantments) out.hide_enchantments = true;
  if (item.hide_effects) out.hide_effects = true;
  if (item.hide_unbreakable) out.hide_unbreakable = true;
  if (item.unbreakable) out.unbreakable = true;
  if (item.rgb) out.rgb = item.rgb;
  if (item.potion_effects && item.potion_effects.length > 0) out.potion_effects = item.potion_effects;
  if (item.banner_meta && item.banner_meta.length > 0) out.banner_meta = item.banner_meta;
  if (item.trim_material) out.trim_material = item.trim_material;
  if (item.trim_pattern) out.trim_pattern = item.trim_pattern;
  if (item.skull_owner) out.skull_owner = item.skull_owner;

  if (item.click_commands && item.click_commands.length > 0) out.click_commands = item.click_commands;
  if (item.left_click_commands && item.left_click_commands.length > 0) {
    out.left_click_commands = item.left_click_commands;
  }
  if (item.right_click_commands && item.right_click_commands.length > 0) {
    out.right_click_commands = item.right_click_commands;
  }
  if (item.shift_left_click_commands && item.shift_left_click_commands.length > 0) {
    out.shift_left_click_commands = item.shift_left_click_commands;
  }
  if (item.shift_right_click_commands && item.shift_right_click_commands.length > 0) {
    out.shift_right_click_commands = item.shift_right_click_commands;
  }
  if (item.middle_click_commands && item.middle_click_commands.length > 0) {
    out.middle_click_commands = item.middle_click_commands;
  }

  const reqKeys: RequirementTriggerKey[] = [
    'view_requirement',
    'click_requirement',
    'left_click_requirement',
    'right_click_requirement',
    'shift_left_click_requirement',
    'shift_right_click_requirement',
    'middle_click_requirement',
  ];
  for (const rk of reqKeys) {
    const serialized = serializeRequirementBlock(item[rk]);
    if (serialized) out[rk] = serialized;
  }

  if (item.extraFields) {
    Object.assign(out, item.extraFields);
  }
  return out;
}

export interface SerializeYamlOptions {
  includeComments?: boolean;
}

const TOP_LEVEL_COMMENTS: Record<string, string> = {
  menu_title: '# 菜单标题（支持 & 色号与 &#RRGGBB 十六进制颜色）',
  open_command: '# 打开该菜单的命令（多个别名可用列表，注意不要与其他菜单重复）',
  register_command: '# 是否注册为服务端命令（开启后支持 Tab 补全和 args 参数）',
  args: '# 命令参数列表，可在菜单内用 {参数名} 或 {0} 引用',
  args_usage_message: '# 玩家缺少参数时发送的用法提示',
  parse_placeholders_after_arguments:
    '# [1.14.1安全选项] false=先解析占位符再替换参数(防注入)；true=兼容旧顺序',
  inventory_type: '# 容器类型（默认 CHEST，可选 HOPPER/ANVIL/DISPENSER/BREWING 等）',
  size: '# 格子数量（仅 CHEST 生效：9/18/27/36/45/54，槽位编号从 0 开始）',
  update_interval: '# 自动刷新间隔（秒），配合物品 update: true 定时刷新占位符',
  open_requirement: '# 打开菜单前的准入校验条件（不满足将执行 deny_commands）',
  items: '# 菜单物品定义（同槽位多个状态请设置不同 priority 配合 view_requirement）',
};

const ITEM_FIELD_INLINE_COMMENTS: Record<string, string> = {
  slot: '单个槽位编号（从 0 开始）',
  slots: '多槽位列表，支持范围语法如 0-8',
  priority: '同槽位优先级（数字越小越先判定）',
  amount: '物品堆叠数量 (1-64)',
  update: '随菜单 update_interval 定时刷新此物品',
  dynamic_amount: '使用占位符动态计算堆叠数量',
  lore_append_mode: '1.14.1 外部物品 Lore 合并模式 (IGNORE/OVERRIDE/TOP/BOTTOM)',
  item_model: '1.14.1+ / MC 1.21.2+ 自定义物品模型命名空间（需客户端资源包）',
  tooltip_style: '1.14.1+ / MC 1.21.2+ 自定义悬浮框样式（需客户端资源包）',
  rarity: '1.14.1+ / MC 1.20.5+ 稀有度（COMMON/UNCOMMON/RARE/EPIC）',
  light_level: '1.14.1+ 光源方块亮度等级 (0-15)',
  model_data: 'CustomModelData 自定义模型编号',
  nbt_byte: '1.14.1+ 自定义 Byte NBT (格式 Key:Value)',
  nbt_bytes: '1.14.1+ 自定义 Byte NBT 列表',
  nbt_short: '1.14.1+ 自定义 Short NBT (格式 Key:Value)',
  nbt_shorts: '1.14.1+ 自定义 Short NBT 列表',
  nbt_string: '自定义 String NBT (格式 Key:Value)',
  nbt_int: '自定义 Int NBT (格式 Key:Value)',
  enchantments: '附魔列表（格式: 附魔名;等级）',
  item_flags: '隐藏提示标签（如 HIDE_ENCHANTS / HIDE_ATTRIBUTES）',
  unbreakable: '设为不可破坏物品',
  trim_material: '盔甲纹饰材质（需与 trim_pattern 同时设置）',
  trim_pattern: '盔甲纹饰图案（需与 trim_material 同时设置）',
  banner_meta: '旗帜图案叠加（格式: 颜色;图案）',
  click_commands: '任意点击时执行的动作列表',
  left_click_commands: '左键点击时执行的动作列表',
  right_click_commands: '右键点击时执行的动作列表',
  view_requirement: '物品可见条件（不满足时会跳过此优先级并检查下一个物品）',
  click_requirement: '任意点击前校验的条件组',
  left_click_requirement: '左键点击前校验的条件组',
  right_click_requirement: '右键点击前校验的条件组',
};

function annotateDeluxeMenuYaml(rawYaml: string): string {
  const header = [
    '# ====================================================================',
    '# DeluxeMenus 1.14.1 菜单配置文件',
    '# 使用「DeluxeMenus 可视化 UI 编辑器」生成（槽位编号从 0 开始）',
    '# ====================================================================',
  ];

  const lines = rawYaml.split('\n');
  const out: string[] = [...header];

  for (const line of lines) {
    // Match top-level keys (0 indent)
    const topMatch = /^([a-zA-Z0-9_]+):(.*)$/.exec(line);
    if (topMatch) {
      const key = topMatch[1];
      if (TOP_LEVEL_COMMENTS[key]) {
        if (key === 'items') out.push('');
        out.push(TOP_LEVEL_COMMENTS[key]);
      }
      out.push(line);
      continue;
    }

    // Match item property keys (4 spaces indent under items.<id>.)
    const itemPropMatch = /^    ([a-zA-Z0-9_]+):(.*)$/.exec(line);
    if (itemPropMatch) {
      const key = itemPropMatch[1];
      const comment = ITEM_FIELD_INLINE_COMMENTS[key];
      if (comment && !line.includes('#')) {
        // Put comment on preceding line for nested blocks (e.g. view_requirement:) or scalar lines
        out.push(`    # ${comment}`);
      }
    }

    out.push(line);
  }

  return out.join('\n');
}

export function serializeDeluxeMenuYaml(
  menu: MenuConfig,
  options: SerializeYamlOptions = {}
): string {
  const { includeComments = true } = options;
  const out: Record<string, unknown> = {
    menu_title: menu.menu_title,
  };

  if (
    menu.open_command !== undefined &&
    (typeof menu.open_command === 'string'
      ? menu.open_command.trim() !== ''
      : menu.open_command.length > 0)
  ) {
    out.open_command = menu.open_command;
  }
  if (menu.register_command !== undefined) out.register_command = menu.register_command;
  if (menu.args && menu.args.length > 0) out.args = menu.args;
  if (menu.args_usage_message) out.args_usage_message = menu.args_usage_message;
  if (menu.parse_placeholders_after_arguments !== undefined) {
    out.parse_placeholders_after_arguments = menu.parse_placeholders_after_arguments;
  }

  if (menu.inventory_type && menu.inventory_type !== 'CHEST') {
    out.inventory_type = menu.inventory_type;
  }
  if (menu.inventory_type === 'CHEST') {
    out.size = getEffectiveSlotCount('CHEST', menu.size);
  }
  if (menu.update_interval !== undefined && menu.update_interval > 0) {
    out.update_interval = menu.update_interval;
  }

  const openReq = serializeRequirementBlock(menu.open_requirement);
  if (openReq) {
    out.open_requirement = openReq;
  }

  if (menu.extraFields) {
    Object.assign(out, menu.extraFields);
  }

  const itemsObj: Record<string, unknown> = {};
  const usedIds = new Set<string>();
  menu.items.forEach((item, idx) => {
    let key = item.id.trim() || `item_${idx + 1}`;
    while (usedIds.has(key)) {
      key = `${key}_${idx + 1}`;
    }
    usedIds.add(key);
    itemsObj[key] = serializeItem(item);
  });
  out.items = itemsObj;

  const raw = yamlDump(out, {
    indent: 2,
    lineWidth: -1,
    noRefs: true,
  });

  return includeComments ? annotateDeluxeMenuYaml(raw) : raw;
}

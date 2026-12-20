export type InventoryType =
  | 'CHEST'
  | 'ANVIL'
  | 'BARREL'
  | 'BEACON'
  | 'BLAST_FURNACE'
  | 'BREWING'
  | 'CARTOGRAPHY'
  | 'DISPENSER'
  | 'DROPPER'
  | 'ENCHANTING'
  | 'ENDER_CHEST'
  | 'FURNACE'
  | 'GRINDSTONE'
  | 'HOPPER'
  | 'LOOM'
  | 'PLAYER'
  | 'SHULKER_BOX'
  | 'SMOKER'
  | 'WORKBENCH';

export type LoreAppendMode = 'IGNORE' | 'OVERRIDE' | 'TOP' | 'BOTTOM';
export type ItemRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC';

export type RequirementType =
  | 'has permission'
  | '!has permission'
  | 'has money'
  | '!has money'
  | 'has item'
  | '!has item'
  | 'has exp'
  | '!has exp'
  | 'has meta'
  | '!has meta'
  | 'string equals'
  | 'string equals ignorecase'
  | 'string contains'
  | 'string length'
  | 'regex matches'
  | 'javascript'
  | '>'
  | '>='
  | '<'
  | '<='
  | '=='
  | '!='
  | 'is near'
  | (string & {});

export interface RequirementEntry {
  id: string;
  type: RequirementType;
  permission?: string;
  input?: string;
  output?: string | number;
  min?: number;
  max?: number;
  amount?: number | string;
  material?: string;
  data?: number;
  name?: string;
  lore?: string[];
  strict?: boolean;
  expression?: string;
  key?: string;
  meta_type?: 'STRING' | 'INTEGER' | 'DOUBLE' | 'LONG' | 'BOOLEAN' | string;
  value?: string;
  location?: string;
  distance?: number;
  level?: boolean;
  regex?: string;
  success_commands?: string[];
  deny_commands?: string[];
  extraFields?: Record<string, unknown>;
}

export interface RequirementBlock {
  minimum_requirements?: number;
  stop_at_success?: boolean;
  requirements: RequirementEntry[];
  deny_commands?: string[];
  extraFields?: Record<string, unknown>;
}

export type ClickTriggerKey =
  | 'click_commands'
  | 'left_click_commands'
  | 'right_click_commands'
  | 'shift_left_click_commands'
  | 'shift_right_click_commands'
  | 'middle_click_commands';

export type RequirementTriggerKey =
  | 'view_requirement'
  | 'click_requirement'
  | 'left_click_requirement'
  | 'right_click_requirement'
  | 'shift_left_click_requirement'
  | 'shift_right_click_requirement'
  | 'middle_click_requirement';

export interface MenuItem {
  id: string;
  material: string;
  slot?: number;
  slots?: Array<number | string>;
  priority?: number;
  amount?: number;
  dynamic_amount?: string;
  data?: number;
  update?: boolean;
  display_name?: string;
  lore?: string[];

  // DeluxeMenus 1.14.1+ fields
  lore_append_mode?: LoreAppendMode;
  item_model?: string;
  tooltip_style?: string;
  rarity?: ItemRarity;
  light_level?: number;
  model_data?: number;
  nbt_byte?: string;
  nbt_bytes?: string[];
  nbt_short?: string;
  nbt_shorts?: string[];
  nbt_string?: string;
  nbt_strings?: string[];
  nbt_int?: string;
  nbt_ints?: string[];

  // Item meta / visual
  enchantments?: string[];
  item_flags?: string[];
  hide_attributes?: boolean;
  hide_enchantments?: boolean;
  hide_effects?: boolean;
  hide_unbreakable?: boolean;
  unbreakable?: boolean;
  rgb?: string;
  potion_effects?: string[];
  banner_meta?: string[];
  trim_material?: string;
  trim_pattern?: string;
  skull_owner?: string;

  // Actions
  click_commands?: string[];
  left_click_commands?: string[];
  right_click_commands?: string[];
  shift_left_click_commands?: string[];
  shift_right_click_commands?: string[];
  middle_click_commands?: string[];

  // Requirements
  view_requirement?: RequirementBlock;
  click_requirement?: RequirementBlock;
  left_click_requirement?: RequirementBlock;
  right_click_requirement?: RequirementBlock;
  shift_left_click_requirement?: RequirementBlock;
  shift_right_click_requirement?: RequirementBlock;
  middle_click_requirement?: RequirementBlock;

  extraFields?: Record<string, unknown>;
}

export interface MenuConfig {
  menu_title: string;
  open_command?: string | string[];
  register_command?: boolean;
  args?: string[];
  args_usage_message?: string;
  inventory_type: InventoryType;
  size: number;
  update_interval?: number;
  parse_placeholders_after_arguments?: boolean;
  open_requirement?: RequirementBlock;
  items: MenuItem[];
  extraFields?: Record<string, unknown>;
}

export interface MenuDocument {
  docId: string;
  fileName: string;
  config: MenuConfig;
}

export const ACTION_TAG_PRESETS: Array<{
  tag: string;
  label: string;
  example: string;
  hint: string;
}> = [
  { tag: '[message]', label: '发送消息', example: '[message] &a欢迎打开菜单！', hint: '向触发玩家发送聊天消息（支持 & / &#HEX）' },
  { tag: '[minimessage]', label: 'MiniMessage消息(仅聊天)', example: '[minimessage] &#38BDF8提示：建议使用通用 &#HEX 渐变', hint: '仅 Paper/Adventure 聊天消息支持；menu_title/物品名/Lore 请勿使用 <gradient>' },
  { tag: '[player]', label: '玩家执行指令', example: '[player] spawn', hint: '以玩家身份执行命令（不带斜杠）' },
  { tag: '[console]', label: '控制台执行指令', example: '[console] give %player_name% diamond 1', hint: '以后台控制台权限执行命令' },
  { tag: '[openguimenu]', label: '打开其他菜单', example: '[openguimenu] shop', hint: '切换到另一个 DeluxeMenus 菜单' },
  { tag: '[close]', label: '关闭菜单', example: '[close]', hint: '关闭当前 GUI 界面' },
  { tag: '[refresh]', label: '刷新当前菜单', example: '[refresh]', hint: '刷新物品占位符与优先级可见性' },
  { tag: '[sound]', label: '播放音效', example: '[sound] UI_BUTTON_CLICK 1 1', hint: '格式: [sound] 音效名 音量 音调' },
  { tag: '[meta]', label: '1.14.1 Metadata', example: '[meta] set clicks INTEGER 1', hint: '1.14.1 PDC 数据操作: set/remove/add/subtract/switch <key> <type> <val>' },
  { tag: '[takemoney]', label: '扣除金币', example: '[takemoney] 100', hint: '通过 Vault 扣除玩家金币' },
  { tag: '[givemoney]', label: '给予金币', example: '[givemoney] 100', hint: '通过 Vault 给予玩家金币' },
  { tag: '[giveexp]', label: '给予经验', example: '[giveexp] 10L', hint: '数字后加 L 表示等级，不加表示经验值' },
  { tag: '[takeexp]', label: '扣除经验', example: '[takeexp] 5L', hint: '数字后加 L 表示等级，不加表示经验值' },
  { tag: '[connect]', label: '跨服传送', example: '[connect] survival', hint: 'BungeeCord / Velocity 跨服切换子服' },
  { tag: '[broadcast]', label: '全服广播', example: '[broadcast] &e%player_name% 领取了奖励！', hint: '向全服在线玩家发送消息' },
  { tag: '[minibroadcast]', label: 'MiniMessage广播', example: '[minibroadcast] <gold>%player_name%</gold> 升级了！', hint: '使用 MiniMessage 格式全服广播' },
  { tag: '[commandevent]', label: '触发命令事件', example: '[commandevent] warp hub', hint: '触发 PlayerCommandPreprocessEvent' },
  { tag: '[json]', label: 'JSON文本消息', example: '[json] {"text":"点击打开官网","color":"aqua"}', hint: '发送原始 Tellraw JSON 消息' },
];

export const ITEM_FLAGS_LIST = [
  'HIDE_ATTRIBUTES',
  'HIDE_ENCHANTS',
  'HIDE_UNBREAKABLE',
  'HIDE_POTION_EFFECTS',
  'HIDE_DYE',
  'HIDE_PLACED_ON',
  'HIDE_DESTROYS',
  'HIDE_ARMOR_TRIM',
  'HIDE_ADDITIONAL_TOOLTIP',
] as const;

export const COMMON_REQUIREMENT_TYPES: Array<{
  type: RequirementType;
  label: string;
  desc: string;
}> = [
  { type: 'has permission', label: '拥有权限', desc: '检查玩家是否拥有指定权限节点' },
  { type: '!has permission', label: '没有权限', desc: '检查玩家是否不拥有指定权限节点' },
  { type: 'has money', label: '拥有足够金币', desc: '检查 Vault 经济余额（amount）' },
  { type: '!has money', label: '金币不足', desc: '检查 Vault 经济余额是否低于指定值' },
  { type: 'has item', label: '背包拥有物品', desc: '检查玩家背包是否包含指定材质和数量' },
  { type: 'has meta', label: '拥有 Metadata (1.14.1)', desc: '检查 PDC Metadata 键值对（key / meta_type / value）' },
  { type: 'string length', label: '字符串长度 (1.14.1)', desc: '1.14.1 新增：校验 input 长度是否在 min ~ max 之间' },
  { type: 'string equals', label: '字符串精确匹配', desc: '比较 input 与 output 是否完全相等' },
  { type: 'string equals ignorecase', label: '字符串忽略大小写匹配', desc: '比较 input 与 output（忽略大小写）' },
  { type: 'string contains', label: '字符串包含', desc: '检查 input 是否包含 output' },
  { type: 'regex matches', label: '正则匹配', desc: '使用 Java 正则表达式校验 input' },
  { type: '>', label: '数值大于 (>)', desc: '判断数值 input > output' },
  { type: '>=', label: '数值大于等于 (>=)', desc: '判断数值 input >= output' },
  { type: '<', label: '数值小于 (<)', desc: '判断数值 input < output' },
  { type: '<=', label: '数值小于等于 (<=)', desc: '判断数值 input <= output' },
  { type: '==', label: '数值等于 (==)', desc: '判断数值 input == output' },
  { type: '!=', label: '数值不等于 (!=)', desc: '判断数值 input != output' },
  { type: 'javascript', label: 'JavaScript 表达式', desc: '执行 Nashorn/JS 布尔表达式，例如 %player_level% >= 10' },
];

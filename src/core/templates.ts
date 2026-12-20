import type { MenuConfig } from './types';

export interface MenuTemplate {
  id: string;
  name: string;
  description: string;
  config: MenuConfig;
}

export const MENU_TEMPLATES: MenuTemplate[] = [
  {
    id: 'hub-1141',
    name: '主城综合菜单 (DM 1.14.1 示例)',
    description: '包含多槽位边框、1.14.1 item_model/tooltip_style/rarity、[meta] 统计与 priority 条件切换示例',
    config: {
      menu_title: '&#38BDF8&l✦ &#5BB2FA&l星&#7EA6FC&l穹&#A195FD&l主&#C084FC&l城&#C084FC&l导&#C084FC&l航 &#38BDF8&l✦',
      open_command: 'dmtest',
      register_command: true,
      args: ['target'],
      args_usage_message: '&c用法: /menu [玩家名]',
      parse_placeholders_after_arguments: false,
      inventory_type: 'CHEST',
      size: 54,
      update_interval: 2,
      items: [
        {
          id: 'border_glass',
          material: 'CYAN_STAINED_GLASS_PANE',
          slots: ['0-3', '5-8', '45-48', '50-53', 9, 17, 18, 26, 27, 35, 36, 44],
          display_name: '&r',
          item_flags: ['HIDE_ADDITIONAL_TOOLTIP'],
        },
        {
          id: 'player_profile',
          material: 'head-%player_name%',
          slot: 4,
          update: true,
          display_name: '&#38BDF8&l%player_name% 的个人名片',
          rarity: 'RARE',
          lore: [
            '&8&m------------------------',
            '&7金币余额: &e%vault_eco_balance_formatted%',
            '&7累计点击测试: &b%deluxemenus_meta_menu_clicks_INTEGER_0% 次',
            '&7在线时长: &a%statistic_time_played%',
            '&8&m------------------------',
            '&e▶ 左键点击记录一次 [meta] 计数',
          ],
          left_click_commands: [
            '[meta] add menu_clicks INTEGER 1',
            '[sound] ENTITY_EXPERIENCE_ORB_PICKUP 1 1.2',
            '[refresh]',
          ],
        },
        {
          id: 'survival_warp',
          material: 'GRASS_BLOCK',
          slot: 20,
          display_name: '&a&l生存世界 &7[传送]',
          rarity: 'UNCOMMON',
          item_model: 'minecraft:grass_block',
          lore: [
            '&7前往纯净生电/建筑生存区',
            '',
            '&f当前人数: &a%bungee_survival%',
            '&e▶ 左键: 立即传送',
            '&b▶ 右键: 查看世界规则',
          ],
          left_click_commands: [
            '[close]',
            '[connect] survival',
          ],
          right_click_commands: [
            '[minimessage] <green>生存区规则：禁止恶意破坏与外挂！</green>',
            '[sound] UI_BUTTON_CLICK 1 1',
          ],
        },
        {
          id: 'vip_reward_ready',
          material: 'NETHER_STAR',
          slot: 22,
          priority: 1,
          display_name: '&#FACC15&l★ 每日 VIP 礼盒（可领取）',
          rarity: 'EPIC',
          enchantments: ['UNBREAKING;1'],
          item_flags: ['HIDE_ENCHANTS'],
          lore: [
            '&7你拥有 VIP 专属权限！',
            '&7点击立即领取今日宝石奖励',
            '',
            '&a✔ 满足条件: vip.daily',
          ],
          view_requirement: {
            requirements: [
              {
                id: 'has_vip',
                type: 'has permission',
                permission: 'vip.daily',
              },
            ],
          },
          click_requirement: {
            requirements: [
              {
                id: 'enough_money_fee',
                type: '>=',
                input: '%vault_eco_balance%',
                output: 100,
                deny_commands: [
                  '[message] &c需要至少 100 金币手续费！',
                  '[sound] ENTITY_VILLAGER_NO 1 1',
                ],
              },
            ],
          },
          click_commands: [
            '[takemoney] 100',
            '[console] give %player_name% diamond 3',
            '[message] &a成功领取每日 VIP 礼盒！',
            '[sound] ENTITY_PLAYER_LEVELUP 1 1',
            '[close]',
          ],
        },
        {
          id: 'vip_reward_locked',
          material: 'BARRIER',
          slot: 22,
          priority: 2,
          display_name: '&c&l✖ 每日 VIP 礼盒（未解锁）',
          lore: [
            '&7需要 &evip.daily &7权限才可领取',
            '&8（此槽位通过 priority=2 兜底显示）',
          ],
          click_commands: ['[sound] BLOCK_NOTE_BLOCK_BASS 1 0.8'],
        },
        {
          id: 'custom_shop',
          material: 'EMERALD',
          slot: 24,
          display_name: '&b&l系统商店',
          model_data: 10086,
          lore_append_mode: 'BOTTOM',
          lore: [
            '&7购买建筑材料、附魔书与特殊道具',
            '',
            '&e▶ 点击打开商店菜单',
          ],
          click_commands: ['[openguimenu] shop'],
        },
        {
          id: 'close_btn',
          material: 'RED_STAINED_GLASS_PANE',
          slot: 49,
          display_name: '&c&l关闭菜单',
          lore: ['&7点击退出当前界面'],
          click_commands: ['[close]'],
        },
      ],
    },
  },
  {
    id: 'rename-string-length',
    name: '输入校验菜单 (1.14.1 string length)',
    description: '演示 open_requirement + args + 1.14.1 新增 string length 长度校验',
    config: {
      menu_title: '&8称号修改确认: &b{0}',
      open_command: 'settitle',
      register_command: true,
      args: ['title'],
      args_usage_message: '&c请输入称号内容: /settitle <2-12字符>',
      parse_placeholders_after_arguments: false,
      inventory_type: 'HOPPER',
      size: 5,
      open_requirement: {
        requirements: [
          {
            id: 'check_len',
            type: 'string length',
            input: '{title}',
            min: 2,
            max: 12,
            deny_commands: ['[message] &c称号长度必须在 2 到 12 个字符之间！'],
          },
        ],
      },
      items: [
        {
          id: 'confirm',
          material: 'LIME_DYE',
          slot: 1,
          display_name: '&a&l确认设置称号: {title}',
          rarity: 'RARE',
          lore: ['&7消耗 &e500 金币 &7立即应用'],
          click_commands: [
            '[takemoney] 500',
            '[meta] set custom_title STRING {title}',
            '[message] &a称号已保存为: &f{title}',
            '[close]',
          ],
        },
        {
          id: 'cancel',
          material: 'RED_DYE',
          slot: 3,
          display_name: '&c&l取消',
          click_commands: ['[close]'],
        },
      ],
    },
  },
  {
    id: 'blank-27',
    name: '空白 27 格小箱子菜单',
    description: '从零开始自由拖拽绘制的干净模板',
    config: {
      menu_title: '&8新建菜单',
      open_command: 'mymenu',
      register_command: true,
      inventory_type: 'CHEST',
      size: 27,
      items: [],
    },
  },
];

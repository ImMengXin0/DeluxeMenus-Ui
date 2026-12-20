import { HAS_MINIMESSAGE_PATTERN, convertMiniMessageToLegacy } from './mcColors';
import { assignSlotsToItem, resolveItemSlots } from './slots';
import type { MenuDocument, MenuItem } from './types';

export type LintSeverity = 'error' | 'warn' | 'info';

export type LintFixKind =
  | 'deprecated_hide_flags'
  | 'minimessage_title'
  | 'minimessage_item_text'
  | 'clamp_oob_slots'
  | 'enable_update_interval'
  | 'clear_resourcepack_fields';

export interface LintIssue {
  id: string;
  severity: LintSeverity;
  docId: string;
  fileName: string;
  itemId?: string;
  slot?: number;
  title: string;
  detail: string;
  fixKind?: LintFixKind;
  fixLabel?: string;
}

const DEPRECATED_FLAG_MAP: Array<{
  prop: 'hide_enchantments' | 'hide_attributes' | 'hide_effects' | 'hide_unbreakable';
  flag: string;
}> = [
  { prop: 'hide_enchantments', flag: 'HIDE_ENCHANTS' },
  { prop: 'hide_attributes', flag: 'HIDE_ATTRIBUTES' },
  { prop: 'hide_effects', flag: 'HIDE_POTION_EFFECTS' },
  { prop: 'hide_unbreakable', flag: 'HIDE_UNBREAKABLE' },
];

function getOpenCommands(doc: MenuDocument): string[] {
  const oc = doc.config.open_command;
  if (!oc) return [];
  return Array.isArray(oc)
    ? oc.map((c) => c.trim().toLowerCase()).filter(Boolean)
    : [oc.trim().toLowerCase()].filter(Boolean);
}

function getAllCommands(item: MenuItem): string[] {
  return [
    ...(item.click_commands ?? []),
    ...(item.left_click_commands ?? []),
    ...(item.right_click_commands ?? []),
    ...(item.shift_left_click_commands ?? []),
    ...(item.shift_right_click_commands ?? []),
    ...(item.middle_click_commands ?? []),
  ];
}

export function validateWorkspace(docs: MenuDocument[]): LintIssue[] {
  const issues: LintIssue[] = [];

  // Build known menu names (both filename without .yml and open_command aliases)
  const knownMenuNames = new Set<string>();
  const commandOwners = new Map<string, MenuDocument[]>();

  for (const doc of docs) {
    const base = doc.fileName.replace(/\.(yml|yaml)$/i, '').toLowerCase();
    knownMenuNames.add(base);
    for (const cmd of getOpenCommands(doc)) {
      const list = commandOwners.get(cmd) ?? [];
      list.push(doc);
      commandOwners.set(cmd, list);
    }
  }

  // 1. Cross-menu open_command conflicts
  for (const [cmd, owners] of commandOwners.entries()) {
    if (owners.length > 1) {
      for (const owner of owners) {
        issues.push({
          id: `cmd_dup_${cmd}_${owner.docId}`,
          severity: 'error',
          docId: owner.docId,
          fileName: owner.fileName,
          title: `打开命令 /${cmd} 冲突`,
          detail: `多个菜单同时占用了 open_command: ${cmd}（${owners.map((d) => d.fileName).join('、')}），DeluxeMenus 会跳过重复注册。`,
        });
      }
    }
  }

  for (const doc of docs) {
    const cfg = doc.config;

    // 2. MiniMessage tags in menu_title
    if (HAS_MINIMESSAGE_PATTERN.test(cfg.menu_title)) {
      issues.push({
        id: `mm_title_${doc.docId}`,
        severity: 'warn',
        docId: doc.docId,
        fileName: doc.fileName,
        title: 'menu_title 含 MiniMessage 标签',
        detail: 'DeluxeMenus 默认不解析 menu_title 中的 <gradient>/<b> 等标签，游戏内可能原样显示源码。',
        fixKind: 'minimessage_title',
        fixLabel: '转为 &#HEX',
      });
    }

    // Check item IDs, slots, priorities, deprecated flags, MiniMessage, update, openguimenu
    const seenIds = new Map<string, number>();
    const slotPriorityMap = new Map<string, string[]>();
    let hasUpdateItem = false;

    for (const item of cfg.items) {
      const count = (seenIds.get(item.id) ?? 0) + 1;
      seenIds.set(item.id, count);
      if (count > 1 || !item.id.trim()) {
        issues.push({
          id: `dup_id_${doc.docId}_${item.id}_${count}`,
          severity: 'error',
          docId: doc.docId,
          fileName: doc.fileName,
          itemId: item.id,
          title: item.id.trim() ? `物品 ID 重复: ${item.id}` : '存在空物品 ID',
          detail: 'YAML items 下的每个键名必须唯一，重复键会导致配置互相覆盖。',
        });
      }

      if (item.update) hasUpdateItem = true;

      // Deprecated hide_* flags
      const usedDeprecated = DEPRECATED_FLAG_MAP.filter((m) => item[m.prop]);
      if (usedDeprecated.length > 0) {
        issues.push({
          id: `dep_hide_${doc.docId}_${item.id}`,
          severity: 'warn',
          docId: doc.docId,
          fileName: doc.fileName,
          itemId: item.id,
          slot: resolveItemSlots(item)[0],
          title: `物品 ${item.id} 使用了已废弃的 hide_* 选项`,
          detail: `检测到 ${usedDeprecated.map((d) => d.prop).join(', ')}，DeluxeMenus 1.14.1 建议改用 item_flags: [${usedDeprecated.map((d) => d.flag).join(', ')}]。`,
          fixKind: 'deprecated_hide_flags',
          fixLabel: '迁移到 item_flags',
        });
      }

      // MiniMessage tags in display_name / lore
      const nameHasMm = item.display_name ? HAS_MINIMESSAGE_PATTERN.test(item.display_name) : false;
      const loreHasMm = (item.lore ?? []).some((l) => HAS_MINIMESSAGE_PATTERN.test(l));
      if (nameHasMm || loreHasMm) {
        issues.push({
          id: `mm_item_${doc.docId}_${item.id}`,
          severity: 'warn',
          docId: doc.docId,
          fileName: doc.fileName,
          itemId: item.id,
          slot: resolveItemSlots(item)[0],
          title: `物品 ${item.id} 名称/Lore 含 MiniMessage 标签`,
          detail: '标准 Spigot/Paper DeluxeMenus 默认仅解析 & 与 &#RRGGBB 颜色代码。',
          fixKind: 'minimessage_item_text',
          fixLabel: '转为 &#HEX',
        });
      }

      // Slot bounds & priority collision
      const slots = resolveItemSlots(item);
      const oob = slots.filter((s) => s >= cfg.size);
      if (oob.length > 0) {
        issues.push({
          id: `oob_${doc.docId}_${item.id}`,
          severity: 'error',
          docId: doc.docId,
          fileName: doc.fileName,
          itemId: item.id,
          slot: oob[0],
          title: `物品 ${item.id} 槽位越界`,
          detail: `当前容器共 ${cfg.size} 格（0~${cfg.size - 1}），但该物品占用了越界槽位：${oob.join(', ')}。`,
          fixKind: 'clamp_oob_slots',
          fixLabel: '移除越界槽位',
        });
      }

      for (const s of slots) {
        const key = `${s}:${item.priority ?? 0}`;
        const list = slotPriorityMap.get(key) ?? [];
        list.push(item.id);
        slotPriorityMap.set(key, list);
      }

      // Resource pack hints
      if (item.tooltip_style || item.item_model) {
        issues.push({
          id: `rp_${doc.docId}_${item.id}`,
          severity: 'info',
          docId: doc.docId,
          fileName: doc.fileName,
          itemId: item.id,
          slot: slots[0],
          title: `物品 ${item.id} 依赖客户端资源包字段`,
          detail: `已设置 ${[item.item_model ? `item_model: ${item.item_model}` : '', item.tooltip_style ? `tooltip_style: ${item.tooltip_style}` : ''].filter(Boolean).join(' / ')}；若无对应资源包贴图，游戏内会显示紫黑块。`,
          fixKind: 'clear_resourcepack_fields',
          fixLabel: '清空这些字段',
        });
      }

      // Check [openguimenu] targets when workspace has multiple menus
      if (docs.length > 1) {
        for (const cmd of getAllCommands(item)) {
          const m = /^\[openguimenu\]\s+([^\s]+)/i.exec(cmd.trim());
          if (m) {
            const targetName = m[1].toLowerCase();
            if (!knownMenuNames.has(targetName) && !targetName.includes('%')) {
              issues.push({
                id: `ogm_${doc.docId}_${item.id}_${targetName}`,
                severity: 'info',
                docId: doc.docId,
                fileName: doc.fileName,
                itemId: item.id,
                slot: slots[0],
                title: `[openguimenu] 目标未在工作区打开`,
                detail: `物品 ${item.id} 尝试打开菜单 "${m[1]}"，当前工作区未找到同名标签页（若服务器上已有该菜单可忽略）。`,
              });
            }
          }
        }
      }
    }

    // Same slot + same priority collisions
    for (const [key, itemIds] of slotPriorityMap.entries()) {
      if (itemIds.length > 1) {
        const [slotStr, priStr] = key.split(':');
        issues.push({
          id: `pri_dup_${doc.docId}_${key}`,
          severity: 'warn',
          docId: doc.docId,
          fileName: doc.fileName,
          slot: Number(slotStr),
          title: `槽位 #${slotStr} 存在相同优先级 (p=${priStr})`,
          detail: `物品 ${itemIds.join('、')} 同时占用槽位 #${slotStr} 且 priority 相同，建议错开优先级配合 view_requirement 使用。`,
        });
      }
    }

    // update: true without update_interval
    if (hasUpdateItem && (!cfg.update_interval || cfg.update_interval <= 0)) {
      issues.push({
        id: `upd_int_${doc.docId}`,
        severity: 'warn',
        docId: doc.docId,
        fileName: doc.fileName,
        title: '有物品开启 update 但菜单未设置刷新间隔',
        detail: '需在菜单设置中配置 update_interval（秒 > 0），否则 update: true 不会定时刷新占位符。',
        fixKind: 'enable_update_interval',
        fixLabel: '设为 2 秒',
      });
    }
  }

  const order: Record<LintSeverity, number> = { error: 0, warn: 1, info: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

export function applyLintFix(docs: MenuDocument[], issue: LintIssue): MenuDocument[] {
  if (!issue.fixKind) return docs;

  return docs.map((doc) => {
    if (doc.docId !== issue.docId) return doc;
    const cfg = doc.config;

    switch (issue.fixKind) {
      case 'minimessage_title':
        return {
          ...doc,
          config: { ...cfg, menu_title: convertMiniMessageToLegacy(cfg.menu_title) },
        };

      case 'enable_update_interval':
        return {
          ...doc,
          config: { ...cfg, update_interval: 2 },
        };

      case 'deprecated_hide_flags':
        return {
          ...doc,
          config: {
            ...cfg,
            items: cfg.items.map((it) => {
              if (it.id !== issue.itemId) return it;
              const flags = new Set(it.item_flags ?? []);
              const next: MenuItem = { ...it };
              for (const m of DEPRECATED_FLAG_MAP) {
                if (next[m.prop]) {
                  flags.add(m.flag);
                  delete next[m.prop];
                }
              }
              next.item_flags = Array.from(flags);
              return next;
            }),
          },
        };

      case 'minimessage_item_text':
        return {
          ...doc,
          config: {
            ...cfg,
            items: cfg.items.map((it) => {
              if (it.id !== issue.itemId) return it;
              return {
                ...it,
                display_name: it.display_name
                  ? convertMiniMessageToLegacy(it.display_name)
                  : it.display_name,
                lore: it.lore?.map((l) => convertMiniMessageToLegacy(l)),
              };
            }),
          },
        };

      case 'clamp_oob_slots':
        return {
          ...doc,
          config: {
            ...cfg,
            items: cfg.items
              .map((it) => {
                if (it.id !== issue.itemId) return it;
                const valid = resolveItemSlots(it).filter((s) => s >= 0 && s < cfg.size);
                return assignSlotsToItem(it, valid);
              }),
          },
        };

      case 'clear_resourcepack_fields':
        return {
          ...doc,
          config: {
            ...cfg,
            items: cfg.items.map((it) => {
              if (it.id !== issue.itemId) return it;
              const next = { ...it };
              delete next.item_model;
              delete next.tooltip_style;
              return next;
            }),
          },
        };

      default:
        return doc;
    }
  });
}

export function applyAllSafeAutoFixes(docs: MenuDocument[]): MenuDocument[] {
  let current = docs;
  const issues = validateWorkspace(current);
  for (const issue of issues) {
    // Do NOT automatically clear user's intentional resourcepack fields during "fix all"
    if (
      issue.fixKind === 'deprecated_hide_flags' ||
      issue.fixKind === 'minimessage_title' ||
      issue.fixKind === 'minimessage_item_text' ||
      issue.fixKind === 'enable_update_interval' ||
      issue.fixKind === 'clamp_oob_slots'
    ) {
      current = applyLintFix(current, issue);
    }
  }
  return current;
}

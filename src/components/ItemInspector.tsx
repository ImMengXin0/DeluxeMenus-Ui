import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  type ClickTriggerKey,
  ITEM_FLAGS_LIST,
  type ItemRarity,
  type LoreAppendMode,
  type MenuItem,
  type RequirementTriggerKey,
} from '../core/types';
import { assignSlotsToItem, parseSlotToken, resolveItemSlots } from '../core/slots';
import { HAS_MINIMESSAGE_PATTERN, convertMiniMessageToLegacy } from '../core/mcColors';
import { ColorBar } from './ColorBar';
import { CommandListEditor } from './CommandListEditor';
import { ItemIcon } from './ItemIcon';
import { McText } from './McText';
import { RequirementBlockEditor } from './RequirementBlockEditor';

interface ItemInspectorProps {
  item: MenuItem;
  allItems: MenuItem[];
  maxSlots: number;
  mockPlaceholders: boolean;
  availableMenuNames?: string[];
  onChange: (updated: MenuItem) => void;
  onDuplicate: (item: MenuItem) => void;
  onDelete: (id: string) => void;
}

type InspectorTab = 'basic' | 'advanced' | 'actions' | 'requirements';

const CLICK_TABS: Array<{ key: ClickTriggerKey; label: string }> = [
  { key: 'click_commands', label: '通用 click' },
  { key: 'left_click_commands', label: '左键 left' },
  { key: 'right_click_commands', label: '右键 right' },
  { key: 'shift_left_click_commands', label: 'Shift+左' },
  { key: 'shift_right_click_commands', label: 'Shift+右' },
  { key: 'middle_click_commands', label: '中键 middle' },
];

const REQ_TABS: Array<{ key: RequirementTriggerKey; label: string }> = [
  { key: 'view_requirement', label: '显示 view' },
  { key: 'click_requirement', label: '通用 click' },
  { key: 'left_click_requirement', label: '左键 left' },
  { key: 'right_click_requirement', label: '右键 right' },
  { key: 'shift_left_click_requirement', label: 'Shift+左' },
  { key: 'shift_right_click_requirement', label: 'Shift+右' },
  { key: 'middle_click_requirement', label: '中键 middle' },
];

export const ItemInspector: React.FC<ItemInspectorProps> = ({
  item,
  allItems,
  maxSlots,
  mockPlaceholders,
  availableMenuNames = [],
  onChange,
  onDuplicate,
  onDelete,
}) => {
  const [tab, setTab] = useState<InspectorTab>('basic');
  const [activeClickKey, setActiveClickKey] = useState<ClickTriggerKey>('left_click_commands');
  const [activeReqKey, setActiveReqKey] = useState<RequirementTriggerKey>('view_requirement');
  const [slotText, setSlotText] = useState('');
  const [focusedLoreIdx, setFocusedLoreIdx] = useState<number | null>(null);

  const resolvedSlots = resolveItemSlots(item);

  useEffect(() => {
    const repr =
      item.slots && item.slots.length > 0
        ? item.slots.join(', ')
        : item.slot !== undefined
          ? String(item.slot)
          : '';
    setSlotText(repr);
  }, [item.id, item.slot, item.slots]);

  const update = (patch: Partial<MenuItem>) => {
    onChange({ ...item, ...patch });
  };

  const handleRenameId = (nextId: string) => {
    const cleaned = nextId.replace(/\s+/g, '_');
    update({ id: cleaned });
  };

  const idDuplicate =
    item.id.trim() === '' ||
    allItems.some((other) => other !== item && other.id === item.id);

  const applySlotText = (raw: string) => {
    setSlotText(raw);
    const parsed = parseSlotToken(raw).filter((s) => s >= 0 && s < maxSlots);
    if (raw.trim() === '') {
      onChange(assignSlotsToItem(item, []));
      return;
    }
    if (parsed.length > 0) {
      onChange(assignSlotsToItem(item, parsed));
    }
  };

  const lore = item.lore ?? [];

  const insertColorSnippet = (snippet: string) => {
    if (focusedLoreIdx !== null && lore[focusedLoreIdx] !== undefined) {
      const next = [...lore];
      next[focusedLoreIdx] = next[focusedLoreIdx] + snippet;
      update({ lore: next });
    } else {
      update({ display_name: (item.display_name ?? '') + snippet });
    }
  };

  const parseLinesInput = (val: string): string[] | undefined => {
    const lines = val.split('\n').map((l) => l.trim()).filter(Boolean);
    return lines.length > 0 ? lines : undefined;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
            <ItemIcon
              material={item.material}
              amount={item.amount}
              glint={Boolean(item.enchantments && item.enchantments.length > 0)}
              size={28}
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100 truncate">
              <McText
                text={item.display_name || item.id}
                mockPlaceholders={mockPlaceholders}
              />
            </div>
            <div className="text-[11px] font-mono text-slate-400 truncate">
              key: {item.id} · 槽位: {resolvedSlots.length ? resolvedSlots.join(',') : '未分配'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicate(item)}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            title="复制此物品配置"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="p-1.5 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 cursor-pointer"
            title="删除此物品"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/60 text-[11px]">
        {[
          { id: 'basic' as const, label: '基础外观' },
          { id: 'advanced' as const, label: '1.14.1+ / Meta' },
          { id: 'actions' as const, label: '点击动作' },
          { id: 'requirements' as const, label: '条件编排' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 px-1 font-medium border-b-2 transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-sky-400 text-sky-300 bg-slate-900/70'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {tab === 'basic' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">
                  物品键名 ID {idDuplicate && <span className="text-rose-400">(重复或为空)</span>}
                </span>
                <input
                  type="text"
                  value={item.id}
                  onChange={(e) => handleRenameId(e.target.value)}
                  className={`w-full px-2 py-1.5 rounded bg-slate-950 border font-mono text-slate-100 ${
                    idDuplicate ? 'border-rose-500' : 'border-slate-700'
                  }`}
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">优先级 (priority)</span>
                <input
                  type="number"
                  value={item.priority ?? ''}
                  placeholder="默认(0)"
                  onChange={(e) =>
                    update({
                      priority: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
                <span className="block text-[10px] text-slate-500">
                  同槽位切换时，数字越小越优先显示（如 1 优先于 2）
                </span>
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">材质 (material，支持自定义前缀)</span>
                <input
                  type="text"
                  value={item.material}
                  onChange={(e) => update({ material: e.target.value })}
                  placeholder="DIAMOND / head-%player_name% / basehead-..."
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: '动态玩家头颅', val: 'head-%player_name%' },
                  { label: 'Base64头颅', val: 'basehead-' },
                  { label: 'HDB头颅', val: 'hdb-' },
                  { label: 'ItemsAdder', val: 'itemsadder-' },
                  { label: 'Oraxen', val: 'oraxen-' },
                  { label: 'Nexo', val: 'nexo-' },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => update({ material: p.val })}
                    className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 space-y-1">
                <span className="text-[11px] text-slate-400">
                  槽位 (支持单个或范围，如 0-8, 45-53)
                </span>
                <input
                  type="text"
                  value={slotText}
                  onChange={(e) => applySlotText(e.target.value)}
                  placeholder="例如: 13 或 0-8, 45-53"
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">堆叠数 (amount)</span>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={item.amount ?? 1}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    update({ amount: !n || n <= 1 ? undefined : Math.min(64, n) });
                  }}
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 space-y-1">
                <span className="text-[11px] text-slate-400">动态数量 (dynamic_amount)</span>
                <input
                  type="text"
                  value={item.dynamic_amount ?? ''}
                  onChange={(e) =>
                    update({ dynamic_amount: e.target.value || undefined })
                  }
                  placeholder="%player_level%"
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
                <span className="block text-[10px] text-slate-500">
                  用占位符动态决定堆叠数量（如 %player_level%）
                </span>
              </label>
              <label className="flex flex-col justify-center gap-1 pt-2 cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(item.update)}
                    onChange={(e) =>
                      update({ update: e.target.checked ? true : undefined })
                    }
                    className="accent-sky-500"
                  />
                  <span className="text-[11px] text-slate-300">定时刷新 update</span>
                </div>
                <span className="text-[10px] text-slate-500">需配合菜单 update_interval</span>
              </label>
            </div>

            {/* Color Helper */}
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400">
                快捷颜色条（点击插入到{focusedLoreIdx !== null ? `第 ${focusedLoreIdx + 1} 行 Lore` : '显示名称'}）
              </span>
              <ColorBar onInsert={insertColorSnippet} />
            </div>

            {/* Display Name */}
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">显示名称 (display_name)</span>
              <input
                type="text"
                value={item.display_name ?? ''}
                onFocus={() => setFocusedLoreIdx(null)}
                onChange={(e) => update({ display_name: e.target.value })}
                placeholder="&a&l示例按钮"
                className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
              />
            </label>
            {(item.display_name && HAS_MINIMESSAGE_PATTERN.test(item.display_name)) ||
            lore.some((l) => HAS_MINIMESSAGE_PATTERN.test(l)) ? (
              <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-amber-950/50 border border-amber-600/50 text-[11px] text-amber-200">
                <span>⚠ 检测到 &lt;gradient&gt;/MiniMessage 标签，DM 插件无法在物品名/Lore 中识别</span>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      display_name: item.display_name
                        ? convertMiniMessageToLegacy(item.display_name)
                        : item.display_name,
                      lore: lore.length > 0 ? lore.map((l) => convertMiniMessageToLegacy(l)) : undefined,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-amber-500/30 hover:bg-amber-500/50 text-amber-100 border border-amber-400/50 shrink-0 cursor-pointer"
                >
                  全部转为 &#HEX
                </button>
              </div>
            ) : null}

            {/* Lore */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">描述文本 (lore · {lore.length} 行)</span>
                <button
                  type="button"
                  onClick={() => update({ lore: [...lore, '&7'] })}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/40 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> 加一行
                </button>
              </div>
              {lore.map((line, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <span className="text-[10px] w-4 text-right text-slate-500 font-mono">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={line}
                    onFocus={() => setFocusedLoreIdx(idx)}
                    onChange={(e) => {
                      const next = [...lore];
                      next[idx] = e.target.value;
                      update({ lore: next });
                    }}
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...lore];
                      [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                      update({ lore: next });
                    }}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === lore.length - 1}
                    onClick={() => {
                      const next = [...lore];
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      update({ lore: next });
                    }}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = lore.filter((_, i) => i !== idx);
                      update({ lore: next.length ? next : undefined });
                      if (focusedLoreIdx === idx) setFocusedLoreIdx(null);
                    }}
                    className="p-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'advanced' && (
          <>
            <div className="p-2.5 rounded-lg bg-purple-950/25 border border-purple-500/35 space-y-2.5">
              <div className="flex items-center gap-1.5 text-purple-200 font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>DeluxeMenus 1.14.1 新增物品选项</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300" title="需客户端资源包中实际存在对应模型，否则会显示紫黑块">
                    item_model (1.21.2+ · 需资源包)
                  </span>
                  <input
                    type="text"
                    value={item.item_model ?? ''}
                    onChange={(e) => update({ item_model: e.target.value || undefined })}
                    placeholder="minecraft:nether_star"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300" title="需资源包 gui/sprites/tooltip/ 下存在对应贴图，否则悬浮会显示紫黑块">
                    tooltip_style (1.21.2+ · 需资源包)
                  </span>
                  <input
                    type="text"
                    value={item.tooltip_style ?? ''}
                    onChange={(e) => update({ tooltip_style: e.target.value || undefined })}
                    placeholder="如 mypack:gold_tip"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">rarity (1.20.5+ 稀有度)</span>
                  <select
                    value={item.rarity ?? ''}
                    onChange={(e) =>
                      update({
                        rarity: (e.target.value || undefined) as ItemRarity | undefined,
                      })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-100"
                  >
                    <option value="">默认不指定</option>
                    <option value="COMMON">COMMON (白色)</option>
                    <option value="UNCOMMON">UNCOMMON (黄色)</option>
                    <option value="RARE">RARE (青色)</option>
                    <option value="EPIC">EPIC (品红)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">lore_append_mode (外部Lore合并)</span>
                  <select
                    value={item.lore_append_mode ?? ''}
                    onChange={(e) =>
                      update({
                        lore_append_mode: (e.target.value || undefined) as LoreAppendMode | undefined,
                      })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-100"
                  >
                    <option value="">默认</option>
                    <option value="OVERRIDE">OVERRIDE (仅用DM配置)</option>
                    <option value="IGNORE">IGNORE (仅用原物品Lore)</option>
                    <option value="TOP">TOP (DM写在原Lore上方)</option>
                    <option value="BOTTOM">BOTTOM (DM写在原Lore下方)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">light_level (LIGHT方砖 0-15)</span>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={item.light_level ?? ''}
                    placeholder="不设置"
                    onChange={(e) =>
                      update({
                        light_level:
                          e.target.value === ''
                            ? undefined
                            : Math.max(0, Math.min(15, Number(e.target.value))),
                      })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">model_data (CustomModelData)</span>
                  <input
                    type="number"
                    value={item.model_data ?? ''}
                    placeholder="如: 10001"
                    onChange={(e) =>
                      update({
                        model_data: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">nbt_byte (Key:ByteVal)</span>
                  <input
                    type="text"
                    value={item.nbt_byte ?? ''}
                    onChange={(e) => update({ nbt_byte: e.target.value || undefined })}
                    placeholder="my_flag:1"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">nbt_short (Key:ShortVal)</span>
                  <input
                    type="text"
                    value={item.nbt_short ?? ''}
                    onChange={(e) => update({ nbt_short: e.target.value || undefined })}
                    placeholder="tier:3"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">nbt_string (Key:StringVal)</span>
                  <input
                    type="text"
                    value={item.nbt_string ?? ''}
                    onChange={(e) => update({ nbt_string: e.target.value || undefined })}
                    placeholder="gui_id:btn_ok"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-300">nbt_int (Key:IntVal)</span>
                  <input
                    type="text"
                    value={item.nbt_int ?? ''}
                    onChange={(e) => update({ nbt_int: e.target.value || undefined })}
                    placeholder="custom_id:99"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
              </div>
            </div>

            {/* Enchantments & Flags */}
            <div className="space-y-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">
                  附魔列表 (enchantments，每行一条，格式: 附魔名;等级)
                </span>
                <textarea
                  rows={2}
                  value={(item.enchantments ?? []).join('\n')}
                  onChange={(e) => update({ enchantments: parseLinesInput(e.target.value) })}
                  placeholder="UNBREAKING;1"
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400">Item Flags 隐藏属性标签</span>
                <div className="flex flex-wrap gap-1">
                  {ITEM_FLAGS_LIST.map((flag) => {
                    const active = item.item_flags?.includes(flag) ?? false;
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() => {
                          const cur = item.item_flags ?? [];
                          const next = active ? cur.filter((f) => f !== flag) : [...cur, flag];
                          update({ item_flags: next.length ? next : undefined });
                        }}
                        className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                          active
                            ? 'bg-sky-600/35 border-sky-400 text-sky-100'
                            : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {flag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <div className="text-[10px] text-amber-400/80">
                  旧版兼容开关（DeluxeMenus 1.14.1 已废弃，建议改用上方 item_flags）：
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {[
                    { key: 'hide_enchantments' as const, label: 'hide_enchantments (旧)' },
                    { key: 'hide_attributes' as const, label: 'hide_attributes (旧)' },
                    { key: 'hide_effects' as const, label: 'hide_effects (旧)' },
                    { key: 'hide_unbreakable' as const, label: 'hide_unbreakable (旧)' },
                    { key: 'unbreakable' as const, label: 'unbreakable' },
                  ].map((opt) => (
                    <label key={opt.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item[opt.key])}
                        onChange={(e) =>
                          update({ [opt.key]: e.target.checked ? true : undefined })
                        }
                        className="accent-sky-500"
                      />
                      <span className="text-[11px] font-mono text-slate-300">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Armor trim / RGB / Banner / Potion / Skull */}
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">rgb (皮革/药水 R,G,B)</span>
                <input
                  type="text"
                  value={item.rgb ?? ''}
                  onChange={(e) => update({ rgb: e.target.value || undefined })}
                  placeholder="56,189,248"
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">data / damage (旧版数据值)</span>
                <input
                  type="number"
                  value={item.data ?? ''}
                  onChange={(e) =>
                    update({
                      data: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">trim_material (盔甲纹饰材料)</span>
                <input
                  type="text"
                  value={item.trim_material ?? ''}
                  onChange={(e) => update({ trim_material: e.target.value || undefined })}
                  placeholder="gold"
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">trim_pattern (盔甲纹饰图案)</span>
                <input
                  type="text"
                  value={item.trim_pattern ?? ''}
                  onChange={(e) => update({ trim_pattern: e.target.value || undefined })}
                  placeholder="coast"
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span className="text-[11px] text-slate-400">banner_meta (旗帜图案，每行 颜色;图案)</span>
                <textarea
                  rows={2}
                  value={(item.banner_meta ?? []).join('\n')}
                  onChange={(e) => update({ banner_meta: parseLinesInput(e.target.value) })}
                  placeholder="RED;STRIPE_CENTER"
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                />
              </label>
            </div>
          </>
        )}

        {tab === 'actions' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-amber-300 font-medium">
              <Zap className="w-3.5 h-3.5" />
              <span>选择点击触发方式并编排指令</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {CLICK_TABS.map((ct) => {
                const count = item[ct.key]?.length ?? 0;
                const active = activeClickKey === ct.key;
                return (
                  <button
                    key={ct.key}
                    type="button"
                    onClick={() => setActiveClickKey(ct.key)}
                    className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                      active
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ct.label}
                    {count > 0 && (
                      <span className="ml-1 px-1 rounded bg-amber-400/20 text-amber-200 text-[10px]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <CommandListEditor
              title={`${activeClickKey} 执行列表`}
              commands={item[activeClickKey] ?? []}
              availableMenuNames={availableMenuNames}
              onChange={(next) =>
                update({ [activeClickKey]: next.length > 0 ? next : undefined })
              }
            />
          </div>
        )}

        {tab === 'requirements' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>条件触发时机（显示条件 &amp; 点击校验）</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {REQ_TABS.map((rt) => {
                const count = item[rt.key]?.requirements.length ?? 0;
                const active = activeReqKey === rt.key;
                return (
                  <button
                    key={rt.key}
                    type="button"
                    onClick={() => setActiveReqKey(rt.key)}
                    className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                      active
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {rt.label}
                    {count > 0 && (
                      <span className="ml-1 px-1 rounded bg-emerald-400/20 text-emerald-200 text-[10px]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <RequirementBlockEditor
              title={activeReqKey}
              block={item[activeReqKey]}
              onChange={(next) => update({ [activeReqKey]: next })}
            />
          </div>
        )}
      </div>
    </div>
  );
};

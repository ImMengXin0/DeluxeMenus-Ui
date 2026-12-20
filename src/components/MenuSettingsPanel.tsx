import React from 'react';
import { INVENTORY_GEOMETRIES, getEffectiveSlotCount } from '../core/slots';
import type { InventoryType, MenuConfig } from '../core/types';
import { HAS_MINIMESSAGE_PATTERN, convertMiniMessageToLegacy } from '../core/mcColors';
import { ColorBar } from './ColorBar';
import { RequirementBlockEditor } from './RequirementBlockEditor';

interface MenuSettingsPanelProps {
  menu: MenuConfig;
  onChange: (next: MenuConfig) => void;
}

export const MenuSettingsPanel: React.FC<MenuSettingsPanelProps> = ({ menu, onChange }) => {
  const update = (patch: Partial<MenuConfig>) => {
    onChange({ ...menu, ...patch });
  };

  const openCommandsText = Array.isArray(menu.open_command)
    ? menu.open_command.join(', ')
    : menu.open_command ?? '';

  const handleOpenCommandsChange = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) {
      update({ open_command: undefined });
    } else if (parts.length === 1) {
      update({ open_command: parts[0] });
    } else {
      update({ open_command: parts });
    }
  };

  const handleInventoryTypeChange = (nextType: InventoryType) => {
    const nextSize = getEffectiveSlotCount(nextType, menu.size);
    update({ inventory_type: nextType, size: nextSize });
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-4 text-xs">
      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-slate-300">菜单标题 (menu_title)</span>
        <ColorBar
          onInsert={(s) => update({ menu_title: (menu.menu_title ?? '') + s })}
        />
        <input
          type="text"
          value={menu.menu_title}
          onChange={(e) => update({ menu_title: e.target.value })}
          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
        />
        {HAS_MINIMESSAGE_PATTERN.test(menu.menu_title) && (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-amber-950/50 border border-amber-600/50 text-[11px] text-amber-200">
            <span>⚠ DeluxeMenus 1.14.1 默认不识别 &lt;gradient&gt; / MiniMessage 标签，游戏里会显示源码</span>
            <button
              type="button"
              onClick={() => update({ menu_title: convertMiniMessageToLegacy(menu.menu_title) })}
              className="px-2 py-0.5 rounded bg-amber-500/30 hover:bg-amber-500/50 text-amber-100 border border-amber-400/50 shrink-0 cursor-pointer"
            >
              转为 &#HEX
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">容器类型 (inventory_type)</span>
          <select
            value={menu.inventory_type}
            onChange={(e) => handleInventoryTypeChange(e.target.value as InventoryType)}
            className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-slate-100"
          >
            {Object.values(INVENTORY_GEOMETRIES).map((geo) => (
              <option key={geo.type} value={geo.type}>
                {geo.label}
              </option>
            ))}
          </select>
        </label>

        {menu.inventory_type === 'CHEST' ? (
          <label className="space-y-1">
            <span className="text-[11px] text-slate-400">格子数量 (size)</span>
            <select
              value={menu.size}
              onChange={(e) => update({ size: Number(e.target.value) })}
              className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-slate-100"
            >
              {[9, 18, 27, 36, 45, 54].map((n) => (
                <option key={n} value={n}>
                  {n} 格 ({n / 9} 行)
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="space-y-1">
            <span className="text-[11px] text-slate-400">固定槽位数</span>
            <div className="px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
              {menu.size} 格
              {INVENTORY_GEOMETRIES[menu.inventory_type]?.slotHint && (
                <div className="text-[10px] text-slate-400">
                  {INVENTORY_GEOMETRIES[menu.inventory_type].slotHint}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">打开命令 (open_command，逗号分隔多个)</span>
          <input
            type="text"
            value={openCommandsText}
            onChange={(e) => handleOpenCommandsChange(e.target.value)}
            placeholder="menu, cd"
            className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
          />
          <span className="block text-[10px] text-slate-500">
            注意勿与服务器其他菜单命令重复，否则会被跳过
          </span>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">刷新间隔 (update_interval 秒)</span>
          <input
            type="number"
            min={0}
            value={menu.update_interval ?? ''}
            placeholder="不自动刷新"
            onChange={(e) =>
              update({
                update_interval: e.target.value === '' ? undefined : Number(e.target.value),
              })
            }
            className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
          />
          <span className="block text-[10px] text-slate-500">
            仅刷新开启了 update: true 的物品占位符
          </span>
        </label>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2.5">
        <div className="font-semibold text-slate-200">命令注册与参数解析 (Args &amp; 1.14.1 安全开关)</div>
        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(menu.register_command)}
              onChange={(e) =>
                update({ register_command: e.target.checked ? true : undefined })
              }
              className="accent-sky-500"
            />
            <span className="text-slate-300">register_command (注册指令与 Tab 补全)</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(menu.parse_placeholders_after_arguments)}
              onChange={(e) =>
                update({
                  parse_placeholders_after_arguments: e.target.checked ? true : undefined,
                })
              }
              className="accent-amber-500"
            />
            <span className="text-amber-200">
              parse_placeholders_after_arguments (1.14.1 兼容开关)
            </span>
          </label>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          提示：DeluxeMenus 1.14.1 默认先解析占位符再替换命令参数（防止恶意输入注入占位符）。仅当你确认无安全风险且依赖旧顺序时开启此开关。
        </p>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-slate-400">参数列表 (args，逗号分隔)</span>
            <input
              type="text"
              value={(menu.args ?? []).join(', ')}
              onChange={(e) => {
                const list = e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
                update({ args: list.length ? list : undefined });
              }}
              placeholder="target, amount"
              className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-400">缺参提示 (args_usage_message)</span>
            <input
              type="text"
              value={menu.args_usage_message ?? ''}
              onChange={(e) =>
                update({ args_usage_message: e.target.value || undefined })
              }
              placeholder="&c用法: /menu <玩家>"
              className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
            />
          </label>
        </div>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
        <RequirementBlockEditor
          title="打开菜单条件 (open_requirement)"
          block={menu.open_requirement}
          onChange={(next) => update({ open_requirement: next })}
        />
      </div>
    </div>
  );
};

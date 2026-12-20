import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { COMMON_REQUIREMENT_TYPES, type RequirementBlock, type RequirementEntry } from '../core/types';
import { CommandListEditor } from './CommandListEditor';

interface RequirementBlockEditorProps {
  title?: string;
  block?: RequirementBlock;
  onChange: (next: RequirementBlock | undefined) => void;
}

function createEmptyReq(index: number): RequirementEntry {
  return {
    id: `req_${index + 1}`,
    type: 'has permission',
    permission: 'myserver.vip',
  };
}

export const RequirementBlockEditor: React.FC<RequirementBlockEditorProps> = ({
  title,
  block,
  onChange,
}) => {
  const current: RequirementBlock = block ?? { requirements: [] };

  const updateBlock = (patch: Partial<RequirementBlock>) => {
    const merged: RequirementBlock = { ...current, ...patch };
    if (
      merged.requirements.length === 0 &&
      (!merged.deny_commands || merged.deny_commands.length === 0) &&
      merged.minimum_requirements === undefined &&
      merged.stop_at_success === undefined &&
      !merged.extraFields
    ) {
      onChange(undefined);
    } else {
      onChange(merged);
    }
  };

  const updateEntry = (idx: number, patch: Partial<RequirementEntry>) => {
    const next = [...current.requirements];
    next[idx] = { ...next[idx], ...patch };
    updateBlock({ requirements: next });
  };

  const changeType = (idx: number, newType: string) => {
    const old = current.requirements[idx];
    const base: RequirementEntry = {
      id: old.id,
      type: newType,
      deny_commands: old.deny_commands,
      success_commands: old.success_commands,
    };
    if (newType === 'string length') {
      base.input = old.input ?? '{1}';
      base.min = old.min ?? 2;
      base.max = old.max ?? 16;
    } else if (newType === 'has permission' || newType === '!has permission') {
      base.permission = old.permission ?? 'myserver.use';
    } else if (newType === 'has money' || newType === '!has money' || newType === 'has exp' || newType === '!has exp') {
      base.amount = old.amount ?? 100;
    } else if (newType === 'has item' || newType === '!has item') {
      base.material = old.material ?? 'DIAMOND';
      base.amount = old.amount ?? 1;
    } else if (newType === 'has meta' || newType === '!has meta') {
      base.key = old.key ?? 'clicks';
      base.meta_type = old.meta_type ?? 'INTEGER';
      base.value = old.value ?? '1';
    } else if (newType === 'javascript') {
      base.expression = old.expression ?? '%player_level% >= 10';
    } else if (newType === 'regex matches') {
      base.input = old.input ?? '{1}';
      base.regex = old.regex ?? '^[a-zA-Z0-9_]+$';
    } else {
      base.input = old.input ?? '%vault_eco_balance%';
      base.output = old.output ?? 100;
    }
    const next = [...current.requirements];
    next[idx] = base;
    updateBlock({ requirements: next });
  };

  const removeEntry = (idx: number) => {
    updateBlock({ requirements: current.requirements.filter((_, i) => i !== idx) });
  };

  const addEntry = () => {
    updateBlock({
      requirements: [...current.requirements, createEmptyReq(current.requirements.length)],
    });
  };

  return (
    <div className="space-y-3">
      {title && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">{title}</span>
          <button
            type="button"
            onClick={addEntry}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> 添加条件
          </button>
        </div>
      )}

      {current.requirements.length > 0 && (
        <div className="grid grid-cols-2 gap-2 p-2 rounded bg-slate-900/70 border border-slate-800 text-xs">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-slate-400">minimum_requirements（最少满足条数）</span>
            <input
              type="number"
              min={0}
              value={current.minimum_requirements ?? ''}
              placeholder="默认全部满足"
              onChange={(e) =>
                updateBlock({
                  minimum_requirements: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
              className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-100"
            />
          </label>
          <label className="flex items-center gap-2 pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(current.stop_at_success)}
              onChange={(e) =>
                updateBlock({ stop_at_success: e.target.checked ? true : undefined })
              }
              className="accent-sky-500"
            />
            <span className="text-[11px] text-slate-300">stop_at_success（达标即止）</span>
          </label>
        </div>
      )}

      {current.requirements.length === 0 ? (
        <div className="text-xs text-slate-500 italic py-3 px-3 rounded border border-dashed border-slate-700 bg-slate-900/30 flex items-center justify-between">
          <span>当前没有条件限制</span>
          <button
            type="button"
            onClick={addEntry}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 cursor-pointer not-italic"
          >
            <Plus className="w-3 h-3" /> 新建条件
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {current.requirements.map((req, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-700/80 space-y-2 text-xs"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={req.id}
                  onChange={(e) => updateEntry(idx, { id: e.target.value })}
                  placeholder="条件标识ID"
                  className="w-28 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-amber-300 text-xs"
                  title="YAML 中的条件键名"
                />
                <select
                  value={req.type}
                  onChange={(e) => changeType(idx, e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-100 text-xs"
                >
                  {COMMON_REQUIREMENT_TYPES.map((rt) => (
                    <option key={rt.type} value={rt.type}>
                      {rt.type} — {rt.label}
                    </option>
                  ))}
                  {!COMMON_REQUIREMENT_TYPES.some((rt) => rt.type === req.type) && (
                    <option value={req.type}>{req.type}（自定义）</option>
                  )}
                </select>
                <button
                  type="button"
                  onClick={() => removeEntry(idx)}
                  className="p-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 cursor-pointer"
                  title="删除此条件"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Dynamic fields per requirement type */}
              {(req.type === 'has permission' || req.type === '!has permission') && (
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">权限节点 (permission)</span>
                  <input
                    type="text"
                    value={req.permission ?? ''}
                    onChange={(e) => updateEntry(idx, { permission: e.target.value })}
                    placeholder="myserver.vip"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
              )}

              {req.type === 'string length' && (
                <div className="grid grid-cols-3 gap-1.5 p-2 rounded bg-purple-950/20 border border-purple-500/30">
                  <label className="col-span-3 space-y-1">
                    <span className="text-[11px] text-purple-300">
                      input（1.14.1 string length 校验文本/参数）
                    </span>
                    <input
                      type="text"
                      value={req.input ?? ''}
                      onChange={(e) => updateEntry(idx, { input: e.target.value })}
                      placeholder="{1} 或 %player_name%"
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">min (最短)</span>
                    <input
                      type="number"
                      value={req.min ?? ''}
                      onChange={(e) =>
                        updateEntry(idx, {
                          min: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">max (最长)</span>
                    <input
                      type="number"
                      value={req.max ?? ''}
                      onChange={(e) =>
                        updateEntry(idx, {
                          max: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                </div>
              )}

              {(req.type === 'has money' ||
                req.type === '!has money' ||
                req.type === 'has exp' ||
                req.type === '!has exp') && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">数量 (amount)</span>
                    <input
                      type="text"
                      value={req.amount ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        updateEntry(idx, {
                          amount: /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw,
                        });
                      }}
                      placeholder="100"
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  {(req.type === 'has exp' || req.type === '!has exp') && (
                    <label className="flex items-center gap-2 pt-5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(req.level)}
                        onChange={(e) => updateEntry(idx, { level: e.target.checked })}
                        className="accent-sky-500"
                      />
                      <span className="text-[11px] text-slate-300">按等级计算 (level)</span>
                    </label>
                  )}
                </div>
              )}

              {(req.type === 'has item' || req.type === '!has item') && (
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">材质 (material)</span>
                    <input
                      type="text"
                      value={req.material ?? ''}
                      onChange={(e) => updateEntry(idx, { material: e.target.value })}
                      placeholder="DIAMOND"
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">数量 (amount)</span>
                    <input
                      type="number"
                      min={1}
                      value={req.amount ?? 1}
                      onChange={(e) => updateEntry(idx, { amount: Number(e.target.value) || 1 })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1 col-span-2">
                    <span className="text-[11px] text-slate-400">名称匹配 (name，可选)</span>
                    <input
                      type="text"
                      value={req.name ?? ''}
                      onChange={(e) =>
                        updateEntry(idx, { name: e.target.value || undefined })
                      }
                      placeholder="&b兑换券"
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                </div>
              )}

              {(req.type === 'has meta' || req.type === '!has meta') && (
                <div className="grid grid-cols-3 gap-1.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">key</span>
                    <input
                      type="text"
                      value={req.key ?? ''}
                      onChange={(e) => updateEntry(idx, { key: e.target.value })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">meta_type</span>
                    <select
                      value={req.meta_type ?? 'STRING'}
                      onChange={(e) => updateEntry(idx, { meta_type: e.target.value })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-100"
                    >
                      <option value="STRING">STRING</option>
                      <option value="INTEGER">INTEGER</option>
                      <option value="DOUBLE">DOUBLE</option>
                      <option value="BOOLEAN">BOOLEAN</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">value</span>
                    <input
                      type="text"
                      value={req.value ?? ''}
                      onChange={(e) => updateEntry(idx, { value: e.target.value })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                </div>
              )}

              {req.type === 'javascript' && (
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">JavaScript 布尔表达式 (expression)</span>
                  <input
                    type="text"
                    value={req.expression ?? ''}
                    onChange={(e) => updateEntry(idx, { expression: e.target.value })}
                    placeholder="%player_level% >= 10 && '%player_world%' == 'world'"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                  />
                </label>
              )}

              {req.type === 'regex matches' && (
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">input</span>
                    <input
                      type="text"
                      value={req.input ?? ''}
                      onChange={(e) => updateEntry(idx, { input: e.target.value })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">regex</span>
                    <input
                      type="text"
                      value={req.regex ?? ''}
                      onChange={(e) => updateEntry(idx, { regex: e.target.value })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                </div>
              )}

              {(req.type === 'string equals' ||
                req.type === 'string equals ignorecase' ||
                req.type === 'string contains' ||
                ['>', '>=', '<', '<=', '==', '!='].includes(req.type)) && (
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">input (输入/占位符)</span>
                    <input
                      type="text"
                      value={req.input ?? ''}
                      onChange={(e) => updateEntry(idx, { input: e.target.value })}
                      placeholder="%vault_eco_balance%"
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">output (目标值)</span>
                    <input
                      type="text"
                      value={req.output ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        updateEntry(idx, {
                          output: /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw,
                        });
                      }}
                      placeholder="100"
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                  </label>
                </div>
              )}

              <details className="pt-1">
                <summary className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer select-none">
                  条件独立动作：deny_commands ({req.deny_commands?.length ?? 0}) / success_commands (
                  {req.success_commands?.length ?? 0})
                </summary>
                <div className="mt-2 space-y-2 pl-2 border-l border-slate-700">
                  <CommandListEditor
                    title="未满足时执行 (deny_commands)"
                    commands={req.deny_commands ?? []}
                    onChange={(cmds) =>
                      updateEntry(idx, { deny_commands: cmds.length ? cmds : undefined })
                    }
                    compact
                  />
                  <CommandListEditor
                    title="满足时执行 (success_commands)"
                    commands={req.success_commands ?? []}
                    onChange={(cmds) =>
                      updateEntry(idx, { success_commands: cmds.length ? cmds : undefined })
                    }
                    compact
                  />
                </div>
              </details>
            </div>
          ))}
        </div>
      )}

      {current.requirements.length > 0 && (
        <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800">
          <CommandListEditor
            title="整体条件组不满足时执行 (块级 deny_commands)"
            commands={current.deny_commands ?? []}
            onChange={(cmds) =>
              updateBlock({ deny_commands: cmds.length ? cmds : undefined })
            }
            compact
          />
        </div>
      )}
    </div>
  );
};

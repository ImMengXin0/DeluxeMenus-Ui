import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ACTION_TAG_PRESETS } from '../core/types';

interface CommandListEditorProps {
  title?: string;
  commands: string[];
  onChange: (next: string[]) => void;
  compact?: boolean;
  availableMenuNames?: string[];
}

const COMMON_SOUNDS = [
  { id: 'UI_BUTTON_CLICK 1 1', label: '按钮点击' },
  { id: 'ENTITY_EXPERIENCE_ORB_PICKUP 1 1.2', label: '经验球拾取' },
  { id: 'ENTITY_PLAYER_LEVELUP 1 1', label: '升级音效' },
  { id: 'ENTITY_VILLAGER_NO 1 1', label: '拒绝/失败' },
  { id: 'BLOCK_CHEST_OPEN 1 1', label: '打开箱子' },
  { id: 'BLOCK_NOTE_BLOCK_PLING 1 1.5', label: '清脆提示' },
  { id: 'BLOCK_NOTE_BLOCK_BASS 1 0.8', label: '低音警告' },
];

export const CommandListEditor: React.FC<CommandListEditorProps> = ({
  title,
  commands,
  onChange,
  compact = false,
  availableMenuNames = [],
}) => {
  const [showMetaBuilder, setShowMetaBuilder] = useState(false);
  const [showSoundPicker, setShowSoundPicker] = useState(false);
  const [metaOp, setMetaOp] = useState<'set' | 'add' | 'subtract' | 'switch' | 'remove'>('set');
  const [metaKey, setMetaKey] = useState('clicks');
  const [metaType, setMetaType] = useState<'STRING' | 'INTEGER' | 'DOUBLE'>('INTEGER');
  const [metaVal, setMetaVal] = useState('1');

  const addCmd = (cmd: string) => {
    onChange([...commands, cmd]);
  };

  const updateAt = (idx: number, val: string) => {
    const next = [...commands];
    next[idx] = val;
    onChange(next);
  };

  const moveAt = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= commands.length) return;
    const next = [...commands];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const removeAt = (idx: number) => {
    onChange(commands.filter((_, i) => i !== idx));
  };

  const insertBuiltMeta = () => {
    const k = metaKey.trim() || 'my_key';
    const cmd =
      metaOp === 'remove'
        ? `[meta] remove ${k}`
        : `[meta] ${metaOp} ${k} ${metaType} ${metaVal}`;
    addCmd(cmd);
    setShowMetaBuilder(false);
  };

  return (
    <div className="space-y-2">
      {title && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">{title}</span>
          <span className="text-[11px] text-slate-500">{commands.length} 条指令</span>
        </div>
      )}

      {commands.length === 0 ? (
        <div className="text-xs text-slate-500 italic py-2 px-3 rounded border border-dashed border-slate-700/80 bg-slate-900/40">
          暂无动作指令，可点击下方预设或「+ 添加空白行」插入。
        </div>
      ) : (
        <div className="space-y-1.5">
          {commands.map((cmd, idx) => (
            <div key={idx} className="flex items-center gap-1">
              <span className="text-[10px] w-4 text-right text-slate-500 font-mono shrink-0">
                {idx + 1}
              </span>
              <input
                type="text"
                value={cmd}
                onChange={(e) => updateAt(idx, e.target.value)}
                placeholder="[message] &a你好!"
                className="flex-1 min-w-0 px-2 py-1 text-xs font-mono rounded bg-slate-950 border border-slate-700 focus:border-sky-500 focus:outline-none text-slate-100"
              />
              <button
                type="button"
                onClick={() => moveAt(idx, -1)}
                disabled={idx === 0}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                title="上移"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => moveAt(idx, 1)}
                disabled={idx === commands.length - 1}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                title="下移"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="p-1 rounded bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 cursor-pointer"
                title="删除"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 pt-1">
        <button
          type="button"
          onClick={() => addCmd('[message] ')}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/40 cursor-pointer"
        >
          <Plus className="w-3 h-3" /> 添加行
        </button>

        {(compact ? ACTION_TAG_PRESETS.slice(0, 8) : ACTION_TAG_PRESETS).map((preset) => (
          <button
            key={preset.tag}
            type="button"
            title={`${preset.label}: ${preset.hint}`}
            onClick={() => addCmd(preset.example)}
            className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
          >
            {preset.tag}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setShowMetaBuilder((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded bg-purple-600/30 hover:bg-purple-600/45 text-purple-200 border border-purple-400/40 cursor-pointer"
          title="构造 1.14.1 [meta] PDC 持久化指令"
        >
          <Sparkles className="w-3 h-3" /> [meta] 构造器
        </button>

        <button
          type="button"
          onClick={() => setShowSoundPicker((v) => !v)}
          className="px-2 py-0.5 text-[10px] rounded bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-400/35 cursor-pointer"
          title="快速插入常用 MC 原版音效"
        >
          常用音效
        </button>

        {availableMenuNames.length > 0 && (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) addCmd(`[openguimenu] ${e.target.value}`);
            }}
            className="px-1.5 py-0.5 text-[10px] rounded bg-sky-950 border border-sky-500/40 text-sky-200 cursor-pointer"
            title="快速插入打开当前工作区其他菜单的动作"
          >
            <option value="">跳转菜单...</option>
            {availableMenuNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        )}
      </div>

      {showSoundPicker && (
        <div className="p-2 rounded bg-amber-950/20 border border-amber-500/30 flex flex-wrap gap-1">
          {COMMON_SOUNDS.map((snd) => (
            <button
              key={snd.id}
              type="button"
              onClick={() => {
                addCmd(`[sound] ${snd.id}`);
                setShowSoundPicker(false);
              }}
              className="px-2 py-0.5 text-[10px] rounded bg-slate-900 hover:bg-slate-800 text-amber-200 border border-amber-500/30 cursor-pointer"
            >
              {snd.label}
            </button>
          ))}
        </div>
      )}

      {showMetaBuilder && (
        <div className="p-2.5 rounded bg-purple-950/30 border border-purple-500/40 space-y-2 text-xs">
          <div className="font-semibold text-purple-200 flex items-center justify-between">
            <span>1.14.1 PDC Metadata 指令构造器</span>
            <span className="text-[10px] font-normal text-purple-300/80">
              读取占位符: %deluxemenus_meta_&lt;key&gt;_&lt;type&gt;_[默认值]%
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <select
              value={metaOp}
              onChange={(e) => setMetaOp(e.target.value as typeof metaOp)}
              className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100"
            >
              <option value="set">set (设置)</option>
              <option value="add">add (累加)</option>
              <option value="subtract">subtract (扣减)</option>
              <option value="switch">switch (切换布尔)</option>
              <option value="remove">remove (移除)</option>
            </select>
            <input
              type="text"
              value={metaKey}
              onChange={(e) => setMetaKey(e.target.value)}
              placeholder="key 名称"
              className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono"
            />
            {metaOp !== 'remove' && (
              <>
                <select
                  value={metaType}
                  onChange={(e) => setMetaType(e.target.value as typeof metaType)}
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100"
                >
                  <option value="STRING">STRING</option>
                  <option value="INTEGER">INTEGER</option>
                  <option value="DOUBLE">DOUBLE</option>
                </select>
                <input
                  type="text"
                  value={metaVal}
                  onChange={(e) => setMetaVal(e.target.value)}
                  placeholder="数值/内容"
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono"
                />
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowMetaBuilder(false)}
              className="px-2 py-1 rounded bg-slate-800 text-slate-300 cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={insertBuiltMeta}
              className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-medium cursor-pointer"
            >
              插入指令
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

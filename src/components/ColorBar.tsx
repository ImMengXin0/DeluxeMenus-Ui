import React, { useMemo, useState } from 'react';
import { MC_COLOR_SWATCHES, generateLegacyGradient } from '../core/mcColors';
import { McText } from './McText';

interface ColorBarProps {
  onInsert: (snippet: string) => void;
}

export const ColorBar: React.FC<ColorBarProps> = ({ onInsert }) => {
  const [hex, setHex] = useState('#38BDF8');
  const [showGradient, setShowGradient] = useState(false);
  const [gradText, setGradText] = useState('✦ 渐变标题 ✦');
  const [startHex, setStartHex] = useState('#38BDF8');
  const [midHex, setMidHex] = useState('#818CF8');
  const [useMid, setUseMid] = useState(false);
  const [endHex, setEndHex] = useState('#C084FC');
  const [gradBold, setGradBold] = useState(true);

  const gradientCode = useMemo(() => {
    const stops = useMid ? [startHex, midHex, endHex] : [startHex, endHex];
    return generateLegacyGradient(gradText || '文字', stops, gradBold);
  }, [gradText, startHex, midHex, useMid, endHex, gradBold]);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1 p-1.5 rounded bg-slate-900/90 border border-slate-700/70">
        {MC_COLOR_SWATCHES.map((sw) => (
          <button
            key={sw.code}
            type="button"
            title={`${sw.name} (${sw.code})`}
            onClick={() => onInsert(sw.code)}
            className="w-4 h-4 rounded-sm border border-white/25 hover:scale-110 transition-transform cursor-pointer"
            style={{ backgroundColor: sw.hex }}
          />
        ))}
        <div className="h-4 w-px bg-slate-700 mx-0.5" />
        {[
          { code: '&l', label: 'B', cls: 'font-bold', title: '粗体 &l' },
          { code: '&o', label: 'I', cls: 'italic', title: '斜体 &o' },
          { code: '&n', label: 'U', cls: 'underline', title: '下划线 &n' },
          { code: '&m', label: 'S', cls: 'line-through', title: '删除线 &m' },
          { code: '&r', label: 'R', cls: '', title: '重置 &r' },
        ].map((fmt) => (
          <button
            key={fmt.code}
            type="button"
            title={fmt.title}
            onClick={() => onInsert(fmt.code)}
            className={`px-1.5 py-0.5 text-[11px] rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/60 cursor-pointer ${fmt.cls}`}
          >
            {fmt.label}
          </button>
        ))}
        <div className="h-4 w-px bg-slate-700 mx-0.5" />
        <label className="inline-flex items-center gap-1 cursor-pointer" title="选择十六进制颜色">
          <input
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value.toUpperCase())}
            className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
          />
          <button
            type="button"
            onClick={() => onInsert(`&#${hex.replace('#', '')}`)}
            className="px-1.5 py-0.5 text-[11px] rounded bg-indigo-600/40 hover:bg-indigo-600/60 text-indigo-200 border border-indigo-400/40 cursor-pointer"
            title="插入 DeluxeMenus &#RRGGBB 颜色代码"
          >
            &#HEX
          </button>
        </label>
        <button
          type="button"
          onClick={() => setShowGradient((v) => !v)}
          className={`px-1.5 py-0.5 text-[11px] rounded border cursor-pointer ${
            showGradient
              ? 'bg-sky-500/40 text-white border-sky-300/60'
              : 'bg-gradient-to-r from-sky-500/30 to-purple-500/30 hover:from-sky-500/50 hover:to-purple-500/50 text-sky-200 border-sky-400/30'
          }`}
          title="打开自定义 &#RRGGBB 逐字渐变生成器"
        >
          渐变生成器
        </button>
      </div>

      {showGradient && (
        <div className="p-2.5 rounded bg-slate-900/95 border border-sky-500/40 space-y-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1 text-slate-300">
              <span>起</span>
              <input
                type="color"
                value={startHex}
                onChange={(e) => setStartHex(e.target.value.toUpperCase())}
                className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={useMid}
                onChange={(e) => setUseMid(e.target.checked)}
                className="accent-sky-500"
              />
              <span>中</span>
              {useMid && (
                <input
                  type="color"
                  value={midHex}
                  onChange={(e) => setMidHex(e.target.value.toUpperCase())}
                  className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                />
              )}
            </label>
            <label className="inline-flex items-center gap-1 text-slate-300">
              <span>止</span>
              <input
                type="color"
                value={endHex}
                onChange={(e) => setEndHex(e.target.value.toUpperCase())}
                className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer ml-auto">
              <input
                type="checkbox"
                checked={gradBold}
                onChange={(e) => setGradBold(e.target.checked)}
                className="accent-sky-500"
              />
              <span>粗体 &amp;l</span>
            </label>
          </div>

          <input
            type="text"
            value={gradText}
            onChange={(e) => setGradText(e.target.value)}
            placeholder="输入需要渐变的文字..."
            className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-100"
          />

          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-slate-950 border border-slate-800">
            <div className="truncate text-xs">
              <McText text={gradientCode} />
            </div>
            <button
              type="button"
              onClick={() => {
                onInsert(gradientCode);
                setShowGradient(false);
              }}
              className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-medium shrink-0 cursor-pointer"
            >
              插入渐变
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

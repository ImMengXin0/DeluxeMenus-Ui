import React, { useMemo, useState } from 'react';
import { Package, Plus, Search, ShieldCheck, Zap } from 'lucide-react';
import { MATERIAL_CATALOG, type MaterialCategory } from '../core/materials';
import { resolveItemSlots } from '../core/slots';
import type { MenuItem } from '../core/types';
import { ItemIcon } from './ItemIcon';
import { McText } from './McText';

interface LeftSidebarProps {
  items: MenuItem[];
  selectedItemId: string | null;
  selectedSlot: number | null;
  useRemoteTextures: boolean;
  mockPlaceholders: boolean;
  onSelectItem: (item: MenuItem) => void;
  onQuickApplyMaterial: (materialId: string) => void;
  onCreateNewItem: () => void;
}

const CATEGORIES: Array<{ id: 'all' | MaterialCategory; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'border', label: '边框' },
  { id: 'ui', label: 'UI按钮' },
  { id: 'gem', label: '宝石' },
  { id: 'gear', label: '装备' },
  { id: 'block', label: '方块' },
  { id: 'head', label: '头颅' },
  { id: 'potion', label: '药水' },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  items,
  selectedItemId,
  selectedSlot,
  useRemoteTextures,
  mockPlaceholders,
  onSelectItem,
  onQuickApplyMaterial,
  onCreateNewItem,
}) => {
  const [tab, setTab] = useState<'materials' | 'items'>('materials');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | MaterialCategory>('all');
  const [visibleLimit, setVisibleLimit] = useState(120);

  const filteredMaterials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MATERIAL_CATALOG.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return m.id.toLowerCase().includes(q) || m.zh.toLowerCase().includes(q);
    });
  }, [query, category]);

  const displayedMaterials = useMemo(
    () => filteredMaterials.slice(0, visibleLimit),
    [filteredMaterials, visibleLimit]
  );

  return (
    <aside className="w-72 shrink-0 border-r border-slate-800 bg-slate-900/50 flex flex-col min-h-0">
      <div className="grid grid-cols-2 border-b border-slate-800 text-xs">
        <button
          type="button"
          onClick={() => setTab('materials')}
          className={`py-2.5 font-medium border-b-2 cursor-pointer ${
            tab === 'materials'
              ? 'border-sky-400 text-sky-300 bg-slate-900/70'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          材质图标库
        </button>
        <button
          type="button"
          onClick={() => setTab('items')}
          className={`py-2.5 font-medium border-b-2 cursor-pointer ${
            tab === 'items'
              ? 'border-sky-400 text-sky-300 bg-slate-900/70'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          菜单物品 ({items.length})
        </button>
      </div>

      {tab === 'materials' ? (
        <div className="flex flex-col flex-1 min-h-0 p-2.5 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(120);
              }}
              placeholder="搜 MC 1.21.11 全物品 (中文/英文ID)..."
              className="w-full pl-8 pr-2 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 focus:border-sky-500 focus:outline-none text-slate-100"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  setVisibleLimit(120);
                }}
                className={`px-1.5 py-0.5 text-[10px] rounded border cursor-pointer ${
                  category === c.id
                    ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="text-[10px] text-slate-500 px-0.5 flex items-center justify-between">
            <span>
              {selectedSlot !== null
                ? `点击替换槽位 #${selectedSlot}，或拖入格子`
                : '拖拽图标到右侧箱子格子里'}
            </span>
            <span className="font-mono text-slate-400">
              {filteredMaterials.length} 项
            </span>
          </div>

          <div className="flex-1 overflow-y-auto grid grid-cols-4 gap-1.5 content-start pr-0.5">
            {displayedMaterials.map((mat) => (
              <button
                key={mat.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/dm-material', mat.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => onQuickApplyMaterial(mat.id)}
                title={`${mat.zh} (${mat.id})`}
                className="flex flex-col items-center justify-center p-1.5 rounded bg-slate-950/70 hover:bg-slate-800 border border-slate-800/90 hover:border-sky-500/50 cursor-grab active:cursor-grabbing transition-colors"
              >
                <ItemIcon
                  material={mat.id}
                  size={24}
                  showBadge={false}
                  useRemoteTextures={useRemoteTextures}
                />
                <span className="mt-1 text-[9px] text-slate-400 truncate w-full text-center">
                  {mat.zh}
                </span>
              </button>
            ))}

            {displayedMaterials.length < filteredMaterials.length && (
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 160)}
                className="col-span-4 py-1.5 mt-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] border border-slate-700 cursor-pointer"
              >
                加载更多 ({displayedMaterials.length} / {filteredMaterials.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col flex-1 min-h-0 p-2.5 space-y-2">
          <button
            type="button"
            onClick={onCreateNewItem}
            className="w-full py-1.5 px-2.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> 新建物品条目
          </button>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
            {items.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-8">
                <Package className="w-6 h-6 mx-auto mb-1 opacity-50" />
                暂无物品配置
              </div>
            ) : (
              items.map((item) => {
                const slots = resolveItemSlots(item);
                const isSelected = item.id === selectedItemId;
                const cmdCount =
                  (item.click_commands?.length ?? 0) +
                  (item.left_click_commands?.length ?? 0) +
                  (item.right_click_commands?.length ?? 0) +
                  (item.shift_left_click_commands?.length ?? 0) +
                  (item.shift_right_click_commands?.length ?? 0) +
                  (item.middle_click_commands?.length ?? 0);
                const hasReq = Boolean(
                  item.view_requirement ||
                    item.click_requirement ||
                    item.left_click_requirement ||
                    item.right_click_requirement
                );

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className={`w-full text-left p-2 rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-950/50 border-sky-500/70'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <ItemIcon
                      material={item.material}
                      size={24}
                      glint={Boolean(item.enchantments?.length)}
                      useRemoteTextures={useRemoteTextures}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-slate-100 truncate">
                        <McText
                          text={item.display_name || item.id}
                          mockPlaceholders={mockPlaceholders}
                        />
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 truncate">
                        <span>{item.id}</span>
                        <span>·</span>
                        <span>
                          {slots.length === 0
                            ? '无槽位'
                            : slots.length === 1
                              ? `#${slots[0]}`
                              : `${slots.length}格`}
                        </span>
                        {item.priority !== undefined && (
                          <span className="text-amber-400">p={item.priority}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {cmdCount > 0 && <Zap className="w-3 h-3 text-amber-400" />}
                      {hasReq && <ShieldCheck className="w-3 h-3 text-emerald-400" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </aside>
  );
};

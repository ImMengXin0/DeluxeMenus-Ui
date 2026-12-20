import React, { useState } from 'react';
import {
  Clipboard,
  Copy,
  Eraser,
  Layers,
  MousePointer,
  Paintbrush,
  Sparkles,
  SquareDashedMousePointer,
  Trash2,
} from 'lucide-react';
import { INVENTORY_GEOMETRIES, getItemsForSlot, resolveItemSlots } from '../core/slots';
import type { ItemRarity, MenuConfig, MenuItem } from '../core/types';
import { ItemIcon } from './ItemIcon';
import { McText } from './McText';

export type GridToolMode = 'select' | 'paint' | 'erase';

interface MenuGridProps {
  menu: MenuConfig;
  selectedItemId: string | null;
  selectedSlot: number | null;
  selectedSlots: number[];
  clipboardSummary: string | null;
  toolMode: GridToolMode;
  mockPlaceholders: boolean;
  showSlotNumbers: boolean;
  useRemoteTextures: boolean;
  onToolModeChange: (mode: GridToolMode) => void;
  onSelectSlotAndItem: (
    slot: number,
    itemId: string | null,
    modifiers?: { shift: boolean; ctrl: boolean }
  ) => void;
  onDropMaterialOnSlot: (slot: number, material: string) => void;
  onMoveOrCopySlot: (fromSlot: number, toSlot: number, copy: boolean) => void;
  onPaintSlot: (slot: number) => void;
  onEraseSlot: (slot: number) => void;
  onFillBorder: () => void;
  onAddPriorityVariant: (slot: number) => void;
  onCopySelection: () => void;
  onPasteSelection: () => void;
  onDeleteSelection: () => void;
}

const RARITY_COLORS: Record<ItemRarity, string> = {
  COMMON: '#FFFFFF',
  UNCOMMON: '#FFFF55',
  RARE: '#55FFFF',
  EPIC: '#FF55FF',
};

export const MenuGrid: React.FC<MenuGridProps> = ({
  menu,
  selectedItemId,
  selectedSlot,
  selectedSlots,
  clipboardSummary,
  toolMode,
  mockPlaceholders,
  showSlotNumbers,
  useRemoteTextures,
  onToolModeChange,
  onSelectSlotAndItem,
  onDropMaterialOnSlot,
  onMoveOrCopySlot,
  onPaintSlot,
  onEraseSlot,
  onFillBorder,
  onAddPriorityVariant,
  onCopySelection,
  onPasteSelection,
  onDeleteSelection,
}) => {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPaintingDrag, setIsPaintingDrag] = useState(false);
  const [dragFromSlot, setDragFromSlot] = useState<number | null>(null);

  const geo = INVENTORY_GEOMETRIES[menu.inventory_type] ?? INVENTORY_GEOMETRIES.CHEST;
  const totalSlots = menu.size;
  const cols = geo.cols;

  const selectedSlotItems =
    selectedSlot !== null ? getItemsForSlot(menu.items, selectedSlot) : [];

  const hoveredItems =
    hoveredSlot !== null ? getItemsForSlot(menu.items, hoveredSlot) : [];
  // Prefer showing the currently selected item if it lives on hoveredSlot, otherwise top priority item
  const hoveredPreviewItem: MenuItem | undefined =
    hoveredItems.find((i) => i.id === selectedItemId) ?? hoveredItems[0];

  const handleSlotPointerDown = (slot: number, e: React.MouseEvent) => {
    if (toolMode === 'paint') {
      e.preventDefault();
      setIsPaintingDrag(true);
      onPaintSlot(slot);
      return;
    }
    if (toolMode === 'erase') {
      e.preventDefault();
      setIsPaintingDrag(true);
      onEraseSlot(slot);
      return;
    }

    const itemsHere = getItemsForSlot(menu.items, slot);
    const modifiers = { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
    if (itemsHere.length === 0) {
      onSelectSlotAndItem(slot, null, modifiers);
      return;
    }
    // Cycle or pick top item
    const curIdx = itemsHere.findIndex((i) => i.id === selectedItemId);
    const nextItem =
      !modifiers.shift && !modifiers.ctrl && selectedSlot === slot && curIdx !== -1
        ? itemsHere[(curIdx + 1) % itemsHere.length]
        : itemsHere[0];
    onSelectSlotAndItem(slot, nextItem.id, modifiers);
  };

  const handleSlotMouseEnter = (slot: number) => {
    setHoveredSlot(slot);
    if (!isPaintingDrag) return;
    if (toolMode === 'paint') onPaintSlot(slot);
    else if (toolMode === 'erase') onEraseSlot(slot);
  };

  return (
    <div
      className="flex flex-col items-center justify-center flex-1 min-h-0 p-4 select-none relative"
      onMouseUp={() => setIsPaintingDrag(false)}
      onMouseLeave={() => {
        setIsPaintingDrag(false);
        setHoveredSlot(null);
      }}
    >
      {/* Top Grid Action Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs shadow-lg">
        <button
          type="button"
          onClick={() => onToolModeChange('select')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded cursor-pointer transition-colors ${
            toolMode === 'select'
              ? 'bg-sky-600 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
          title="点击选中，拖拽移动到新槽位（按住 Ctrl 拖拽复制）"
        >
          <MousePointer className="w-3.5 h-3.5" /> 选择/拖拽
        </button>

        <button
          type="button"
          onClick={() => onToolModeChange('paint')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded cursor-pointer transition-colors ${
            toolMode === 'paint'
              ? 'bg-amber-600 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
          title="把当前选中的物品刷到点击或拖过的多个格子里（自动合并 slots 范围）"
        >
          <Paintbrush className="w-3.5 h-3.5" /> 刷子铺格
        </button>

        <button
          type="button"
          onClick={() => onToolModeChange('erase')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded cursor-pointer transition-colors ${
            toolMode === 'erase'
              ? 'bg-rose-600 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
          title="点击或拖过格子以移除物品"
        >
          <Eraser className="w-3.5 h-3.5" /> 橡皮擦
        </button>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

        <button
          type="button"
          onClick={onFillBorder}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          title="为箱子外围空槽位自动填充玻璃板边框"
        >
          <SquareDashedMousePointer className="w-3.5 h-3.5 text-cyan-400" /> 填充边框
        </button>
      </div>

      {/* Minecraft Inventory Container */}
      <div className="mc-chest-panel rounded-[3px] p-3.5 max-w-full overflow-x-auto">
        <div className="mb-2 px-0.5 text-[15px] leading-snug font-medium tracking-wide text-[#404040] truncate max-w-[460px]">
          <McText
            text={menu.menu_title || '&8菜单'}
            defaultColor="#3F3F3F"
            mockPlaceholders={mockPlaceholders}
          />
        </div>

        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${cols}, 44px)`,
          }}
        >
          {Array.from({ length: totalSlots }, (_, slotIdx) => {
            const itemsHere = getItemsForSlot(menu.items, slotIdx);
            const activeHere = itemsHere.find((i) => i.id === selectedItemId) ?? itemsHere[0];
            const isSelectedSlot = selectedSlot === slotIdx;
            const isMultiSelected = selectedSlots.includes(slotIdx);
            const isSelectedItemSlot =
              Boolean(selectedItemId) &&
              itemsHere.some((i) => i.id === selectedItemId);

            return (
              <div
                key={slotIdx}
                draggable={toolMode === 'select' && Boolean(activeHere)}
                onDragStart={(e) => {
                  if (toolMode !== 'select' || !activeHere) return;
                  setDragFromSlot(slotIdx);
                  e.dataTransfer.setData('application/dm-slot', String(slotIdx));
                  e.dataTransfer.effectAllowed = 'copyMove';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = e.ctrlKey || e.altKey ? 'copy' : 'move';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const mat = e.dataTransfer.getData('application/dm-material');
                  if (mat) {
                    onDropMaterialOnSlot(slotIdx, mat);
                    return;
                  }
                  const fromStr = e.dataTransfer.getData('application/dm-slot');
                  const from = fromStr ? Number(fromStr) : dragFromSlot;
                  if (from !== null && !Number.isNaN(from) && from !== slotIdx) {
                    onMoveOrCopySlot(from, slotIdx, e.ctrlKey || e.altKey);
                  }
                  setDragFromSlot(null);
                }}
                onMouseDown={(e) => handleSlotPointerDown(slotIdx, e)}
                onMouseEnter={() => handleSlotMouseEnter(slotIdx)}
                onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}
                className={`mc-slot relative w-[44px] h-[44px] flex items-center justify-center cursor-pointer transition-all ${
                  isSelectedSlot
                    ? 'mc-slot-selected z-20'
                    : isMultiSelected
                      ? 'ring-2 ring-amber-400 z-10'
                      : isSelectedItemSlot
                        ? 'ring-2 ring-sky-400/80 z-10'
                        : ''
                }`}
              >
                {showSlotNumbers && (
                  <span className="absolute top-0.5 left-1 text-[9px] leading-none font-mono text-white/55 pointer-events-none">
                    {slotIdx}
                  </span>
                )}

                {activeHere && (
                  <ItemIcon
                    material={activeHere.material}
                    amount={activeHere.amount}
                    glint={Boolean(activeHere.enchantments && activeHere.enchantments.length > 0)}
                    size={30}
                    useRemoteTextures={useRemoteTextures}
                  />
                )}

                {itemsHere.length > 1 && (
                  <span
                    className="absolute bottom-0.5 left-0.5 px-1 text-[9px] leading-tight font-bold rounded bg-amber-500 text-slate-950 pointer-events-none"
                    title={`此槽位有 ${itemsHere.length} 个不同 priority 层级物品`}
                  >
                    ×{itemsHere.length}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Multi-priority Layer Switcher & Quick Selection Bar */}
      <div className="mt-3 w-full max-w-[520px] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
          {selectedSlot === null ? (
            <span className="text-slate-400">
              点击格子选中，或 <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[10px]">Shift</kbd>/<kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[10px]">Ctrl+点击</kbd> 多选槽位。
            </span>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-slate-400 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  {selectedSlots.length > 1
                    ? `已选 ${selectedSlots.length} 格 (#${selectedSlots.join(',')})`
                    : `槽位 #${selectedSlot}:`}
                </span>
                {selectedSlots.length <= 1 &&
                  (selectedSlotItems.length === 0 ? (
                    <span className="text-slate-500">空槽位</span>
                  ) : (
                    selectedSlotItems.map((it) => {
                      const active = it.id === selectedItemId;
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => onSelectSlotAndItem(selectedSlot, it.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono border cursor-pointer ${
                            active
                              ? 'bg-sky-600/35 border-sky-400 text-sky-100'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {it.id} (p={it.priority ?? 0})
                        </button>
                      );
                    })
                  ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onCopySelection}
                  disabled={!selectedItemId}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 cursor-pointer"
                  title="复制物品 (Ctrl+C)"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onPasteSelection}
                  disabled={!clipboardSummary || selectedSlots.length === 0}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-sky-300 cursor-pointer"
                  title="粘贴到选中槽位 (Ctrl+V)"
                >
                  <Clipboard className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDeleteSelection}
                  disabled={selectedSlots.length === 0 && !selectedItemId}
                  className="p-1 rounded bg-rose-950/70 hover:bg-rose-900 disabled:opacity-30 text-rose-300 cursor-pointer"
                  title="移除选中槽位物品 (Del)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddPriorityVariant(selectedSlot)}
                  className="px-2 py-0.5 rounded text-[11px] bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40 cursor-pointer"
                  title="为该槽位新增一个条件优先级层（如 VIP/非VIP 状态切换）"
                >
                  + 优先级层
                </button>
              </div>
            </>
          )}
        </div>

        {/* Clipboard & Hotkey Hint Strip */}
        <div className="px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span><kbd className="px-1 rounded bg-slate-800 text-slate-200 font-mono">Del</kbd> 删格</span>
            <span><kbd className="px-1 rounded bg-slate-800 text-slate-200 font-mono">Ctrl+C/X/V</kbd> 复制剪切粘贴</span>
            <span><kbd className="px-1 rounded bg-slate-800 text-slate-200 font-mono">Shift+点击</kbd> 连选/多选</span>
            <span><kbd className="px-1 rounded bg-slate-800 text-slate-200 font-mono">↑↓←→</kbd> 移动</span>
          </div>
          {clipboardSummary && (
            <span className="text-sky-300 font-mono truncate max-w-[200px]" title="按 Ctrl+V 粘贴到目标格子">
              📋 已复制: {clipboardSummary}
            </span>
          )}
        </div>
      </div>

      {/* Floating Minecraft Tooltip Preview */}
      {hoveredPreviewItem && !isPaintingDrag && (
        <div
          className="mc-tooltip fixed z-50 pointer-events-none px-3 py-2 rounded-[3px] min-w-[200px] max-w-[340px] text-[13px] leading-[1.35]"
          style={{
            left: Math.min(mousePos.x + 16, window.innerWidth - 360),
            top: Math.min(mousePos.y + 16, window.innerHeight - 240),
          }}
        >
          <div className="font-medium">
            <McText
              text={hoveredPreviewItem.display_name || hoveredPreviewItem.material}
              defaultColor={
                hoveredPreviewItem.rarity
                  ? RARITY_COLORS[hoveredPreviewItem.rarity]
                  : '#FFFFFF'
              }
              mockPlaceholders={mockPlaceholders}
            />
          </div>

          {hoveredPreviewItem.lore && hoveredPreviewItem.lore.length > 0 && (
            <div className="mt-1 space-y-0.5">
              {hoveredPreviewItem.lore.map((line, i) => (
                <div key={i}>
                  <McText
                    text={line}
                    defaultColor="#AA00AA"
                    defaultItalic={true}
                    mockPlaceholders={mockPlaceholders}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 1.14.1 metadata preview footer */}
          {(hoveredPreviewItem.item_model ||
            hoveredPreviewItem.tooltip_style ||
            hoveredPreviewItem.model_data !== undefined ||
            hoveredPreviewItem.view_requirement ||
            resolveItemSlots(hoveredPreviewItem).length > 1) && (
            <div className="mt-2 pt-1.5 border-t border-purple-500/30 text-[10px] text-slate-400 font-mono flex flex-wrap gap-x-2 gap-y-0.5">
              <span>id: {hoveredPreviewItem.id}</span>
              {hoveredPreviewItem.priority !== undefined && (
                <span>p={hoveredPreviewItem.priority}</span>
              )}
              {hoveredPreviewItem.model_data !== undefined && (
                <span>CMD:{hoveredPreviewItem.model_data}</span>
              )}
              {hoveredPreviewItem.item_model && (
                <span className="inline-flex items-center gap-0.5 text-purple-300">
                  <Sparkles className="w-2.5 h-2.5" /> {hoveredPreviewItem.item_model}
                </span>
              )}
              {hoveredPreviewItem.tooltip_style && (
                <span className="text-sky-300">tip:{hoveredPreviewItem.tooltip_style}</span>
              )}
              {hoveredPreviewItem.view_requirement && (
                <span className="text-emerald-300">
                  条件:{hoveredPreviewItem.view_requirement.requirements.length}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

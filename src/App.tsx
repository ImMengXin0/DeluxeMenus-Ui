import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Code2,
  Download,
  Eye,
  FileText,
  FileUp,
  FolderDown,
  Hash,
  Image,
  Keyboard,
  Plus,
  Redo2,
  Settings2,
  ShieldAlert,
  Sliders,
  Undo2,
  X,
} from 'lucide-react';
import { MENU_TEMPLATES } from './core/templates';
import {
  type LintIssue,
  applyAllSafeAutoFixes,
  applyLintFix,
  validateWorkspace,
} from './core/menuValidator';
import { exportWorkspaceAsZip } from './core/zipExport';
import { LintPanel } from './components/LintPanel';
import {
  INVENTORY_GEOMETRIES,
  assignSlotsToItem,
  getItemsForSlot,
  resolveItemSlots,
} from './core/slots';
import {
  type ClipboardSlotEntry,
  copySlotsToClipboard,
  deleteSlotsFromItems,
  makeUniqueItemId,
  moveGridCursor,
  moveOrCopySlotGroup,
  moveOrCopySlotStack,
  pasteClipboardToSlots,
} from './core/editorOps';
import type { MenuConfig, MenuDocument, MenuItem } from './core/types';
import {
  type ParsedMenuEntry,
  parseDeluxeMenuYaml,
  serializeDeluxeMenuYaml,
} from './core/yamlCodec';
import { ItemInspector } from './components/ItemInspector';
import { LeftSidebar } from './components/LeftSidebar';
import { type GridToolMode, MenuGrid } from './components/MenuGrid';
import { MenuSettingsPanel } from './components/MenuSettingsPanel';
import { YamlImportModal, YamlPane } from './components/YamlModalOrPane';

const WORKSPACE_STORAGE_KEY = 'dm1141_editor_workspace_v1';

interface WorkspaceState {
  docs: MenuDocument[];
  activeDocId: string;
}

type RightMode = 'item' | 'menu' | 'yaml';

function newDocId(): string {
  return `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialWorkspace(): WorkspaceState {
  try {
    const saved = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as {
        docs?: Array<{ docId: string; fileName: string; yaml: string }>;
        activeDocId?: string;
      };
      if (Array.isArray(parsed.docs) && parsed.docs.length > 0) {
        const docs: MenuDocument[] = [];
        for (const d of parsed.docs) {
          const { menu } = parseDeluxeMenuYaml(d.yaml);
          docs.push({
            docId: d.docId || newDocId(),
            fileName: d.fileName || 'menu.yml',
            config: menu,
          });
        }
        if (docs.length > 0) {
          const validActive = docs.some((d) => d.docId === parsed.activeDocId)
            ? parsed.activeDocId!
            : docs[0].docId;
          return { docs, activeDocId: validActive };
        }
      }
    }
  } catch {
    // Fallback to starter template
  }

  const firstId = newDocId();
  return {
    docs: [
      {
        docId: firstId,
        fileName: 'dmtest.yml',
        config: structuredClone(MENU_TEMPLATES[0].config),
      },
    ],
    activeDocId: firstId,
  };
}

export function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadInitialWorkspace);
  const [historyByDoc, setHistoryByDoc] = useState<
    Record<string, { past: MenuConfig[]; future: MenuConfig[] }>
  >({});
  const [showLintModal, setShowLintModal] = useState(false);

  const activeDoc = useMemo(
    () =>
      workspace.docs.find((d) => d.docId === workspace.activeDocId) ?? workspace.docs[0],
    [workspace]
  );
  const menu = activeDoc.config;
  const activeHistory = historyByDoc[activeDoc.docId] ?? { past: [], future: [] };

  const lintIssues = useMemo(() => validateWorkspace(workspace.docs), [workspace.docs]);
  const errorOrWarnCount = useMemo(
    () => lintIssues.filter((i) => i.severity === 'error' || i.severity === 'warn').length,
    [lintIssues]
  );
  const availableMenuNames = useMemo(
    () =>
      Array.from(
        new Set(
          workspace.docs.map((d) => d.fileName.replace(/\.(yml|yaml)$/i, '')).filter(Boolean)
        )
      ),
    [workspace.docs]
  );

  const [selectedSlot, setSelectedSlot] = useState<number | null>(22);
  const [selectedSlots, setSelectedSlots] = useState<number[]>([22]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    () => activeDoc.config.items.find((i) => i.id === 'vip_reward_ready')?.id ?? activeDoc.config.items[0]?.id ?? null
  );
  const [clipboardEntries, setClipboardEntries] = useState<ClipboardSlotEntry[]>([]);
  const [hotkeyToast, setHotkeyToast] = useState<string | null>(null);
  const [showHotkeysModal, setShowHotkeysModal] = useState(false);
  const [rightMode, setRightMode] = useState<RightMode>('item');
  const [toolMode, setToolMode] = useState<GridToolMode>('select');
  const [importOpen, setImportOpen] = useState(false);
  const [editingTabId, setEditingTabId] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setHotkeyToast(msg);
  }, []);

  useEffect(() => {
    if (!hotkeyToast) return;
    const t = setTimeout(() => setHotkeyToast(null), 2000);
    return () => clearTimeout(t);
  }, [hotkeyToast]);

  const [mockPlaceholders, setMockPlaceholders] = useState(true);
  const [showSlotNumbers, setShowSlotNumbers] = useState(true);
  const [useRemoteTextures, setUseRemoteTextures] = useState(true);
  const [includeComments, setIncludeComments] = useState(true);

  const serializedYaml = useMemo(
    () => serializeDeluxeMenuYaml(menu, { includeComments }),
    [menu, includeComments]
  );

  // Persist workspace automatically
  useEffect(() => {
    try {
      const payload = {
        activeDocId: workspace.activeDocId,
        docs: workspace.docs.map((d) => ({
          docId: d.docId,
          fileName: d.fileName,
          yaml: serializeDeluxeMenuYaml(d.config, { includeComments: false }),
        })),
      };
      localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [workspace]);

  const commitWorkspace = useCallback((updater: (prev: WorkspaceState) => WorkspaceState) => {
    setWorkspace((prev) => updater(prev));
  }, []);

  const commitMenu = useCallback(
    (updater: (prev: MenuConfig) => MenuConfig) => {
      setWorkspace((ws) => {
        const doc = ws.docs.find((d) => d.docId === ws.activeDocId);
        if (!doc) return ws;
        const nextConfig = updater(doc.config);
        if (nextConfig === doc.config) return ws;

        setHistoryByDoc((h) => {
          const cur = h[doc.docId] ?? { past: [], future: [] };
          return {
            ...h,
            [doc.docId]: {
              past: [...cur.past.slice(-39), doc.config],
              future: [],
            },
          };
        });

        return {
          ...ws,
          docs: ws.docs.map((d) =>
            d.docId === ws.activeDocId ? { ...d, config: nextConfig } : d
          ),
        };
      });
    },
    []
  );

  const undo = useCallback(() => {
    const docId = activeDoc.docId;
    const hist = historyByDoc[docId];
    if (!hist || hist.past.length === 0) return;

    const previous = hist.past[hist.past.length - 1];
    const currentConfig = activeDoc.config;

    setHistoryByDoc((h) => ({
      ...h,
      [docId]: {
        past: hist.past.slice(0, -1),
        future: [currentConfig, ...hist.future.slice(0, 39)],
      },
    }));
    setWorkspace((ws) => ({
      ...ws,
      docs: ws.docs.map((d) => (d.docId === docId ? { ...d, config: previous } : d)),
    }));
  }, [activeDoc, historyByDoc]);

  const redo = useCallback(() => {
    const docId = activeDoc.docId;
    const hist = historyByDoc[docId];
    if (!hist || hist.future.length === 0) return;

    const [next, ...rest] = hist.future;
    const currentConfig = activeDoc.config;

    setHistoryByDoc((h) => ({
      ...h,
      [docId]: {
        past: [...hist.past.slice(-39), currentConfig],
        future: rest,
      },
    }));
    setWorkspace((ws) => ({
      ...ws,
      docs: ws.docs.map((d) => (d.docId === docId ? { ...d, config: next } : d)),
    }));
  }, [activeDoc, historyByDoc]);

  const selectedItem = useMemo(
    () => menu.items.find((i) => i.id === selectedItemId) ?? null,
    [menu.items, selectedItemId]
  );

  const triggerDownloadFile = useCallback((fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.yml') ? fileName : `${fileName}.yml`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleDownloadYaml = useCallback(() => {
    triggerDownloadFile(activeDoc.fileName, serializedYaml);
    showToast(`已导出 ${activeDoc.fileName}`);
  }, [activeDoc.fileName, serializedYaml, triggerDownloadFile, showToast]);

  const clipboardSummary = useMemo(() => {
    if (clipboardEntries.length === 0) return null;
    const totalLayers = clipboardEntries.reduce((s, e) => s + e.items.length, 0);
    if (clipboardEntries.length === 1) {
      return totalLayers > 1
        ? `${clipboardEntries[0].items[0].id} (整格 ${totalLayers} 层)`
        : clipboardEntries[0].items[0].id;
    }
    return `${clipboardEntries.length} 格 (${totalLayers} 个物品)`;
  }, [clipboardEntries]);

  const handleCopySelection = useCallback(() => {
    const targets =
      selectedSlots.length > 0
        ? selectedSlots
        : selectedSlot !== null
          ? [selectedSlot]
          : [];
    const entries = copySlotsToClipboard(menu.items, targets);
    if (entries.length === 0) return;
    setClipboardEntries(entries);
    const totalLayers = entries.reduce((s, e) => s + e.items.length, 0);
    showToast(
      entries.length > 1
        ? `已复制 ${entries.length} 个槽位（共 ${totalLayers} 层物品）`
        : totalLayers > 1
          ? `已整体复制槽位 #${targets[0]}（共 ${totalLayers} 个优先级层）`
          : `已复制物品: ${entries[0].items[0].id}`
    );
  }, [selectedSlots, selectedSlot, menu.items, showToast]);

  const handleDeleteSelection = useCallback(
    (wholeItem = false) => {
      const slotsToDelete =
        selectedSlots.length > 0
          ? selectedSlots
          : selectedSlot !== null
            ? [selectedSlot]
            : [];
      if (slotsToDelete.length === 0 && !selectedItemId) return;

      const nextItems = deleteSlotsFromItems(
        menu.items,
        slotsToDelete,
        selectedItemId,
        wholeItem
      );
      commitMenu(() => ({ ...menu, items: nextItems }));

      if (wholeItem || slotsToDelete.length > 1) {
        setSelectedItemId(null);
      } else if (selectedSlot !== null) {
        const remainingHere = getItemsForSlot(nextItems, selectedSlot);
        setSelectedItemId(remainingHere[0]?.id ?? null);
      }
      showToast(wholeItem ? '已整条删除物品配置' : `已清除 ${slotsToDelete.length} 个槽位`);
    },
    [selectedSlots, selectedSlot, selectedItemId, commitMenu, menu, showToast]
  );

  const handleCutSelection = useCallback(() => {
    const targets =
      selectedSlots.length > 0
        ? selectedSlots
        : selectedSlot !== null
          ? [selectedSlot]
          : [];
    const entries = copySlotsToClipboard(menu.items, targets);
    if (entries.length === 0) return;
    setClipboardEntries(entries);
    handleDeleteSelection(false);
    const totalLayers = entries.reduce((s, e) => s + e.items.length, 0);
    showToast(`已剪切 ${targets.length} 格（共 ${totalLayers} 层物品）`);
  }, [selectedSlots, selectedSlot, menu.items, handleDeleteSelection, showToast]);

  const handlePasteSelection = useCallback(() => {
    if (clipboardEntries.length === 0) return;
    const targets =
      selectedSlots.length > 0
        ? selectedSlots
        : selectedSlot !== null
          ? [selectedSlot]
          : [];
    if (targets.length === 0) return;

    const { items: nextItems, pastedItemIds } = pasteClipboardToSlots(
      menu.items,
      clipboardEntries,
      targets,
      menu.size
    );
    commitMenu(() => ({ ...menu, items: nextItems }));
    if (pastedItemIds.length > 0) {
      setSelectedItemId(pastedItemIds[0]);
      setRightMode('item');
    }
    showToast(`已粘贴 ${pastedItemIds.length} 个物品到选中位置`);
  }, [clipboardEntries, selectedSlots, selectedSlot, menu, commitMenu, showToast]);

  const handleDuplicateToNextEmpty = useCallback(() => {
    const sourceSlot = selectedSlot;
    if (sourceSlot === null) return;
    const clip = copySlotsToClipboard(menu.items, [sourceSlot]);
    if (clip.length === 0) return;

    let targetSlot: number | null = null;
    const start = sourceSlot + 1;
    for (let offset = 0; offset < menu.size; offset++) {
      const idx = (start + offset) % menu.size;
      if (getItemsForSlot(menu.items, idx).length === 0) {
        targetSlot = idx;
        break;
      }
    }
    if (targetSlot === null) {
      showToast('当前菜单已满，没有空槽位可克隆');
      return;
    }
    const { items: nextItems, pastedItemIds } = pasteClipboardToSlots(
      menu.items,
      clip,
      [targetSlot],
      menu.size
    );
    commitMenu(() => ({ ...menu, items: nextItems }));
    setSelectedSlot(targetSlot);
    setSelectedSlots([targetSlot]);
    setSelectedItemId(pastedItemIds[0] ?? null);
    showToast(
      clip[0].items.length > 1
        ? `已整格克隆 ${clip[0].items.length} 层到槽位 #${targetSlot}`
        : `已快速克隆到槽位 #${targetSlot}`
    );
  }, [selectedSlot, menu, commitMenu, showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      const isEditing =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(el?.isContentEditable);

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      // Ctrl+S works everywhere to export .yml instead of browser Save Page dialog
      if (mod && key === 's') {
        e.preventDefault();
        handleDownloadYaml();
        return;
      }

      if (isEditing) return;

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && key === 'c') {
        e.preventDefault();
        handleCopySelection();
        return;
      }
      if (mod && key === 'x') {
        e.preventDefault();
        handleCutSelection();
        return;
      }
      if (mod && key === 'v') {
        e.preventDefault();
        handlePasteSelection();
        return;
      }
      if (mod && key === 'd') {
        e.preventDefault();
        handleDuplicateToNextEmpty();
        return;
      }
      if (mod && key === 'a') {
        e.preventDefault();
        const all = Array.from({ length: menu.size }, (_, i) => i);
        setSelectedSlots(all);
        showToast(`已全选 ${all.length} 个槽位`);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelection(e.shiftKey);
        return;
      }

      if (e.key === 'Escape') {
        if (showLintModal) {
          setShowLintModal(false);
        } else if (showHotkeysModal) {
          setShowHotkeysModal(false);
        } else if (importOpen) {
          setImportOpen(false);
        } else if (selectedSlots.length > 1) {
          setSelectedSlots(selectedSlot !== null ? [selectedSlot] : []);
          showToast('已取消多选');
        }
        return;
      }

      // Arrow keys navigate grid cursor (Shift+Arrow adds to multi-selection)
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        const geo = INVENTORY_GEOMETRIES[menu.inventory_type] ?? INVENTORY_GEOMETRIES.CHEST;
        const dir =
          e.key === 'ArrowUp'
            ? 'up'
            : e.key === 'ArrowDown'
              ? 'down'
              : e.key === 'ArrowLeft'
                ? 'left'
                : 'right';
        const nextSlot = moveGridCursor(selectedSlot, dir, geo.cols, menu.size);
        setSelectedSlot(nextSlot);
        if (e.shiftKey) {
          setSelectedSlots((prev) =>
            prev.includes(nextSlot) ? prev : [...prev, nextSlot]
          );
        } else {
          setSelectedSlots([nextSlot]);
        }
        const itemsHere = getItemsForSlot(menu.items, nextSlot);
        setSelectedItemId(itemsHere[0]?.id ?? null);
        return;
      }

      // Tool switching shortcuts (without Ctrl/Alt/Meta)
      if (!mod && !e.altKey) {
        if (key === 'v' || key === '1') {
          setToolMode('select');
          showToast('切换到：选择/拖拽');
        } else if (key === 'b' || key === '2') {
          setToolMode('paint');
          showToast('切换到：刷子铺格');
        } else if (key === 'e' || key === '3') {
          setToolMode('erase');
          showToast('切换到：橡皮擦');
        } else if (e.key === '?') {
          setShowHotkeysModal((v) => !v);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    undo,
    redo,
    handleDownloadYaml,
    handleCopySelection,
    handleCutSelection,
    handlePasteSelection,
    handleDuplicateToNextEmpty,
    handleDeleteSelection,
    menu.size,
    menu.inventory_type,
    menu.items,
    selectedSlot,
    selectedSlots.length,
    showLintModal,
    showHotkeysModal,
    importOpen,
    showToast,
  ]);

  const switchToDoc = (doc: MenuDocument) => {
    setWorkspace((ws) => ({ ...ws, activeDocId: doc.docId }));
    const firstItem = doc.config.items[0] ?? null;
    setSelectedItemId(firstItem?.id ?? null);
    const firstSlots = firstItem ? resolveItemSlots(firstItem) : [];
    const s = firstSlots[0] ?? null;
    setSelectedSlot(s);
    setSelectedSlots(s !== null ? [s] : []);
  };

  const handleAddBlankDoc = () => {
    const docId = newDocId();
    const blank = structuredClone(MENU_TEMPLATES[2].config);
    const n = workspace.docs.length + 1;
    const newDoc: MenuDocument = {
      docId,
      fileName: `menu_${n}.yml`,
      config: { ...blank, open_command: `menu${n}` },
    };
    commitWorkspace((ws) => ({
      docs: [...ws.docs, newDoc],
      activeDocId: docId,
    }));
    setSelectedItemId(null);
    setSelectedSlot(null);
  };

  const handleCloseDoc = (docId: string) => {
    if (workspace.docs.length <= 1) return;
    const remaining = workspace.docs.filter((d) => d.docId !== docId);
    const nextActive =
      workspace.activeDocId === docId ? remaining[0] : activeDoc;
    commitWorkspace(() => ({
      docs: remaining,
      activeDocId: nextActive.docId,
    }));
    if (workspace.activeDocId === docId) {
      const first = nextActive.config.items[0] ?? null;
      setSelectedItemId(first?.id ?? null);
      setSelectedSlot(first ? resolveItemSlots(first)[0] ?? null : null);
    }
  };

  const handleSelectSlotAndItem = (
    slot: number,
    itemId: string | null,
    modifiers?: { shift: boolean; ctrl: boolean }
  ) => {
    if (modifiers?.ctrl) {
      setSelectedSlot(slot);
      setSelectedSlots((prev) =>
        prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
      );
      if (itemId) setSelectedItemId(itemId);
      return;
    }

    if (modifiers?.shift && selectedSlot !== null) {
      // Select rectangular or contiguous range? Let's select linear slot range from anchor to clicked!
      const low = Math.min(selectedSlot, slot);
      const high = Math.max(selectedSlot, slot);
      const range: number[] = [];
      for (let i = low; i <= high; i++) range.push(i);
      setSelectedSlots(range);
      if (itemId) setSelectedItemId(itemId);
      return;
    }

    setSelectedSlot(slot);
    setSelectedSlots([slot]);
    setSelectedItemId(itemId);
    if (itemId) setRightMode('item');
  };

  const handleQuickApplyMaterial = (materialId: string) => {
    if (selectedItem) {
      commitMenu((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === selectedItem.id ? { ...it, material: materialId } : it
        ),
      }));
      return;
    }
    if (selectedSlot !== null) {
      handleDropMaterialOnSlot(selectedSlot, materialId);
    }
  };

  const handleDropMaterialOnSlot = (slot: number, material: string) => {
    const existingHere = getItemsForSlot(menu.items, slot);
    if (existingHere.length > 0) {
      const target = existingHere[0];
      commitMenu((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === target.id ? { ...it, material } : it
        ),
      }));
      setSelectedSlot(slot);
      setSelectedItemId(target.id);
      setRightMode('item');
      return;
    }

    const newId = makeUniqueItemId(material, menu.items);
    const created: MenuItem = {
      id: newId,
      material,
      slot,
      display_name: `&f${material}`,
    };
    commitMenu((prev) => ({
      ...prev,
      items: [...prev.items, created],
    }));
    setSelectedSlot(slot);
    setSelectedItemId(newId);
    setRightMode('item');
  };

  const handleMoveOrCopySlot = (fromSlot: number, toSlot: number, copy: boolean) => {
    const sourceItems = getItemsForSlot(menu.items, fromSlot);
    if (sourceItems.length === 0) return;

    // Multi-slot group drag when dragging one of multiple selected slots
    if (selectedSlots.length > 1 && selectedSlots.includes(fromSlot)) {
      const delta = toSlot - fromSlot;
      const { items: nextItems, nextSelectedSlots } = moveOrCopySlotGroup(
        menu.items,
        selectedSlots,
        delta,
        menu.size,
        copy
      );
      if (nextItems === menu.items) {
        showToast('目标区域超出容器边界，无法整体移动');
        return;
      }
      commitMenu((prev) => ({ ...prev, items: nextItems }));
      setSelectedSlot(toSlot);
      setSelectedSlots(nextSelectedSlots);
      const topAtDest = getItemsForSlot(nextItems, toSlot);
      setSelectedItemId(topAtDest[0]?.id ?? null);
      showToast(
        copy
          ? `已整体复制 ${selectedSlots.length} 个槽位`
          : `已整体移动 ${selectedSlots.length} 个槽位`
      );
      return;
    }

    // Single-slot drag: moves/swaps/copies ALL priority layers (xN) occupying fromSlot together!
    const nextItems = moveOrCopySlotStack(menu.items, fromSlot, toSlot, copy);
    commitMenu(() => ({ ...menu, items: nextItems }));
    setSelectedSlot(toSlot);
    setSelectedSlots([toSlot]);
    if (copy) {
      const destTop = getItemsForSlot(nextItems, toSlot);
      setSelectedItemId(destTop[0]?.id ?? null);
    } else {
      const movedTop = getItemsForSlot(nextItems, toSlot);
      if (!movedTop.some((i) => i.id === selectedItemId)) {
        setSelectedItemId(movedTop[0]?.id ?? null);
      }
    }
    if (sourceItems.length > 1) {
      showToast(
        copy
          ? `已整体复制槽位 #${fromSlot} (${sourceItems.length} 层) → #${toSlot}`
          : `已整体移动槽位 #${fromSlot} (${sourceItems.length} 层) → #${toSlot}`
      );
    }
  };

  const handlePaintSlot = (slot: number) => {
    if (!selectedItem) {
      handleDropMaterialOnSlot(slot, 'GRAY_STAINED_GLASS_PANE');
      return;
    }
    const curSlots = resolveItemSlots(selectedItem);
    if (curSlots.includes(slot)) return;
    commitMenu((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === selectedItem.id ? assignSlotsToItem(it, [...curSlots, slot]) : it
      ),
    }));
    setSelectedSlot(slot);
  };

  const handleEraseSlot = (slot: number) => {
    const itemsHere = getItemsForSlot(menu.items, slot);
    if (itemsHere.length === 0) return;
    const target = itemsHere[0];
    const slots = resolveItemSlots(target).filter((s) => s !== slot);

    commitMenu((prev) => ({
      ...prev,
      items:
        slots.length === 0
          ? prev.items.filter((it) => it.id !== target.id)
          : prev.items.map((it) =>
              it.id === target.id ? assignSlotsToItem(it, slots) : it
            ),
    }));

    if (selectedItemId === target.id && slots.length === 0) {
      setSelectedItemId(null);
    }
  };

  const handleFillBorder = () => {
    if (menu.inventory_type !== 'CHEST') return;
    const size = menu.size;
    const rows = size / 9;
    const borderSlots: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 9; c++) {
        if (r === 0 || r === rows - 1 || c === 0 || c === 8) {
          const idx = r * 9 + c;
          if (getItemsForSlot(menu.items, idx).length === 0) {
            borderSlots.push(idx);
          }
        }
      }
    }
    if (borderSlots.length === 0) return;

    const borderId = makeUniqueItemId('border_pane', menu.items);
    const borderItem = assignSlotsToItem(
      {
        id: borderId,
        material: 'GRAY_STAINED_GLASS_PANE',
        display_name: '&r',
        item_flags: ['HIDE_ADDITIONAL_TOOLTIP'],
      },
      borderSlots
    );
    commitMenu((prev) => ({
      ...prev,
      items: [...prev.items, borderItem],
    }));
    setSelectedSlot(borderSlots[0]);
    setSelectedItemId(borderId);
    setRightMode('item');
  };

  const handleAddPriorityVariant = (slot: number) => {
    const existing = getItemsForSlot(menu.items, slot);
    const maxP = existing.reduce((m, i) => Math.max(m, i.priority ?? 0), 0);
    const newId = makeUniqueItemId(`slot_${slot}_alt`, menu.items);
    const nextItem: MenuItem = {
      id: newId,
      material: existing.length ? 'BARRIER' : 'DIAMOND',
      slot,
      priority: existing.length ? maxP + 1 : 1,
      display_name: existing.length ? '&c未解锁状态' : '&a新物品',
    };
    commitMenu((prev) => ({
      ...prev,
      items: [...prev.items, nextItem],
    }));
    setSelectedSlot(slot);
    setSelectedItemId(newId);
    setRightMode('item');
  };

  const handleUpdateItem = (updated: MenuItem) => {
    commitMenu((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === selectedItemId ? updated : it)),
    }));
    if (updated.id !== selectedItemId) {
      setSelectedItemId(updated.id);
    }
  };

  const handleDuplicateItem = (item: MenuItem) => {
    const cloned = structuredClone(item);
    cloned.id = makeUniqueItemId(`${item.id}_copy`, menu.items);
    commitMenu((prev) => ({
      ...prev,
      items: [...prev.items, cloned],
    }));
    setSelectedItemId(cloned.id);
  };

  const handleDeleteItem = (id: string) => {
    commitMenu((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
    if (selectedItemId === id) setSelectedItemId(null);
  };

  const handleCreateNewItem = () => {
    let targetSlot = selectedSlot ?? 0;
    for (let s = 0; s < menu.size; s++) {
      if (getItemsForSlot(menu.items, s).length === 0) {
        targetSlot = s;
        break;
      }
    }
    handleDropMaterialOnSlot(targetSlot, 'DIAMOND');
  };

  const handleApplyYaml = (text: string) => {
    try {
      const { menu: parsed, warnings } = parseDeluxeMenuYaml(text);
      commitMenu(() => parsed);
      setSelectedItemId(parsed.items[0]?.id ?? null);
      const firstSlots = parsed.items[0] ? resolveItemSlots(parsed.items[0]) : [];
      setSelectedSlot(firstSlots[0] ?? null);
      return { ok: true, warnings };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  };

  const handleImportMenus = (entries: ParsedMenuEntry[], replaceCurrent: boolean) => {
    if (entries.length === 0) return;
    if (replaceCurrent && entries.length === 1) {
      const entry = entries[0];
      commitWorkspace((ws) => ({
        ...ws,
        docs: ws.docs.map((d) =>
          d.docId === ws.activeDocId
            ? { ...d, fileName: entry.name || d.fileName, config: entry.menu }
            : d
        ),
      }));
      const first = entry.menu.items[0] ?? null;
      setSelectedItemId(first?.id ?? null);
      setSelectedSlot(first ? resolveItemSlots(first)[0] ?? null : null);
      return;
    }

    const newDocs: MenuDocument[] = entries.map((entry) => ({
      docId: newDocId(),
      fileName: entry.name.endsWith('.yml') ? entry.name : `${entry.name}.yml`,
      config: entry.menu,
    }));
    commitWorkspace((ws) => ({
      docs: [...ws.docs, ...newDocs],
      activeDocId: newDocs[0].docId,
    }));
    const first = newDocs[0].config.items[0] ?? null;
    setSelectedItemId(first?.id ?? null);
    setSelectedSlot(first ? resolveItemSlots(first)[0] ?? null : null);
  };

  const handleDownloadAllZip = async () => {
    const blob = await exportWorkspaceAsZip(workspace.docs, includeComments);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deluxemenus_menus.zip';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已打包导出 ${workspace.docs.length} 个菜单 + config_snippet.yml`);
  };

  const handleJumpToIssue = (issue: LintIssue) => {
    const doc = workspace.docs.find((d) => d.docId === issue.docId);
    if (doc) {
      setWorkspace((ws) => ({ ...ws, activeDocId: doc.docId }));
      if (issue.itemId) {
        const it = doc.config.items.find((x) => x.id === issue.itemId);
        if (it) {
          setSelectedItemId(it.id);
          const s = resolveItemSlots(it)[0] ?? null;
          setSelectedSlot(s);
          setSelectedSlots(s !== null ? [s] : []);
          setRightMode('item');
        }
      } else if (issue.slot !== undefined) {
        setSelectedSlot(issue.slot);
        setSelectedSlots([issue.slot]);
        setRightMode('item');
      } else {
        setRightMode('menu');
      }
    }
    setShowLintModal(false);
  };

  const handleFixIssue = (issue: LintIssue) => {
    setWorkspace((ws) => ({
      ...ws,
      docs: applyLintFix(ws.docs, issue),
    }));
    showToast(`已修复: ${issue.title}`);
  };

  const handleFixAllSafe = () => {
    setWorkspace((ws) => ({
      ...ws,
      docs: applyAllSafeAutoFixes(ws.docs),
    }));
    showToast('已完成全部安全自动修复');
  };

  const handleLoadTemplate = (templateId: string) => {
    const tpl = MENU_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const cloned = structuredClone(tpl.config);
    commitMenu(() => cloned);
    setSelectedItemId(cloned.items[0]?.id ?? null);
    setSelectedSlot(cloned.items[0] ? resolveItemSlots(cloned.items[0])[0] ?? 0 : null);
    setRightMode('item');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0e14] text-slate-100 overflow-hidden">
      {/* Top Navbar */}
      <header className="h-12 shrink-0 px-3 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-sky-500 to-purple-600 flex items-center justify-center font-bold text-xs shadow">
            DM
          </div>
          <div className="text-sm font-semibold leading-tight flex items-center gap-1.5">
            <span>DeluxeMenus UI 编辑器</span>
            <span className="px-1.5 py-0.5 text-[10px] rounded bg-purple-600/30 text-purple-200 border border-purple-400/30 font-mono">
              v1.14.1
            </span>
          </div>

          <div className="h-5 w-px bg-slate-800 mx-1" />

          <select
            aria-label="加载预设模板"
            value=""
            onChange={(e) => {
              if (e.target.value) handleLoadTemplate(e.target.value);
            }}
            className="px-2 py-1 text-xs rounded bg-slate-900 border border-slate-700 text-slate-300 cursor-pointer"
          >
            <option value="" disabled>
              套用示例模板...
            </option>
            {MENU_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={undo}
            disabled={activeHistory.past.length === 0}
            className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-30 border border-slate-800 text-slate-300 cursor-pointer"
            title="撤销当前菜单 (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={activeHistory.future.length === 0}
            className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-30 border border-slate-800 text-slate-300 cursor-pointer"
            title="重做当前菜单 (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setMockPlaceholders((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
              mockPlaceholders
                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
            title="预览时将常用 PAPI 占位符替换成模拟值"
          >
            <Eye className="w-3.5 h-3.5" /> PAPI预览
          </button>

          <button
            type="button"
            onClick={() => setShowSlotNumbers((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
              showSlotNumbers
                ? 'bg-sky-600/20 border-sky-500/50 text-sky-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
            title="显示/隐藏格子编号"
          >
            <Hash className="w-3.5 h-3.5" /> 编号
          </button>

          <button
            type="button"
            onClick={() => setUseRemoteTextures((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
              useRemoteTextures
                ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
            title="切换使用在线 MC 1.21.11 原版材质贴图/头颅或内置离线矢量图标"
          >
            <Image className="w-3.5 h-3.5" /> 原版贴图
          </button>

          <button
            type="button"
            onClick={() => setShowLintModal(true)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
              errorOrWarnCount > 0
                ? 'bg-amber-600/20 border-amber-500/50 text-amber-200'
                : 'bg-emerald-600/15 border-emerald-500/40 text-emerald-200'
            }`}
            title="检查命令冲突、废弃字段、槽位越界与 MiniMessage 兼容问题"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>体检{errorOrWarnCount > 0 ? ` (${errorOrWarnCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHotkeysModal(true)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer"
            title="查看全部快捷键 (?)"
          >
            <Keyboard className="w-3.5 h-3.5 text-amber-400" /> 快捷键
          </button>

          <div className="h-5 w-px bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" /> 批量导入 YAML
          </button>

          <button
            type="button"
            onClick={handleDownloadYaml}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 导出当前
          </button>

          {workspace.docs.length > 1 && (
            <button
              type="button"
              onClick={() => void handleDownloadAllZip()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-medium cursor-pointer"
              title="打包全部菜单 .yml 和 config_snippet.yml 注册片段为 ZIP"
            >
              <FolderDown className="w-3.5 h-3.5" /> 打包 ZIP ({workspace.docs.length})
            </button>
          )}
        </div>
      </header>

      {/* Multi-Menu Workspace Tabs */}
      <div className="h-9 shrink-0 px-2 border-b border-slate-800 bg-slate-900/70 flex items-center gap-1 overflow-x-auto text-xs">
        {workspace.docs.map((doc) => {
          const isActive = doc.docId === activeDoc.docId;
          const isEditingName = editingTabId === doc.docId;
          return (
            <div
              key={doc.docId}
              onClick={() => {
                if (!isActive) switchToDoc(doc);
              }}
              onDoubleClick={() => setEditingTabId(doc.docId)}
              title="点击切换菜单，双击重命名文件名"
              className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-t border-t border-x cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-[#0b0e14] border-slate-700 text-sky-300 font-medium'
                  : 'bg-slate-950/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3 h-3 shrink-0" />
              {isEditingName ? (
                <input
                  autoFocus
                  type="text"
                  defaultValue={doc.fileName}
                  onBlur={(e) => {
                    const nextName = e.target.value.trim() || doc.fileName;
                    setWorkspace((ws) => ({
                      ...ws,
                      docs: ws.docs.map((d) =>
                        d.docId === doc.docId ? { ...d, fileName: nextName } : d
                      ),
                    }));
                    setEditingTabId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    if (e.key === 'Escape') setEditingTabId(null);
                  }}
                  className="w-28 px-1 py-0 bg-slate-900 border border-sky-500 rounded text-xs font-mono text-slate-100 focus:outline-none"
                />
              ) : (
                <span className="font-mono max-w-[140px] truncate">{doc.fileName}</span>
              )}
              <span className="text-[10px] text-slate-500">({doc.config.items.length})</span>
              {workspace.docs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseDoc(doc.docId);
                  }}
                  className="p-0.5 rounded hover:bg-slate-700 text-slate-500 hover:text-rose-300 cursor-pointer"
                  title="关闭标签页"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleAddBlankDoc}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-slate-400 hover:text-sky-300 hover:bg-slate-800/70 cursor-pointer shrink-0"
          title="新建一个空白菜单标签页"
        >
          <Plus className="w-3 h-3" /> 新建菜单
        </button>
      </div>

      {/* Main 3-Column Workbench */}
      <div className="flex-1 flex min-h-0">
        <LeftSidebar
          items={menu.items}
          selectedItemId={selectedItemId}
          selectedSlot={selectedSlot}
          useRemoteTextures={useRemoteTextures}
          mockPlaceholders={mockPlaceholders}
          onSelectItem={(it) => {
            setSelectedItemId(it.id);
            const slots = resolveItemSlots(it);
            if (slots.length > 0) setSelectedSlot(slots[0]);
            setRightMode('item');
          }}
          onQuickApplyMaterial={handleQuickApplyMaterial}
          onCreateNewItem={handleCreateNewItem}
        />

        {/* Center Canvas */}
        <main className="relative flex-1 flex flex-col min-w-0 min-h-0 bg-[radial-gradient(ellipse_at_center,_#161b26_0%,_#0b0e14_75%)]">
          <MenuGrid
            menu={menu}
            selectedItemId={selectedItemId}
            selectedSlot={selectedSlot}
            selectedSlots={selectedSlots}
            clipboardSummary={clipboardSummary}
            toolMode={toolMode}
            mockPlaceholders={mockPlaceholders}
            showSlotNumbers={showSlotNumbers}
            useRemoteTextures={useRemoteTextures}
            onToolModeChange={setToolMode}
            onSelectSlotAndItem={handleSelectSlotAndItem}
            onDropMaterialOnSlot={handleDropMaterialOnSlot}
            onMoveOrCopySlot={handleMoveOrCopySlot}
            onPaintSlot={handlePaintSlot}
            onEraseSlot={handleEraseSlot}
            onFillBorder={handleFillBorder}
            onAddPriorityVariant={handleAddPriorityVariant}
            onCopySelection={handleCopySelection}
            onPasteSelection={handlePasteSelection}
            onDeleteSelection={() => handleDeleteSelection(false)}
          />

          {hotkeyToast && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-900/95 border border-sky-500/50 text-xs text-sky-200 shadow-lg pointer-events-none">
              {hotkeyToast}
            </div>
          )}
        </main>

        {/* Right Inspector / Menu Settings / Live YAML */}
        <aside className="w-[430px] shrink-0 border-l border-slate-800 bg-slate-900/50 flex flex-col min-h-0">
          <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/70 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setRightMode('item')}
              className={`py-2.5 px-2 font-medium inline-flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                rightMode === 'item'
                  ? 'border-sky-400 text-sky-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> 物品属性
            </button>
            <button
              type="button"
              onClick={() => setRightMode('menu')}
              className={`py-2.5 px-2 font-medium inline-flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                rightMode === 'menu'
                  ? 'border-sky-400 text-sky-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" /> 菜单设置
            </button>
            <button
              type="button"
              onClick={() => setRightMode('yaml')}
              className={`py-2.5 px-2 font-medium inline-flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                rightMode === 'yaml'
                  ? 'border-sky-400 text-sky-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> 实时 YAML
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {rightMode === 'item' &&
              (selectedItem ? (
                <ItemInspector
                  item={selectedItem}
                  allItems={menu.items}
                  maxSlots={menu.size}
                  mockPlaceholders={mockPlaceholders}
                  availableMenuNames={availableMenuNames}
                  onChange={handleUpdateItem}
                  onDuplicate={handleDuplicateItem}
                  onDelete={handleDeleteItem}
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-xs text-slate-500 space-y-3">
                  <Sliders className="w-8 h-8 opacity-40" />
                  <p>当前未选中物品</p>
                  <p className="text-slate-600">
                    请在中间箱子点击已有物品，或从左侧拖入材质图标到格子里。
                  </p>
                  {selectedSlot !== null && (
                    <button
                      type="button"
                      onClick={() => handleDropMaterialOnSlot(selectedSlot, 'DIAMOND')}
                      className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                    >
                      在槽位 #{selectedSlot} 创建物品
                    </button>
                  )}
                </div>
              ))}

            {rightMode === 'menu' && (
              <MenuSettingsPanel
                menu={menu}
                onChange={(next) => commitMenu(() => next)}
              />
            )}

            {rightMode === 'yaml' && (
              <YamlPane
                yamlText={serializedYaml}
                includeComments={includeComments}
                onToggleComments={setIncludeComments}
                onApplyYaml={handleApplyYaml}
                onDownload={handleDownloadYaml}
              />
            )}
          </div>
        </aside>
      </div>

      <YamlImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportMenus={handleImportMenus}
      />

      <LintPanel
        open={showLintModal}
        issues={lintIssues}
        onClose={() => setShowLintModal(false)}
        onJumpToIssue={handleJumpToIssue}
        onFixIssue={handleFixIssue}
        onFixAllSafe={handleFixAllSafe}
      />

      {showHotkeysModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowHotkeysModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-sm text-slate-100 flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-amber-400" /> 编辑器快捷键一览
              </span>
              <button
                type="button"
                onClick={() => setShowHotkeysModal(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2 text-slate-300">
              {[
                ['Del / Backspace', '整格清空选中槽位（含多层叠加物品）'],
                ['Shift + Del', '整条删除当前物品配置（含其所有槽位）'],
                ['Ctrl + C / X / V', '复制 / 剪切 / 粘贴物品到选中槽位'],
                ['Ctrl + D', '快速克隆当前物品到下一个空槽位'],
                ['Shift + 点击 / Ctrl + 点击', '连续多选 / 点选多个槽位（可批量粘贴或删除）'],
                ['↑ ↓ ← → / Shift+方向键', '在格子间移动光标 / 连选范围'],
                ['Ctrl + A', '全选当前容器全部槽位'],
                ['Ctrl + Z / Ctrl + Y', '撤销 / 重做'],
                ['V(1) / B(2) / E(3)', '切换选择 / 刷子铺格 / 橡皮擦工具'],
                ['Ctrl + S', '直接导出当前菜单 .yml 文件'],
                ['Esc', '取消多选或关闭弹窗'],
              ].map(([k, desc]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-1 border-b border-slate-800/70 last:border-0">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono text-[11px] text-amber-300 shrink-0">
                    {k}
                  </kbd>
                  <span className="text-slate-300 text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

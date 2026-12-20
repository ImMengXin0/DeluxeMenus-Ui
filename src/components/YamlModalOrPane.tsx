import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  MessageSquareText,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ParsedMenuEntry, parseDeluxeMenusMultiYaml } from '../core/yamlCodec';

interface YamlPaneProps {
  yamlText: string;
  includeComments: boolean;
  onToggleComments: (val: boolean) => void;
  onApplyYaml: (text: string) => { ok: boolean; error?: string; warnings?: string[] };
  onDownload: () => void;
}

export const YamlPane: React.FC<YamlPaneProps> = ({
  yamlText,
  includeComments,
  onToggleComments,
  onApplyYaml,
  onDownload,
}) => {
  const [draft, setDraft] = useState(yamlText);
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'warn'; msg: string } | null>(
    null
  );

  useEffect(() => {
    if (!dirty) {
      setDraft(yamlText);
    }
  }, [yamlText, dirty]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleApply = () => {
    const res = onApplyYaml(draft);
    if (res.ok) {
      setDirty(false);
      setFeedback({
        type: res.warnings?.length ? 'warn' : 'ok',
        msg: res.warnings?.length ? res.warnings.join('；') : '已同步到可视化画布！',
      });
    } else {
      setFeedback({ type: 'err', msg: res.error || 'YAML 解析失败' });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900/60">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            实时 YAML {dirty && <span className="text-amber-400">(有未应用修改)</span>}
          </span>
          <label
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[11px] text-slate-300 cursor-pointer"
            title="在导出的 YAML 中自动添加中文参数说明注释"
          >
            <input
              type="checkbox"
              checked={includeComments}
              onChange={(e) => {
                setDirty(false);
                onToggleComments(e.target.checked);
              }}
              className="accent-sky-500"
            />
            <MessageSquareText className="w-3 h-3 text-sky-400" />
            <span>带注释</span>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          {dirty && (
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> 应用到画布
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copied ? '已复制' : '复制'}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
          >
            <Download className="w-3 h-3" /> 导出 .yml
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-3 py-1.5 text-xs border-b ${
            feedback.type === 'err'
              ? 'bg-rose-950/70 border-rose-700 text-rose-200'
              : feedback.type === 'warn'
                ? 'bg-amber-950/60 border-amber-700 text-amber-200'
                : 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <textarea
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setDirty(true);
          setFeedback(null);
        }}
        spellCheck={false}
        className="flex-1 w-full p-3 bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed resize-none focus:outline-none"
      />
    </div>
  );
};

interface QueuedImportFile {
  fileName: string;
  entries: ParsedMenuEntry[];
  warnings: string[];
  error?: string;
}

interface YamlImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportMenus: (entries: ParsedMenuEntry[], replaceCurrent: boolean) => void;
}

export const YamlImportModal: React.FC<YamlImportModalProps> = ({
  open,
  onClose,
  onImportMenus,
}) => {
  const [queuedFiles, setQueuedFiles] = useState<QueuedImportFile[]>([]);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [replaceCurrent, setReplaceCurrent] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  if (!open) return null;

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    const results: QueuedImportFile[] = [];
    for (const file of files) {
      try {
        const text = await file.text();
        const baseName = file.name.replace(/\.(yml|yaml|txt)$/i, '') || 'menu';
        const { menus, warnings } = parseDeluxeMenusMultiYaml(text, baseName);
        results.push({
          fileName: file.name,
          entries: menus.map((m) => ({
            name: m.name === baseName ? file.name : `${m.name}.yml`,
            menu: m.menu,
          })),
          warnings,
        });
      } catch (err) {
        results.push({
          fileName: file.name,
          entries: [],
          warnings: [],
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    setQueuedFiles((prev) => [...prev, ...results]);
  };

  const totalParsedMenus = queuedFiles.reduce((acc, f) => acc + f.entries.length, 0);

  const handleConfirmFiles = () => {
    const allEntries = queuedFiles.flatMap((f) => f.entries);
    if (allEntries.length === 0) return;
    onImportMenus(allEntries, replaceCurrent && allEntries.length === 1);
    setQueuedFiles([]);
    setPasteText('');
    setPasteError(null);
    onClose();
  };

  const handleConfirmPaste = () => {
    try {
      const { menus } = parseDeluxeMenusMultiYaml(pasteText, 'imported_menu');
      onImportMenus(
        menus.map((m) => ({
          name: m.name.endsWith('.yml') ? m.name : `${m.name}.yml`,
          menu: m.menu,
        })),
        replaceCurrent && menus.length === 1
      );
      setQueuedFiles([]);
      setPasteText('');
      setPasteError(null);
      onClose();
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span className="font-semibold text-sm text-slate-100">
              导入 DeluxeMenus 1.14.1 YAML 配置（支持批量多文件）
            </span>
            <p className="text-[11px] text-slate-400">
              可一次多选或拖入多个 `.yml` 菜单文件，也可导入含多个 `gui_menus` 的 `config.yml`
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 flex-1 overflow-y-auto text-xs">
          {/* Multi-file Dropzone */}
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.length) {
                void processFiles(e.dataTransfer.files);
              }
            }}
            className={`flex flex-col items-center justify-center gap-1.5 p-5 rounded-lg border-2 border-dashed cursor-pointer transition-colors ${
              isDragging
                ? 'border-sky-400 bg-sky-950/35'
                : 'border-slate-700 bg-slate-950/60 hover:border-slate-500'
            }`}
          >
            <Upload className="w-6 h-6 text-sky-400" />
            <span className="text-slate-200 font-medium">
              点击多选文件，或把多个 `.yml` 文件直接拖到这里
            </span>
            <span className="text-[11px] text-slate-500">
              支持同时导入多个菜单文件（每个菜单会作为独立标签页打开）
            </span>
            <input
              type="file"
              multiple
              accept=".yml,.yaml,.txt"
              onChange={(e) => {
                if (e.target.files?.length) {
                  void processFiles(e.target.files);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />
          </label>

          {/* Queued Files Preview */}
          {queuedFiles.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-300">
                  已解析文件 ({queuedFiles.length} 个文件 → {totalParsedMenus} 个菜单)
                </span>
                <button
                  type="button"
                  onClick={() => setQueuedFiles([])}
                  className="text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  清空列表
                </button>
              </div>

              <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                {queuedFiles.map((qf, idx) => (
                  <div
                    key={idx}
                    className={`px-2.5 py-1.5 rounded border flex items-center justify-between gap-2 ${
                      qf.error
                        ? 'bg-rose-950/40 border-rose-700/70 text-rose-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {qf.error ? (
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono truncate">{qf.fileName}</span>
                      {qf.error ? (
                        <span className="text-[11px] text-rose-300 truncate">{qf.error}</span>
                      ) : (
                        <span className="text-[11px] text-emerald-300 shrink-0">
                          {qf.entries.length} 个菜单 /{' '}
                          {qf.entries.reduce((s, e) => s + e.menu.items.length, 0)} 个物品
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Or Paste YAML Text */}
          <details className="pt-1" open={queuedFiles.length === 0}>
            <summary className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer select-none mb-1.5">
              或者直接粘贴 YAML 文本内容
            </summary>
            {pasteError && (
              <div className="mb-2 p-2 rounded bg-rose-950/70 border border-rose-700 text-rose-200">
                {pasteError}
              </div>
            )}
            <textarea
              rows={9}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                setPasteError(null);
              }}
              placeholder={`menu_title: '&8我的菜单'\nsize: 27\nitems:\n  example:\n    material: DIAMOND\n    slot: 13`}
              spellCheck={false}
              className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </details>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/50">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={replaceCurrent}
              onChange={(e) => setReplaceCurrent(e.target.checked)}
              className="accent-sky-500"
            />
            <span>仅导入单个菜单时覆盖当前标签页（否则作为新标签页打开）</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
            >
              取消
            </button>
            {totalParsedMenus > 0 ? (
              <button
                type="button"
                onClick={handleConfirmFiles}
                className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium cursor-pointer"
              >
                导入全部 ({totalParsedMenus} 个菜单)
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmPaste}
                disabled={!pasteText.trim()}
                className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
              >
                解析并导入文本
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

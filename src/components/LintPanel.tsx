import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { LintIssue } from '../core/menuValidator';

interface LintPanelProps {
  open: boolean;
  issues: LintIssue[];
  onClose: () => void;
  onJumpToIssue: (issue: LintIssue) => void;
  onFixIssue: (issue: LintIssue) => void;
  onFixAllSafe: () => void;
}

export const LintPanel: React.FC<LintPanelProps> = ({
  open,
  issues,
  onClose,
  onJumpToIssue,
  onFixIssue,
  onFixAllSafe,
}) => {
  if (!open) return null;

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warn').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const safeFixableCount = issues.filter(
    (i) =>
      i.fixKind === 'deprecated_hide_flags' ||
      i.fixKind === 'minimessage_title' ||
      i.fixKind === 'minimessage_item_text' ||
      i.fixKind === 'enable_update_interval' ||
      i.fixKind === 'clamp_oob_slots'
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-sm text-slate-100">
              DeluxeMenus 1.14.1 配置体检
            </span>
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              {errorCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-700/60">
                  错误 {errorCount}
                </span>
              )}
              {warnCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/60">
                  警告 {warnCount}
                </span>
              )}
              {infoCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-700/60">
                  提示 {infoCount}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {safeFixableCount > 0 && (
              <button
                type="button"
                onClick={onFixAllSafe}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> 一键修复 ({safeFixableCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs">
          {issues.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-emerald-300">
              <CheckCircle2 className="w-10 h-10 mx-auto opacity-80" />
              <div className="text-sm font-medium">所有菜单配置体检通过！</div>
              <div className="text-slate-400 text-xs">
                未检测到命令冲突、废弃属性、槽位越界或未兼容颜色标签。
              </div>
            </div>
          ) : (
            issues.map((issue) => (
              <div
                key={issue.id}
                className={`p-3 rounded-lg border flex items-start justify-between gap-3 ${
                  issue.severity === 'error'
                    ? 'bg-rose-950/30 border-rose-700/60'
                    : issue.severity === 'warn'
                      ? 'bg-amber-950/25 border-amber-700/50'
                      : 'bg-sky-950/25 border-sky-700/40'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {issue.severity === 'error' ? (
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : issue.severity === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                        {issue.fileName}
                      </span>
                      <span className="font-medium text-slate-100">{issue.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{issue.detail}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onJumpToIssue(issue)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] cursor-pointer"
                  >
                    定位
                  </button>
                  {issue.fixKind && (
                    <button
                      type="button"
                      onClick={() => onFixIssue(issue)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 text-[11px] cursor-pointer"
                    >
                      <Wrench className="w-3 h-3" /> {issue.fixLabel || '修复'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

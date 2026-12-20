# DeluxeHub-Menu-Ui (DeluxeMenus 1.14.1 可视化 UI 编辑器)

> [!IMPORTANT]
> 目前仅兼容 **1.21.11** 版本的 **DeluxeMenus-1.14.1** 版本。如需兼容其他版本以及其他菜单插件，请拉取兼容。

面向 Minecraft **DeluxeMenus 1.14.1** 的可视化菜单编辑器（React + Vite + TypeScript + Electron），支持在线/本地网页开发模式与 Windows 独立便携版 `.exe` 打包。

## 主要功能

- **交互式容器画布与悬浮 Tooltip 仿真**
  - 支持 19 种 `inventory_type`（`CHEST` 9~54 格、`HOPPER`、`DISPENSER`、`ANVIL`、`BREWING`、`WORKBENCH` 等）。
  - 支持选择/拖拽移动与互换（按住 `Ctrl` 拖拽复制）、刷子铺格（自动合并为 `0-8` 范围语法）、橡皮擦、一键填充边框。
  - 完整支持同槽位多优先级层（`×2`、`×3` 角标）的切换、整体拖拽、整格复制/剪切/粘贴与多选区域整体平移。
- **Minecraft 1.21.11 全量物品库（1,505 项）**
  - 基于 `mcasset.cloud` 官方 1.21.11 物品清单、贴图索引与 `zh_cn` 中文翻译生成（含 `1,497` 项原版贴图映射与头颅/凋灵等矢量回退图标）。
  - 支持 `basehead-` / `texture-` / `head-<玩家名>` 真实头颅正面像素头像预览，以及 `hdb-` / `itemsadder-` / `oraxen-` / `nexo-` / `mmoitems-` / `placeholder-` 标识徽章。
- **DeluxeMenus 1.14.1 专属字段与条件编排**
  - 支持 `item_model`、`tooltip_style`、`rarity`、`lore_append_mode`、`light_level`、`model_data`、`nbt_byte`/`nbt_short`/`nbt_string`/`nbt_int`、附魔、`item_flags`、盔甲纹饰、`rgb`、`banner_meta` 等字段。
  - 可视化编辑 `open_requirement`、`view_requirement` 及全部点击 `*_requirement`（含 1.14.1 新增 `string length` 与 `has meta`）。
  - 内置 1.14.1 `[meta]` PDC 指令构造器、常用原版音效预设与跨菜单 `[openguimenu]` 下拉补全。
- **颜色工具、配置体检与多文件工作区**
  - 内置自定义 **双/三色 `&#RRGGBB` 逐字渐变生成器**；预览采用严格传统模式（`strictLegacy`），当标题/物品名/Lore 中出现 `<gradient>` / MiniMessage 标签时实时提示并一键转换为通用 `&#RRGGBB`。
  - 内置 **配置体检 / 一键修复**（跨标签页 `open_command` 重名冲突、已废弃 `hide_*` 选项迁移至 `item_flags`、槽位越界、`update_interval` 缺失、资源包字段提示等）。
  - 支持同时导入/拖入多个 `.yml` 文件（含自动拆分 `config.yml` 中的多份 `gui_menus`），按标签页独立 Undo/Redo，导出附带中文 `#` 参数注释，支持一键打包导出 `deluxemenus_menus.zip`（含 `config_snippet.yml` 注册片段）。
- **常用快捷键**
  - `Del` / `Backspace`：整格清空选中槽位（`Shift + Del` 删除整条物品配置）
  - `Ctrl + C / X / V`：整格/多选复制、剪切与粘贴；`Ctrl + D`：快速克隆
  - `Shift + 点击` / `Ctrl + 点击`：多选槽位；`↑ ↓ ← →`：移动光标
  - `Ctrl + Z / Y`：当前标签页撤销/重做；`Ctrl + S`：导出当前 `.yml`
  - `V(1)` / `B(2)` / `E(3)`：切换选择/刷子/橡皮擦；`Esc`：取消多选/关闭弹窗

## 本地运行与构建

```bash
# 安装依赖
npm install

# 启动本地网页开发服务器
npm run dev

# 运行单元测试
npm test

# 构建静态网页版（输出至 dist/，已配置 base: './'）
npm run build

# 打包 Windows 独立便携版 .exe（输出至 release/）
npm run build:exe
```

## 更新 MC 物品库脚本

```bash
node scripts/generate-mc-catalog.mjs
```

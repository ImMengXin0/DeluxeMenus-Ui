import JSZip from 'jszip';
import type { MenuDocument } from './types';
import { serializeDeluxeMenuYaml } from './yamlCodec';

export function buildConfigSnippet(docs: MenuDocument[]): string {
  const lines = [
    '# 将以下片段粘贴到 plugins/DeluxeMenus/config.yml 的 gui_menus: 下',
    'gui_menus:',
  ];

  const usedKeys = new Set<string>();
  for (const doc of docs) {
    const fileName = doc.fileName.endsWith('.yml') ? doc.fileName : `${doc.fileName}.yml`;
    let key = fileName.replace(/\.(yml|yaml)$/i, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'menu';
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${key}_${suffix++}`;
    }
    usedKeys.add(key);
    lines.push(`  ${key}:`);
    lines.push(`    file: ${fileName}`);
  }
  return lines.join('\n') + '\n';
}

export async function exportWorkspaceAsZip(
  docs: MenuDocument[],
  includeComments: boolean
): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder('gui_menus');

  const usedNames = new Set<string>();
  for (const doc of docs) {
    let fileName = doc.fileName.endsWith('.yml') ? doc.fileName : `${doc.fileName}.yml`;
    if (usedNames.has(fileName.toLowerCase())) {
      const base = fileName.replace(/\.(yml|yaml)$/i, '');
      let n = 2;
      while (usedNames.has(`${base}_${n}.yml`.toLowerCase())) n++;
      fileName = `${base}_${n}.yml`;
    }
    usedNames.add(fileName.toLowerCase());
    const content = serializeDeluxeMenuYaml(doc.config, { includeComments });
    folder?.file(fileName, content);
  }

  zip.file('config_snippet.yml', buildConfigSnippet(docs));
  return zip.generateAsync({ type: 'blob' });
}

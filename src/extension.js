
const vscode = require('vscode');
const path = require('path');

/** @typedef {'name'|'relative'|'absolute'} Mode */

function getSeparator(kind, custom) {
  switch (kind) {
    case 'space': return ' ';
    case 'comma': return ',';
    case 'newline': return '\n';
    case 'custom': return custom ?? '';
  }
  return '\n';
}

function toPosix(p) {
  return p.replace(/\\/g, '/');
}

/**
 * Collect selected URIs from Explorer.
 * VS Code passes (uri?: Uri, uris?: Uri[]) when invoked from the Explorer context menu.
 */
function collectSelectedUris(uri, urisArg) {
  if (Array.isArray(urisArg) && urisArg.length) {
    return urisArg;
  }
  if (uri) {
    return [uri];
  }
  const active = vscode.window.activeTextEditor?.document?.uri;
  return active ? [active] : [];
}

function formatUris(uris, mode, usePosix) {
  return uris.map(u => {
    try {
      switch (mode) {
        case 'name': {
          const name = path.basename(u.fsPath);
          return name;
        }
        case 'relative': {
          const rel = vscode.workspace.asRelativePath(u, false);
          return usePosix ? toPosix(rel) : rel;
        }
        case 'absolute': {
          const abs = u.fsPath;
          return usePosix ? toPosix(abs) : abs;
        }
        default: {
          const rel = vscode.workspace.asRelativePath(u, false);
          return usePosix ? toPosix(rel) : rel;
        }
      }
    } catch (e) {
      return u.fsPath || String(u);
    }
  });
}

async function copyCore(mode, pickSeparator, uri, urisArg) {
  const cfg = vscode.workspace.getConfiguration('copySelectedPaths');
  const defaultSep = cfg.get('defaultSeparator', 'newline');
  const customSep = cfg.get('customSeparator', '');
  const usePosix = cfg.get('usePosixSlashes', true);

  const uris = collectSelectedUris(uri, urisArg);
  if (!uris.length) {
    vscode.window.showInformationMessage('No selection detected.');
    return;
  }

  let sepKey = defaultSep;
  let sep = getSeparator(sepKey, customSep);

  if (pickSeparator) {
    const choice = await vscode.window.showQuickPick(
      [
        { label: 'Newline', detail: '\\n', key: 'newline' },
        { label: 'Space', detail: ' ', key: 'space' },
        { label: 'Comma', detail: ',', key: 'comma' },
        { label: 'Custom…', detail: 'Enter a custom separator', key: 'custom' }
      ],
      { placeHolder: 'Separator' }
    );

    if (!choice) { return; }
    sepKey = choice.key;

    if (sepKey === 'custom') {
      const input = await vscode.window.showInputBox({
        prompt: 'Enter a custom separator',
        value: customSep
      });
      if (input === undefined) { return; }
      sep = input;
    } else {
      sep = getSeparator(sepKey, customSep);
    }
  }

  const parts = formatUris(uris, mode, usePosix);
  const text = parts.join(sep);

  await vscode.env.clipboard.writeText(text);
  vscode.window.setStatusBarMessage(`Copied (${parts.length}) — mode: ${mode}, sep: ${sepKey}`, 3000);
}

/** @param {vscode.ExtensionContext} context */
function activate(context) {
  const cfg = vscode.workspace.getConfiguration('copySelectedPaths');
  const defaultMode = cfg.get('defaultMode', 'relative');

  context.subscriptions.push(
    vscode.commands.registerCommand('copySelectedPaths.copyNames',
      (uri, urisArg) => copyCore('name', false, uri, urisArg)),

    vscode.commands.registerCommand('copySelectedPaths.copyRelative',
      (uri, urisArg) => copyCore('relative', false, uri, urisArg)),

    vscode.commands.registerCommand('copySelectedPaths.copyAbsolute',
      (uri, urisArg) => copyCore('absolute', false, uri, urisArg)),

    vscode.commands.registerCommand('copySelectedPaths.copyWithOptions',
      async (uri, urisArg) => {
        const modePick = await vscode.window.showQuickPick(
          [
            { label: 'Name', key: 'name' },
            { label: 'Relative path', key: 'relative' },
            { label: 'Full path', key: 'absolute' }
          ],
          { placeHolder: 'Output mode', canPickMany: false }
        );
        if (!modePick) { return; }
        await copyCore(modePick.key, true, uri, urisArg);
      }),

    vscode.commands.registerCommand('copySelectedPaths.copyDefault',
      (uri, urisArg) => copyCore(defaultMode, false, uri, urisArg))
  );
}

function deactivate() {}

module.exports = { activate, deactivate };

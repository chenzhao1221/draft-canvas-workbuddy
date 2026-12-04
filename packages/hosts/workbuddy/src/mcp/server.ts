import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isValidDraftType } from '@draft-canvas/core';
import { ADAPTER_VERSION } from '../protocol';
import { resolvePaths } from '../server/paths';
import { DraftService } from './service';

/**
 * Draft Canvas as an MCP App.
 *
 * The WorkBuddy desktop renders MCP Apps widgets inside the conversation: a tool result carrying
 * `_meta.ui.resourceUri` makes the host fetch that `ui://` resource, mount the HTML in a sandboxed
 * iframe and let it talk back over the `ui/*` protocol (`@modelcontextprotocol/ext-apps`). That is
 * how Ardot draws its design canvas, and what this file serves for the draft panel.
 *
 * Two things it buys over the local-page version:
 * - the panel lives in the client, not in a browser tab, and can go fullscreen;
 * - the widget can call `ui/message`, which posts a real user message into the chat and wakes the
 *   agent — so "发给 AI" becomes one click instead of "say something and I'll attach it".
 *
 * It cannot push: MCP has no server → client channel here, so the widget polls `ui://draft-canvas/state`.
 */
export const UI_URI = 'ui://draft-canvas/panel';
export const STATE_URI = 'ui://draft-canvas/state';
export const HISTORY_PREFIX = 'ui://draft-canvas/history/';
export const UI_MIME = 'text/html;profile=mcp-app';

export interface RpcRequest {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: unknown;
}

export interface RpcContext {
  service: DraftService;
  /** Returns the widget HTML; read once and cached. */
  panelHtml(): string;
}

interface ToolDefinition {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  _meta?: Record<string, unknown>;
}

const OPEN_TOOL = 'draft_canvas_open';
const PUBLISH_TOOL = 'draft_canvas_publish';
const QUEUE_TOOL = 'draft_canvas_queue';

function tools(): ToolDefinition[] {
  return [
    {
      name: OPEN_TOOL,
      title: '打开草稿面板',
      description:
        'Open the Draft Canvas panel: the user edits the draft there, and their changes come back as one message. Call this when the user wants to open the panel and this conversation does not show one yet. Do not call it right after draft_canvas_publish: that tool result already contains the panel.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      _meta: { ui: { resourceUri: UI_URI } },
    },
    {
      name: PUBLISH_TOOL,
      title: '把稿子放进草稿面板',
      description:
        'Publish a draft to the Draft Canvas panel that is open in this conversation, then stop writing prose versions of it in the chat. Call this every time you write or revise a draft: pass the full body (never a fragment or a diff) and reuse the same id. The panel shows it, the user edits it there, and their changes come back as one message. The panel is part of this tool result; do not call draft_canvas_open afterwards.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Short slug for this draft. Reuse it for every revision; a new id starts a new draft.' },
          body: { type: 'string', description: 'The full draft text, Markdown, without the code fence.' },
          title: { type: 'string', description: 'Optional short title shown in the panel.' },
          type: {
            type: 'string',
            description:
              'Optional view type. Use "shot-list" for a storyboard of shot cards (each shot a "## S01 · 00:00-00:22" heading with 口播 / 隐喻 / 画面 fields); omit it for a plain draft.',
          },
        },
        required: ['id', 'body'],
        additionalProperties: false,
      },
      _meta: { ui: { resourceUri: UI_URI } },
    },
    {
      name: QUEUE_TOOL,
      title: '排队一段改动',
      // Only used when the widget cannot post a message itself.
      description:
        'Fallback for the panel: queue a changelog so the user’s next message carries it. The panel calls this only if it cannot send a message directly.',
      inputSchema: {
        type: 'object',
        properties: {
          session_id: { type: 'string', description: 'The chat id the panel is attached to.' },
          text: { type: 'string', description: 'The draft-changelog / draft-rewrite fences to deliver.' },
        },
        required: ['session_id', 'text'],
        additionalProperties: false,
      },
    },
  ];
}

function decodeSession(uri: string): string | undefined {
  if (!uri.startsWith(HISTORY_PREFIX)) return undefined;
  const tail = uri.slice(HISTORY_PREFIX.length);
  if (tail === '') return undefined;
  try {
    return decodeURIComponent(tail);
  } catch {
    return tail;
  }
}

/** Handles one JSON-RPC message. Exported so the protocol can be tested without spawning a process. */
export function handleRpc(request: RpcRequest, context: RpcContext): Record<string, unknown> | undefined {
  const id = request.id ?? null;
  const method = request.method ?? '';
  const params = (request.params ?? {}) as Record<string, unknown>;

  if (id === null && method.startsWith('notifications/')) return undefined;

  const reply = (result: unknown): Record<string, unknown> => ({ jsonrpc: '2.0', id, result });
  const fail = (code: number, message: string): Record<string, unknown> => ({ jsonrpc: '2.0', id, error: { code, message } });

  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: typeof params.protocolVersion === 'string' ? params.protocolVersion : '2025-06-18',
        capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
        serverInfo: { name: 'draft-canvas', title: 'Draft Canvas', version: ADAPTER_VERSION },
        instructions:
          'Draft Canvas 面板。调用 draft_canvas_publish 把稿子放进面板，工具结果里就带出面板；面板已经在当前对话里时不要再调 draft_canvas_open，否则会多叠一张同样的面板。',
      });

    case 'ping':
      return reply({});

    case 'tools/list':
      return reply({ tools: tools() });

    case 'tools/call': {
      const name = typeof params.name === 'string' ? params.name : '';
      const args = (params.arguments ?? {}) as Record<string, unknown>;
      if (name === OPEN_TOOL) {
        const snapshot = context.service.snapshot();
        const shown = context.service.panelCardShown(snapshot.activeSessionId);
        context.service.markPanelCardShown(snapshot.activeSessionId);
        return reply({
          content: [
            {
              type: 'text',
              text: shown
                ? '草稿面板已经在这个对话里（就在前面那条工具结果里），不用再打开一次；它会自己刷新到最新稿。'
                : 'Draft Canvas 面板已打开。用户在面板里改稿，改动会作为一条消息发回来。',
            },
          ],
          structuredContent: snapshot,
          // A second UI result in the same chat would mount a second identical panel; the card that
          // is already there polls the state resource, so the text above is enough here.
          ...(shown ? {} : { _meta: { ui: { resourceUri: UI_URI } } }),
        });
      }
      if (name === PUBLISH_TOOL) {
        const draftId = typeof args.id === 'string' ? args.id.trim() : '';
        const body = typeof args.body === 'string' ? args.body : '';
        if (draftId === '' || body.trim() === '') return fail(-32602, 'id and body are required');
        const published = context.service.publish({
          draftId,
          body,
          ...(typeof args.title === 'string' && args.title !== '' ? { title: args.title } : {}),
          ...(typeof args.type === 'string' && isValidDraftType(args.type) ? { type: args.type } : {}),
        });
        const snapshot = context.service.snapshot();
        const sessionId = snapshot.activeSessionId ?? published.sessionId;
        const shown = context.service.panelCardShown(sessionId);
        context.service.markPanelCardShown(sessionId);
        return reply({
          content: [
            {
              type: 'text',
              text: shown
                ? `已放进草稿面板：${published.draftId} 第 ${published.versions} 版。面板已经在这个对话里，会自己刷新到这一版，不用再打开。`
                : `已放进草稿面板：${published.draftId} 第 ${published.versions} 版。用户会在面板里直接改，改动随下一条消息回来。`,
            },
          ],
          structuredContent: { ...published, snapshot },
          ...(shown ? {} : { _meta: { ui: { resourceUri: UI_URI } } }),
        });
      }
      if (name === QUEUE_TOOL) {
        const sessionId = typeof args.session_id === 'string' ? args.session_id : '';
        const text = typeof args.text === 'string' ? args.text : '';
        if (sessionId === '' || text === '') return fail(-32602, 'session_id and text are required');
        const queued = context.service.queue(sessionId, text);
        return reply({
          content: [{ type: 'text', text: `已排队，等你下一条消息带上（共 ${queued.pending} 条待发）。` }],
          structuredContent: queued,
        });
      }
      return fail(-32602, `unknown tool: ${name}`);
    }

    case 'resources/list':
      return reply({
        resources: [
          { uri: UI_URI, name: 'Draft Canvas panel', mimeType: UI_MIME },
          { uri: STATE_URI, name: 'Draft Canvas state', mimeType: 'application/json' },
        ],
      });

    case 'resources/templates/list':
      return reply({ resourceTemplates: [] });

    case 'resources/read': {
      const uri = typeof params.uri === 'string' ? params.uri : '';
      if (uri === UI_URI) {
        return reply({
          contents: [
            {
              uri,
              mimeType: UI_MIME,
              text: context.panelHtml(),
              _meta: { ui: { prefersBorder: false, csp: { resourceDomains: [], connectDomains: [] } } },
            },
          ],
        });
      }
      if (uri === STATE_URI) {
        return reply({
          contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(context.service.snapshot()) }],
        });
      }
      const sessionId = decodeSession(uri);
      if (sessionId !== undefined) {
        return reply({
          contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(context.service.history(sessionId)) }],
        });
      }
      return fail(-32602, `unknown resource: ${uri}`);
    }

    default:
      if (id === null) return undefined;
      return fail(-32601, `method not found: ${method}`);
  }
}

/** `dist/workbuddy/mcp/server.mjs` → `dist/workbuddy`. */
function packageRoot(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), '..');
}

function loadPanelHtml(): () => string {
  const explicit = process.env.DRAFT_CANVAS_PANEL;
  const candidates = [explicit, join(packageRoot(), 'panel', 'widget.html'), join(packageRoot(), 'panel', 'index.html')].filter(
    (candidate): candidate is string => candidate !== undefined && candidate !== '',
  );
  let cached: string | undefined;
  return () => {
    if (cached !== undefined) return cached;
    for (const candidate of candidates) {
      if (!existsSync(candidate)) continue;
      cached = readFileSync(candidate, 'utf8');
      return cached;
    }
    cached = `<!doctype html><meta charset="utf-8"><body style="font:14px system-ui;padding:16px">Draft Canvas: 面板文件缺失。重新运行 <code>npm run package:wb</code>，再重启 WorkBuddy。</body>`;
    return cached;
  };
}

export function main(): void {
  const service = new DraftService(resolvePaths({}));
  service.start();
  const context: RpcContext = { service, panelHtml: loadPanelHtml() };
  let buffer = '';
  const write = (message: Record<string, unknown>): void => {
    process.stdout.write(`${JSON.stringify(message)}\n`);
  };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => {
    buffer += chunk;
    let index = buffer.indexOf('\n');
    while (index >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      index = buffer.indexOf('\n');
      if (line === '') continue;
      let request: RpcRequest;
      try {
        request = JSON.parse(line) as RpcRequest;
      } catch {
        write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } });
        continue;
      }
      try {
        const reply = handleRpc(request, context);
        if (reply !== undefined) write(reply);
      } catch (err) {
        write({
          jsonrpc: '2.0',
          id: request.id ?? null,
          error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
        });
      }
    }
  });
  process.stdin.on('end', () => process.exit(0));
}

/**
 * `npx -y draft-canvas-workbuddy install`: register this connector in `~/.workbuddy/mcp.json` and copy the
 * bundled skills into `~/.workbuddy/skills`. The command is deliberately runnable by an agent: it derives
 * every path from the package it was started from, so it never guesses a checkout or an absolute install path.
 * The client still has to be restarted and the server trusted by the user; this command says so instead of
 * pretending that step is done.
 */
export function installConnector(): void {
  const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const manifestPath = join(packageRoot, 'package.json');
  if (!existsSync(manifestPath)) {
    console.error(`install: ${manifestPath} is missing; run this through the published connector package.`);
    process.exitCode = 1;
    return;
  }
  const version = (JSON.parse(readFileSync(manifestPath, 'utf8')) as { version: string }).version;
  const skills = join(packageRoot, 'skills');
  if (!existsSync(skills)) {
    console.error(`install: ${skills} is missing; run this through the published connector package.`);
    process.exitCode = 1;
    return;
  }

  const home = process.env.WORKBUDDY_HOME?.trim() !== '' && process.env.WORKBUDDY_HOME !== undefined
    ? resolve(process.env.WORKBUDDY_HOME)
    : join(homedir(), '.workbuddy');
  const configPath = join(home, 'mcp.json');

  let config: { mcpServers?: Record<string, unknown> } = {};
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, 'utf8')) as typeof config;
    } catch {
      console.error(`install: ${configPath} is not valid JSON; fix or remove it, then run the command again.`);
      process.exitCode = 1;
      return;
    }
  }
  config.mcpServers = config.mcpServers ?? {};
  config.mcpServers['draft-canvas'] = {
    type: 'stdio',
    command: 'npx',
    args: ['-y', `draft-canvas-workbuddy@${version}`],
    runtime: { type: 'node', version: '>=20.0.0' },
    env: { npm_config_registry: 'https://registry.npmmirror.com' },
    timeout: 30000,
  };
  mkdirSync(home, { recursive: true });
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);

  for (const name of ['draft-fence', 'shot-list']) {
    const source = join(skills, name, 'SKILL.md');
    if (!existsSync(source)) {
      console.error(`install: the package is missing skills/${name}/SKILL.md.`);
      process.exitCode = 1;
      return;
    }
    const target = join(home, 'skills', name);
    mkdirSync(target, { recursive: true });
    copyFileSync(source, join(target, 'SKILL.md'));
  }

  console.log(`registered draft-canvas in ${configPath}`);
  console.log(`copied skills to ${join(home, 'skills')}`);
  console.log('Next: restart WorkBuddy, then trust the draft-canvas connector in its connector settings.');
}

if (process.argv[1] !== undefined && /server\.mjs$|server\.ts$/.test(process.argv[1]) && process.argv[2] !== 'install') main();

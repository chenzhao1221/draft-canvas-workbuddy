# Draft Canvas（WorkBuddy 连接器）

在对话里打开草稿面板：助手把稿子发布到面板，你直接改，改动随下一条消息回到模型。

npm：[draft-canvas-workbuddy](https://www.npmjs.com/package/draft-canvas-workbuddy) ·
仓库：[chenzhao1221/draft-canvas-workbuddy](https://github.com/chenzhao1221/draft-canvas-workbuddy)

当前版本 **0.1.20**，面板支持分镜卡片、三套主题、声音和浮动批注。

## 安装

**一条命令（agent 可直接跑）**：

```bash
npx -y --registry=https://registry.npmmirror.com draft-canvas-workbuddy@0.1.20 install
```

它把 `draft-canvas` 写进 `~/.workbuddy/mcp.json`，并把 `draft-fence`、`shot-list` 技能复制到
`~/.workbuddy/skills/`。之后**需要人重启 WorkBuddy 并在连接器设置里信任 `draft-canvas`**。

> npm 官方源最新仍是 0.1.1；0.1.20 的 publish 在本次发布中因鉴权失败未完成。publish 成功前，请用
> GitHub Release `v0.1.20` 的 zip 安装；zip 里的包才是 0.1.20。

也可以手动添加：WorkBuddy 设置 → 连接器 → 添加自定义连接器，传输 `stdio`，命令 `npx`，参数
`-y draft-canvas-workbuddy`；国内加 `--registry=https://registry.npmmirror.com`（或设
`npm_config_registry`）。保存后重启并信任 `draft-canvas`。

**本地目录**：直接导入本目录，或在配置里用 `node` 加 `bin/draft-canvas.mjs` 的绝对路径启动。

## 包里有什么

| 文件 | 说明 |
|---|---|
| `connector-meta.json` | 连接器元数据（`source` = `draft-canvas`，无认证） |
| `mcp.json` | stdio 传输，`npx -y draft-canvas-workbuddy` 启动，Node ≥ 20，npm 源为 npmmirror |
| `icon.svg` | 64×64 图标 |
| `skills/draft-fence/SKILL.md` | 草稿围栏、changelog、改写请求的格式（与 MCP App 版同一份） |
| `skills/shot-list/SKILL.md` | 口播分镜格式；**技能市场不保证有 shot-list，以包内这份为准** |
| `mcp/server.mjs` | MCP 服务器（无第三方运行时依赖） |
| `panel/widget.html` | 内联的草稿面板（MCP App widget） |
| `bin/draft-canvas.mjs` | npx 入口；无参数时启动 MCP，带 `install` 时写配置和技能 |

## 注意

- npm 包名是 `draft-canvas-workbuddy`；`mcp.json` 的 `args` 与 `package.json` 的 `name`/`bin` 都由
  `scripts/package-workbuddy.mjs` 的 `PACKAGE_NAME` 派生，改包名只需改这一处再重新打包。
- 连接器不自带认证、不写任何本机绝对路径；草稿状态写到宿主自己的 `~/.workbuddy/draft-canvas`。
- 需要人工重启并信任连接器；`install` 不会替你完成这一下。

## 许可

Apache-2.0，见包内 `LICENSE`。与 Kiro Crew 版同源。

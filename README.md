> **【迁移公告 / MIGRATED】本仓库已归档，源码与后续维护已合并至主仓：https://github.com/chenzhao1221/draft-canvas/tree/main/packages/workbuddy**

# Draft Canvas（WorkBuddy 版）

[Draft Canvas by Xingli](https://github.com/chenzhao1221/draft-canvas) 的 WorkBuddy / CodeBuddy Code 版。

在 WorkBuddy / CodeBuddy Code 的对话里直接改 AI 写的稿子。**Draft Canvas** 把草稿放进可编辑的对话卡片（MCP App），你可以把修改发回给助手，并对照新旧版本，逐处审阅改动。

[下载 Release (v0.1.20)](https://github.com/chenzhao1221/draft-canvas-workbuddy/releases/tag/v0.1.20) · [安装连接器](#安装) · [Draft Canvas 项目主页](https://github.com/chenzhao1221/draft-canvas)

![Draft Canvas 面板改稿与框选批注](docs/screenshots/edit-and-comment.png)

<details>
<summary>查看更多截图：逐段审阅对比 &amp; 口播分镜卡片</summary>

![逐段审阅新旧版本差异](docs/screenshots/hunk-review.png)

![口播分镜卡片视图](docs/screenshots/shot-list.png)

</details>

连接器需要 **Node.js 20+**，在 WorkBuddy 设置中添加并信任后即可使用。

面板是 MCP App，渲染在 WorkBuddy / CodeBuddy Code 的对话卡片里。当前发布版本 **0.1.20**：支持分镜卡片
（`type="shot-list"`）、蓝白／纸质／夜间三套主题、声音反馈和浮动批注。技能除 `draft-fence` 外还带 `shot-list`。

与 Kiro Crew 版同源：`packages/core`（围栏解析、版本、changelog、框选改写）和 `packages/ui`（编辑器、
版本翻页、对比与审阅视图）来自同一个 Kiroween Crew App 仓库，这里只保留 WorkBuddy 宿主与连接器打包。
两个版本各自演进，格式与适配器契约以 [`docs/ADAPTER_INTERFACE.md`](docs/ADAPTER_INTERFACE.md)、
[`docs/FENCE_SPEC.md`](docs/FENCE_SPEC.md) 为准。

许可：[Apache-2.0](LICENSE)。第三方组件见 [NOTICE](NOTICE)。

## 在回复里长什么样

面板是对话里的一张卡片，不是侧边栏：高度按内容自己长（夹在 240 px 和屏幕的七成之间），超过就在面板内部滚动——回复区里只有面板这一条滚动条。版式专为卡片收过一遍：40 px 头部、更紧的内边距、分镜内容最宽 800 px，控件一个不少（主题、声音、字号、版本翻页、底部操作条都还在），只是间距比侧边栏版小。

拖动面板底部的细条可以手动定高，双击恢复「跟随内容」。内容列宽三档可选（窄 640 / 标准 800 / 满宽），在右上角 `Aa` 里切换，选择会记住。

## 它做什么

1. 你让助手写一段东西，助手调用 `draft_canvas_publish(id, title, body)` 把**全文**放进面板；分镜加
   `type: "shot-list"`，面板按镜头卡片显示，可切回源码。
2. 面板在对话里展开，你直接改；每一版都留在版本翻页里，可以对比、按 hunk 审阅。
3. 你点「发给 AI」后，改动以 `draft-changelog`（SEARCH/REPLACE）随下一条消息发出；框选一段则发
   `draft-rewrite`，只带选中的文字和位置。
4. 助手按改动生成下一版，再次发布，面板当场刷新。

## 安装

前置条件：Node.js 20 或更高版本。依赖走 npmmirror（仓库里的 `.npmrc` 指向 `https://registry.npmmirror.com`）。

只有一种安装方式：从 GitHub 拉仓库，本地构建并注册连接器。

```bash
git clone https://github.com/chenzhao1221/draft-canvas-workbuddy
cd draft-canvas-workbuddy
npm install
npm run build
npm run package:wb
node dist/workbuddy/bin/draft-canvas-wb.mjs mcp-install
```

`mcp-install` 会把 `draft-canvas` 写进 `~/.workbuddy/mcp.json`（`node` + `dist/workbuddy/mcp/server.mjs`
的绝对路径），并把 `draft-fence`、`shot-list` 两个技能拷到 `~/.workbuddy/skills/`。它不依赖固定的安装目录，
但**移动过仓库目录后要重跑 `mcp-install`**。写完后**需要你重启 WorkBuddy，并在连接器设置里信任
`draft-canvas`**，这一步命令替不了。

### 技能

连接器包自带两个技能，安装时由 `mcp-install` 拷到 `~/.workbuddy/skills/`：

- `draft-fence`：草稿围栏、changelog、改写请求的格式。WorkBuddy 技能市场里也有一条同名技能。
- `shot-list`：口播分镜格式。**技能市场里不一定有 shot-list**，它以连接器包内的
  `skills/shot-list/SKILL.md` 为准，不要假设能从市场搜到。

技能只是让模型更自觉地使用格式；没有它面板仍可用，但模型可能不主动发 `draft` 围栏。

## 使用

1. 让助手写稿，或直接说「把这篇放进草稿面板」。
2. 面板出现在工具卡片里，可以全屏。改完点「发给 AI」。
3. 分镜稿会显示为镜头卡片：每个 `## S01 · 00:00-00:06` 一张卡，含口播、隐喻、画面字段；点字段加批注，
   点镜号批注整镜，切到「源码」可直接改 Markdown。
4. 面板右上角可切换主题和声音；偏好保存在本机。

## 限制与未验证

- 面板依赖客户端支持 MCP Apps。客户端版本过旧时可能只看到普通工具结果，不显示面板。
- 需要人工在客户端里重启并信任连接器；命令和脚本都不会替你点这一下。
- `shot-list` 不在技能市场，只能随连接器包分发。

## 开发

需要 Node.js 20+。依赖走 npmmirror（见 `.npmrc`）。

```bash
npm install
npm run build          # tsc -b，core/ui/workbuddy 的 dist
npm test               # 三个 workspace 的 vitest
npm run package:wb     # → dist/workbuddy/ 与 dist/connector/
```

测试全部无窗口（Node + jsdom），不会启动浏览器或桌面程序。

## 打连接器包与发布

```bash
npm run package:wb
cd dist/connector
npm pack               # → draft-canvas-workbuddy-0.1.20.tgz
cd ../..
node scripts/verify-connector.mjs
```

`dist/connector/` 就是发布用的目录（npm 包与 GitHub Release 的 zip 都由它生成）：

```
connector-meta.json      source=draft-canvas，中英名称/描述/示例，minWorkbuddyVersion 5.0.0
mcp.json                 stdio，npx -y draft-canvas-workbuddy，runtime.type=node，npmmirror
icon.svg                 64×64
skills/draft-fence/SKILL.md   MCP App 版技能，原样拷入
skills/shot-list/SKILL.md     分镜技能，原样拷入
mcp/server.mjs           MCP 服务器（无第三方运行时依赖）
panel/widget.html        内联面板（MCP App widget）
bin/draft-canvas.mjs     npx 实际执行的入口；带 `install` 参数时写 mcp.json 与技能
package.json             已去掉 private；包名 draft-canvas-workbuddy，bin 路径不带 ./ 前缀
README.md / LICENSE / NOTICE
```

`verify-connector.mjs` 不解包安装：它用 `tar` 把 tarball 解到临时目录，按 `mcp.json` 的配置从**别的 cwd**
启动 MCP，跑完 `initialize` / `tools/list` / `resources/read` / `draft_canvas_publish` 后按 PID 关掉进程。

### 包名与分发

- 分发方式：最新版本 **v0.1.20** 通过仓库源码与 [GitHub Releases](https://github.com/chenzhao1221/draft-canvas-workbuddy/releases/tag/v0.1.20) 分发，用户按上方「安装」一节即可完成配置。npm 包名预留为 `draft-canvas-workbuddy`，维护者可在 `dist/connector` 目录执行 `npm publish` 同步发布。
- 仓库：[github.com/chenzhao1221/draft-canvas-workbuddy](https://github.com/chenzhao1221/draft-canvas-workbuddy)，
  Release `v0.1.20` 附带打包产物 `draft-canvas-workbuddy-connector.zip`（仅作分发物说明，安装请按上面「安装」一节）。
- 改包名只需改 `scripts/package-workbuddy.mjs` 的 `PACKAGE_NAME` 一处（`package.json` 的 `name`/`bin` 与
  `mcp.json` 的 `args` 都由它派生），再重新打包。
- WorkBuddy 开放平台目前不允许个人开发者创建连接器，因此不提交市场；分发走 npm 与 GitHub Release。

## 本地网页版（保留）

```bash
node dist/workbuddy/bin/draft-canvas-wb.mjs install   # 写 hooks + 技能，先备份 settings.json
node dist/workbuddy/bin/draft-canvas-wb.mjs start     # 打印 127.0.0.1 面板地址
```

`install` 会改 `~/.workbuddy/settings.json` 和 `~/.workbuddy/skills/`，需要重启 WorkBuddy 或新开对话才生效。
不需要时用 `uninstall` 摘掉 hook。宿主细节见 [`docs/hosts/workbuddy.md`](docs/hosts/workbuddy.md)。

# Draft Canvas（WorkBuddy 版）

在 WorkBuddy / CodeBuddy Code 的对话里直接改 AI 写的稿子。**Draft Canvas** 把草稿放进可编辑的对话卡片（MCP App），你可以把修改发回给助手，并对照新旧版本，逐处审阅改动。

[安装连接器](#安装) · [下载 GitHub Release ZIP](https://github.com/chenzhao1221/draft-canvas-workbuddy/releases/tag/v0.1.20) · [查看 npm 包](https://www.npmjs.com/package/draft-canvas-workbuddy)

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

前置条件：Node.js 20 或更高版本。

### 方式一：一条命令（agent 可直接跑）

```bash
npx -y --registry=https://registry.npmmirror.com draft-canvas-workbuddy@0.1.20 install
```

这条命令会把 `draft-canvas` 写进 `~/.workbuddy/mcp.json`（`npx -y draft-canvas-workbuddy@0.1.20`，
npm 源为 npmmirror），并把包内的 `draft-fence`、`shot-list` 两个技能复制到 `~/.workbuddy/skills/`。
它不改任何本机绝对路径。**之后需要你重启 WorkBuddy，并在连接器设置里信任 `draft-canvas`**，这一步
命令替不了。

> 发布状态：这条命令要求 npm 上已有 0.1.20。本次发布 npm publish 因鉴权失败未完成（官方源最新仍是
> 0.1.1），在 publish 成功前请改用下面的 GitHub Release zip。

### 方式二：在客户端里添加连接器

1. 打开 WorkBuddy 的**设置 → 连接器**（有的版本叫「MCP 服务器」或「扩展」），点「添加自定义连接器」。
2. 传输方式选 `stdio`，名称填 `draft-canvas`。
3. 命令填 `npx`，参数填 `-y draft-canvas-workbuddy`。
4. 保存后重启 WorkBuddy，在连接器页里**信任** `draft-canvas`（自己添加的 MCP 服务器默认不受信）。
5. 在对话里说「打开草稿面板」，或让助手写完稿后调用 `draft_canvas_open`。

如果界面支持直接粘贴 JSON，等价配置是：

```json
{
  "mcpServers": {
    "draft-canvas": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "draft-canvas-workbuddy"],
      "runtime": { "type": "node", "version": ">=20.0.0" },
      "env": { "npm_config_registry": "https://registry.npmmirror.com" },
      "timeout": 30000
    }
  }
}
```

**国内网络**：默认源慢或不通时，给 npx 指定 npmmirror。二选一：

- 参数里带源：`npx --yes --registry=https://registry.npmmirror.com draft-canvas-workbuddy`（JSON 里写成
  `"args": ["--yes", "--registry=https://registry.npmmirror.com", "draft-canvas-workbuddy"]`）；
- 或用环境变量：设置 `npm_config_registry=https://registry.npmmirror.com` 后再启动 WorkBuddy/命令。

也可以全局安装后用命令直接启动：`npm i -g draft-canvas-workbuddy`，命令填 `draft-canvas-workbuddy`。

### 方式三：GitHub Release 的 zip（本地连接器）

1. 到 [Releases · v0.1.20](https://github.com/chenzhao1221/draft-canvas-workbuddy/releases/tag/v0.1.20)
   下载 `draft-canvas-workbuddy-connector.zip`。
2. 解压到一个固定目录。zip 的**根目录**就是 `connector-meta.json`、`mcp.json`、`bin/`、`mcp/`、`panel/`、
   `skills/`，没有再套一层目录。
3. 在 WorkBuddy 连接器页选择「添加本地连接器 / 从文件夹导入」，指向解压后的目录；如果没有这个入口，就按
   `mcp.json` 手动添加：传输 `stdio`，命令 `node`，参数填解压目录下的 `bin/draft-canvas.mjs` 的**绝对路径**。
4. 重启并信任 `draft-canvas`。

本地方式不经过 npm，移动过目录后要回来改一次绝对路径。

### 技能

连接器包自带两个技能，方式一和方式三都会随包安装/随目录生效：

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
- 本仓库的无窗口测试覆盖协议、打包、技能和面板 HTML；真实客户端里的信任流程与分镜卡片显示仍需人工确认。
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

- npm 包名：`draft-canvas-workbuddy`。仓库源码与 GitHub Release 已是 v0.1.20；**npm 官方源目前最新仍是
  0.1.1（11-28），0.1.20 的 publish 在本次发布中因 npm 鉴权失败未完成**。在有发布权限的环境里，于
  `dist/connector` 执行 `npm publish --registry=https://registry.npmjs.org` 后，上面的 npx 命令才会拉到
  0.1.20；在那之前请用 GitHub Release 的 zip。
- 仓库：[github.com/chenzhao1221/draft-canvas-workbuddy](https://github.com/chenzhao1221/draft-canvas-workbuddy)，
  Release `v0.1.20` 附 `draft-canvas-workbuddy-connector.zip`。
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

# DSH WSL 工作区

`@muou000/dsh-wsl` 让 Windows 上的 DeepSeek Harness（DSH）直接打开 WSL 发行版中的项目。在 **添加工作区** 中选好 Linux 目录后，从该工作区打开的用户终端会进入所选发行版和目录。[npm 包](https://www.npmjs.com/package/@muou000/dsh-wsl)

## 安装并打开第一个项目

1. 在**运行 DSH Host 的 Windows 机器**上打开 PowerShell，运行 `wsl.exe --list --verbose`，确认列表中有目标发行版，例如 `Ubuntu`。
2. 在 DSH **插件 → 添加插件** 中先安装并启用 `@muou000/dsh-workspace-chooser`，再安装并启用 `@muou000/dsh-wsl`。已经启用选择器时只需添加 WSL 插件。[选择器安装说明](https://github.com/muou000/dsh-workspace-chooser#readme)
3. 打开 **添加工作区 → WSL 文件夹**，选择发行版。在 Windows 桌面版中，系统文件夹对话框会从该发行版的根目录打开，只能提交该发行版中的目录。Web 版和旧版选择器使用应用内目录浏览器，例如浏览到 `/home/alex/project` 后，点击 Web 版的 **选择此文件夹** 或旧版弹窗的 **打开**。
4. 进入这个工作区的对话，在右侧栏选择 **新建终端**。运行 `pwd` 可以核对启动目录。需要让 Agent 在 Linux 中执行命令时，请明确要求它使用 `wsl.exe`。

## 两种目录如何映射

| 在 WSL 中选择 | 在 DSH 主机上如何访问 |
| --- | --- |
| 发行版内的目录，例如 `/home/alex/project` | 使用 `\\wsl.localhost\Ubuntu\home\alex\project` 这样的 UNC 路径访问 |
| Windows 盘符挂载目录，例如 `/mnt/c/work/site` | 默认映射回 `C:\work\site`。插件记住所选发行版，让该工作区的用户终端仍能在对应的 Linux 路径启动 |

插件遵循发行版的 `[automount] root` 和 `enabled` 设置。为兼容已有工作区，挂载盘的发行版映射保存在 `~/.dsh-ssh/wsl-folders.json`，可通过 `DSH_SSH_DATA_DIR` 指定绝对目录，不需要安装 SSH 插件。同一路径以最后一次 WSL 选择为准，子目录沿用最近一级的映射。

**看不到「WSL 文件夹」？** 检查两个插件的启用状态，并确认 DSH Host 运行在 Windows 上。默认仅允许本机访问 WSL 路由。如果入口可见但发行版列表为空，请用运行 DSH 的 Windows 账户再次执行 `wsl.exe --list --verbose`。

## Host 配置

| 配置项 | 默认值 | 作用 |
| --- | --- | --- |
| `terminal` | `true` | 让 WSL 工作区的用户终端进入对应发行版 |
| `write` | `true` | 适配 DSH 在 WSL 共享路径上的文件写入、编辑和移动 |
| `paths` | `true` | 修复当前 WSL 工作区内不完整的 UNC 路径写法 |
| `remote` | `false` | 设为 `true` 允许通过 DSH 所有者身份验证的远程连接浏览目录。Windows 系统对话框仍限本机桌面版使用 |

默认配置见 [插件配置](cordis.patch.yml)。本插件基于 LyuYuxin 的 `dsh-wsl-folder` 适配，保留上游 MIT 许可。[上游来源与改动](vendor/wsl/UPSTREAM.md) · [上游许可证](vendor/wsl/LICENSE)

## 开发与发布

兼容 DSH `>=0.2.2-rc.5 <0.3.0 || >=0.3.0-rc.1 <0.4.0 || >=0.4.0-rc.1 <0.5.0`，本次适配基于 DSH 0.4.1-alpha.1。开发使用 Node.js 22+。修改 `client/wsl.js` 后重新生成 `client.js`。`npm run check` 核对已生成的入口，运行回归测试并预览 npm 包内容。`npm test` 仅运行测试，不会启动 WSL。

```sh
npm install
npm run build:client
npm run check
```

维护者提交新版本和生成的 `client.js` 后，推送与包版本匹配的 `v<版本号>` 标签。GitHub Actions 通过 [npm Trusted Publishing（OIDC）](https://docs.npmjs.com/trusted-publishers) 发布公开包并生成来源证明，无需长期 npm 令牌。

在 npm 包设置中选择 GitHub Actions，指定所有者 `muou000`、仓库 `dsh-wsl`、工作流文件 `publish.yml`，环境留空，允许 `npm publish`。[发布工作流](https://github.com/muou000/dsh-wsl/blob/main/.github/workflows/publish.yml) · [MIT 许可证](LICENSE)

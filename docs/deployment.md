# v0.2 访问和存档迁移

## 选哪个入口

| 使用方式 | 构建命令 | 放在哪里 | 更换设备时 |
| --- | --- | --- | --- |
| 原有离线页 | `npm run build` | 双击 `dist/离线开包.html`，保留同级项目下的 `img` 目录 | 复制本地项目和存档备份 |
| 个人完整版 | `npm run build:personal` | 只将 `dist-personal` 提供给授权的个人设备 | 直接加载黑雷奔流，进度需恢复备份 |
| GitHub Pages 前端 | `npm run build:pages` | 只发布 `dist-pages` | 每个浏览器首次打开演示包，需导入本机资料和存档 |

使用 Node.js 22，在项目根目录执行命令。全新环境先运行 `npm ci`。构建本身不会联网发布。两个站点都用相对路径，可放在子目录中。普通 `dist` 含内置卡表，不能作为 Pages 的上传目录。

## 个人版

在有本地卡表与图片的电脑构建，生成目录内含 334 张卡图、封面、可用的自备卡背和精简卡表。只复制卡表中列出的数字图片与指定封面和卡背，不会递归复制嵌套 Git 仓库。

可用 [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) 向个人网络提供静态目录。电脑要开机并保持在线，手机也要接入相应网络。检查网络访问规则，确保只有预期的个人设备能访问这个服务。以下 PowerShell 示例使用空闲的 HTTPS 8443 端口。若该端口已有配置，保留原配置并换一个空闲端口。

```powershell
npm.cmd run build:personal
tailscale serve status
tailscale serve --bg --https=8443 (Resolve-Path -LiteralPath .\dist-personal).Path
```

根据 Tailscale 提示完成所需的 HTTPS 设置，打开其返回的地址。停止本端口的服务用 `tailscale serve --https=8443 off`。请勿把项目根目录或含卡图的版本发布到公开站点。

## GitHub Pages 前端

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) 可以托管静态站点。免费个人账号通常用公开仓库。即使代码仓库有访问限制，也要单独确认站点可见性。[私有站点发布](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site) 需要满足组织和套餐条件。

1. 先用 `npm run build:pages` 检查输出。公开版关闭本地卡表引入与卡图文件回退。构建检查输出类型、相对路径和本地卡表特征，站点文件仅包含 HTML、JS 和 CSS。
2. 如果只想发布构建产物，可把 `dist-pages` 里面的文件作为独立仓库发布分支的根目录，在 Settings → Pages 中选择该分支和根目录。不要上传个人版或原始项目目录。
3. 如果选择源码工作流，先检查 Git 待提交清单，排除本地数据、图片和个人备份。将源码和 `.github/workflows/pages.yml` 放入目标仓库，Settings → Pages → Source 选择 GitHub Actions。在 Actions 里手动运行 Publish frontend to GitHub Pages。该[工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)只上传 `dist-pages`，提交代码不会自动发布。
4. 个人设备访问时，选择「添加本机卡图」，选中本机 `dist-personal` 文件夹，或包含 `ptcg_chs_infos.json` 和 `img` 的数据集根目录。浏览器需要支持目录选择和 IndexedDB。页面在设备上读取并缓存卡表与卡图。公开版使用默认包装与卡背。清除网站数据后须重新导入。

## 迁移与恢复

在原浏览器和原网址进入「我的收藏 → 存档管理 → 导出备份」。在新网址先进入相同系列，在「存档管理」选择 JSON，核对系列、开包数量、收藏和心愿数，再点「确认覆盖并恢复」。取消时保留原进度。备份以系列为单位，包含持有量、卡包、概率阶梯、首获、最近结果、心愿与自定价格，图片单独管理。恢复会替换该系列存档，不合并两台设备的进度。各设备之间没有自动同步。浏览器按来源保存进度，使用同一域名的多个项目路径也可能共享存储。

## 验收

- `npm test` 使用本机卡表验证编号和版本、首获心愿、批量上限、估值、旧档、备份恢复及拒绝损坏的文件。另模拟公开版从个人目录读取全部版本和同系列存档。
- 本机 Vite 开发服务下打开 `/scripts/check-ui.html`，用独立的 13 包内存数据检查动画、跳过、重播和连续开启。该测试页不会写入用户存档，也不进入生产构建。
- 上线后另需在目标设备验证首次访问、图片加载、刷新恢复、访问权限和备份迁移。本地构建成功仅代表产物就绪。

# 格物志

五个展厅、二十条主题路线和五份长读。静态 HTML、CSS、JavaScript，GitHub Pages 从主分支根目录发布。

## 本地预览

直接打开 [首页](index.html)。也可在仓库根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，访问 http://127.0.0.1:8080/ 。无需构建。

## 内容和交互

- 首页、展厅、分支正文、搜索和导航由 `index.html`、`topics/`、`museum.js` 和 `museum.css` 维护。更新共享文件时，同步检查六个入口引用的版本参数。
- 专题长读在 `notes/`，共用 `assets/notes.css` 和 `assets/notes.js`。长卷入口是 `story.html`。
- 搜索快捷键为 Ctrl / ⌘ + K。每次打开默认查询本站索引。切换到综合或 GitHub 后，两个字符起会请求 GitHub 公共仓库搜索，结果在 sessionStorage 暂存十分钟。
- 导航使用 [Phosphor Icons Web 2.1.2](https://github.com/phosphor-icons/web) 的常规字重，保留 [MIT 许可](assets/phosphor/LICENSE)。本地样式仅引用 WOFF2。原有展厅和长读可能继续请求外部字体或渲染库。

## 修改后检查

运行 `node check-site.mjs`（Node 20.1 或更新版本），检查静态本地引用和图标名。再运行 `node --check museum.js`。静态检查不覆盖外部链接可用性或动态交互。

在浏览器里用 320、390、768 和桌面宽度检查以下交互。

1. 从首页和侧栏打开五个展厅，核对每个展厅的四个分支和专题长读。
2. 查询“节点与边”应能找到网络概念。确认本站搜索没有 GitHub API 请求。
3. 从导航中按快捷键打开搜索。Tab 和 Shift + Tab 保持在对话框内，Esc 关闭。中文输入法选词时，回车应先提交选词。
4. 使用减少动态效果、关闭存储和断网三种环境检查导航。

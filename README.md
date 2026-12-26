# 格物志

五个展厅、二十条主题路线和五份长读。静态 HTML、CSS、JavaScript，GitHub Pages 从主分支根目录发布。

## 本地预览

直接打开 [首页](index.html)。也可在仓库根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，访问 http://127.0.0.1:8080/ 。无需构建。

## 内容和交互

- 首页、展厅、分支正文、搜索和导航由 `index.html`、`topics/`、`museum.js` 和 `museum.css` 维护。更新共享文件时，同步检查六个入口引用的版本参数。
- 专题长读在 `notes/`，共用 `assets/notes.css` 和 `assets/notes.js`。长卷入口是 `story.html`。
- 搜索快捷键为 Ctrl / ⌘ + K。每次打开默认查询本站索引。切换到综合或 GitHub 后，两个字符起会请求 GitHub 公共仓库搜索，结果在 sessionStorage 暂存十分钟。
- 导航使用 [Phosphor Icons Web 2.1.2](https://github.com/phosphor-icons/web) 的常规字重，保留 [MIT 许可](assets/phosphor/LICENSE)。本地样式仅引用 WOFF2。原有展厅和长读可能继续请求外部字体或渲染库。

## 交互细节

首页的五扇门可以直接打开展厅。聚焦后按 ← 或 → 切换，↓ 进入当前分支，Esc 回到门上。在触屏上，可用下方的展厅选择框直接选分支。展厅支持 `#concepts`、`#experiments`、`#history`、`#resources` 深链接，也保留 `#chapters` 和 `#topic-switcher`。站内搜索支持空格分词，优先匹配入口名称，其次匹配标题和正文。

[材质图鉴](index.html#glass-atlas)的三个窗口共用同一张 [SVG 测试图](assets/refraction-target.svg)。可以拖动任一窗口、移动滑块或切换到原图。[折射模块](assets/prism.js)按组件的实际尺寸生成位移图。桌面 Chromium 使用背景滤镜。对只支持普通 SVG 滤镜的浏览器，图鉴可对同一张已知图的局部副本折射，其他控件保留磨砂。高对比、强制色或减少透明度设置下禁用折射。

[弹簧实验](index.html#motion-lab)从静止释放，采用 [二阶系统的解析解](assets/spring.js)。T 表示无阻尼固有周期。稳定用时指此后位移始终处在目标的 ±2% 内，最大过冲按目标行程归一化。开启减少动态效果后，曲线和读数照常计算，滑块直接到达目标。

## 修改后检查

在 Node 20.1 或更新版本中运行以下命令，无需安装依赖。静态检查覆盖 HTML 和 CSS 的本地文件引用、图标名及共享资源版本。弹簧测试使用独立的四阶 Runge–Kutta 积分核对全部 300 组参数。

```sh
node check-site.mjs
node test-spring.cjs
node --check museum.js
node --check assets/prism.js
node --check assets/notes.js
```

在浏览器里用 320、390、768 和桌面宽度检查以下交互。

1. 从首页打开五个展厅，核对每个展厅的四个分支和专题长读。从侧栏分别打开目录、图鉴、弹簧实验和文章。
2. 查询“节点与边”应能找到网络概念。确认本站搜索没有 GitHub API 请求。
3. 从导航中按快捷键打开搜索。Tab 和 Shift + Tab 保持在对话框内，Esc 关闭。中文输入法选词时，回车应先提交选词。
4. 使用减少动态效果、关闭存储和断网三种环境检查导航。
5. 在图鉴中把滑块拉到两端并归中，开关原图，观察色环边缘。弹簧实验在阻尼比 0.25 和周期 0.90 秒时应显示 44.43% 和 2.022 秒。
6. 用键盘聚焦窄屏长公式，左右键应滚动公式，离开后再切换文章。

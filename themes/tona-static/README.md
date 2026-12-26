# Tona Static

一个为 Hugo 重写的静态博客主题，视觉语言来自 [guangzan/tona](https://github.com/guangzan/tona) 的 Tona shadcn 主题。原项目是为博客园定制的 Preact 客户端皮肤，本项目不是它的上游代码；它保留了 Tona 值得借鉴的排版语言（点阵封面、斜纹分隔、边框网格、行内目录、外观切换），把数据和交互改为 Hugo 静态输出 + 原生 JavaScript，因此可直接部署在 GitHub Pages 等任意静态托管上。

> 本目录位于 `themes/tona-static/`，站点已经启用。这个 README 说明它如何工作、如何改。

## 使用

站点根目录的配置：

```toml
theme = 'tona-static'
locale = 'zh-CN'

[markup.tableOfContents]
  startLevel = 1   # 本博客的 Markdown 常用 H1 作为大章节
  endLevel = 6
```

将本目录放到 `themes/tona-static/`，Hugo Extended 0.146+ 即可构建（线上固定使用 0.161.0）。不需要 Node、PostCSS 或远程依赖；CSS 与 JS 在构建时由 Hugo 压缩并加指纹。

## 页面和数据

| 路由 | 模板 | 说明 |
| --- | --- | --- |
| `/posts/` | `layouts/posts/list.html` | 封面、个人卡片、关于我、链接分组、最新博文、分页 |
| `/posts/<slug>/` | `layouts/posts/single.html` | 渐变文章卡片、正文、标签/分类、相邻文章、行内目录 |
| `/nav/` | `layouts/nav/single.html`（站点根目录） | 链接分组目录页，复用主题样式 |
| `/categories/...`、`/tags/...` | `_default/terms.html`、`_default/taxonomy.html` | 分类/标签索引与列表 |
| `404` | `404.html` | 主题化 404 |

站点根目录的 `layouts/nav/single.html` 优先于主题，它和主题的 `/nav/` 样式配合；本站还有完全独立的指示牌首页和在线简历，分别由根目录的 `home.html`、`resume/single.html` 渲染。

### 首页的取值规则

- 大封面文字：`site.GetPage "/"` 的 `.Title`（`content/_index.md` 的 `title`），为空时用 `params.tona.brand`。
- 头像：`params.home.profile.avatarURL`；没有时用 `params.app.svgFavicon` 或主题默认图。
- 名字：`params.home.profile.title`，回退到 `params.app.title`。
- 轮播句：`params.tona.taglines`（字符串数组），`params.tona.taglineInterval` 为毫秒；默认取 `home.profile.subtitle`。
- 「关于我」：`content/resume.md` 的 `bio`，按 `。` 拆成列表。
- 链接分组：`content/nav.md` 的 `groups`（`name` + `links[]`，每项 `name/url`）。
- 最新博文：`content/posts/` 常规页按日期倒序；`params.home.posts.paginate` 控制每页数量（默认 10）。
- 页脚版权起始年：`params.footer.since`；品牌：`params.tona.brand`；描述：`params.tona.description`。

### 链接图标

主题自带六个本地品牌图标（`static/icons/brand/`）：GitHub、Google、博客园、语雀、立创商城、嘉立创。`layouts/partials/link-group.html` 根据链接域名自动匹配，全部找不到时用首字圆形徽标兜底；不会因为一个未知链接而破坏排版。想加图标可在 `content/nav.md` 对应链接添加 `icon: /icons/brand/xxx.svg`，同时把文件放进主题或站点的 `static/icons/brand/`。顶部主导航来自 Hugo 的 `menu.main`。

## 结构

```text
themes/tona-static/
├─ theme.toml
├─ LICENSE
├─ assets/css/tona.css          设计令牌、布局、组件、Markdown 排版、响应式
├─ assets/js/tona.js            主题切换、粘性头部、目录高亮、点阵、复制代码
├─ layouts/
│  ├─ baseof.html               head、主题防闪烁脚本、导航/页脚
│  ├─ posts/list.html           博客首页
│  ├─ posts/single.html         文章页
│  ├─ _default/                 通用单页、列表、分类、标签
│  ├─ partials/                 top-nav、footer、post-toc、post-items、link-group 等
│  └─ 404.html
└─ static/icons/brand/          本地品牌图标
```

## 定制

- **配色**：`assets/css/tona.css` 顶部的 `:root` 与 `.dark` CSS 变量；`--edge`/`--stripe` 控制细线和斜纹。优先改令牌，不必改组件。
- **头部和介绍**：修改站点 `hugo.toml` 的 `[params.tona]`、`[params.home.profile]`；关于我来自简历 bio，工具来自导航分组。
- **首页**：主题 `layouts/posts/list.html` 明确列出各区块，可以按需删减。文章分页会自动出现分页器。
- **文章**：`layouts/posts/single.html` + `.custom-markdown` 的排版规则。Hugo 默认的 Chroma 代码高亮会给出深色代码块，复制按钮在 `assets/js/tona.js` 的 `initCodeCopy()` 里。
- **目录**：`partials/post-toc.html` 在服务端递归输出标题，`tona.js` 的 `updateToc()` 计算进度与当前小节；宽度 `< 1150px` 时不显示行内目录，正文仍然完整可读。

## 无障碍与降级

- 导航、分页、标签等全部是普通链接，禁用 JavaScript 仍可阅读文章、切换页面。
- 主题选择、点阵动画、目录高亮、代码复制是渐进增强；`prefers-reduced-motion` 下停止主要动效。
- 色彩对比在浅色与深色模式都经过检查；语义化标题层级、跳转链接、`aria-label`/`aria-current` 已补齐。
- 不包含原版 Tona 的博客园关注/推荐/评论/收藏逻辑，这些依赖博客园接口，不适合纯静态托管；本主题也没有加载评论、统计或广告脚本。

## 许可与致谢

主题代码与实现：FXTWink，MIT。视觉设计灵感与部分设计令牌源自 [Tona](https://github.com/guangzan/tona)，Copyright (c) 2021 guangzan，MIT。完整许可见 `LICENSE`。品牌图标仅用于链接到对应服务，相关商标归其所有者。

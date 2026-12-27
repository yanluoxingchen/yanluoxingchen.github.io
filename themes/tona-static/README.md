# Tona Static

一个为 Hugo 重写的静态博客主题。视觉、组件结构和交互细节以 [guangzan/tona](https://github.com/guangzan/tona) 的 **Tona shadcn**（基于上游 v1.0.27 的 `tona-geek/shadcn` 方案）为参考，用 Hugo 模板和原生 JavaScript 实现，不依赖客户端 React 运行时，也不依赖博客园接口。可直接部署到 GitHub Pages 等静态托管。

> 本目录位于 `themes/tona-static/`，站点已经启用。本站的首页 `layouts/home.html`（星空开场）和简历页 `layouts/resume/single.html` 是站点自己的独立模板，不使用本主题。

## 使用

站点根目录的配置：

```toml
theme = 'tona-static'
locale = 'zh-CN'

[markup.tableOfContents]
  startLevel = 1   # 本博客的 Markdown 常用 H1 作为大章节
  endLevel = 6
```

把本目录放到 `themes/tona-static/`，Hugo Extended 0.146+ 即可构建（线上使用 0.161.0）。CSS、JS 在构建时由 Hugo 处理，运行时资源全部在站内（工具图标、APlayer、歌曲和封面均为本地文件），不加载远程字体或 CDN。

## 页面

| 路由 | 模板 | 说明 |
| --- | --- | --- |
| `/posts/` | `layouts/posts/list.html` | 点阵封面、个人资料、关于我、常用工具、最新博文、分页 |
| `/posts/<slug>/` | `layouts/posts/single.html` | 渐变文章头图、正文、分类/标签、相邻文章、右侧行内目录 |
| `/nav/` | 站点根目录 `layouts/nav/single.html` | 链接分组目录页，复用主题样式 |
| `/categories/...`、`/tags/...` | `_default/terms.html`、`_default/taxonomy.html` | 分类/标签索引与列表 |
| `404` | `404.html` | 主题化 404 |

站点根目录的 `layouts/nav/single.html` 优先于主题，它和主题的样式配合。本站还有完全独立的指示牌首页和在线简历，分别由根目录的 `home.html`、`resume/single.html` 渲染。

## 配置与数据

### 博客首页

在 `hugo.toml` 的 `[params.tona]` 中配置（当前值按 `tona-geek/shadcn` 的 `window.opts` 移植）：

- **封面文字**：优先 `params.tona.cover_title`（当前为 `FXTWink`）；未设置时回退到 `site.GetPage "/"` 的 `.Title`（`content/_index.md` 的 `title`），再为空时用 `params.tona.brand`。`tona.js` 的 `initHyperText()` 负责逐字点阵悬停动画。
- **头像**：`params.tona.avatar`，回退到 `params.home.profile.avatarURL`、`params.app.svgFavicon`。当前为 FXTWink 的 `/images/FXTwink-LOGO.svg`。
- **名字**：`params.home.profile.title`，回退到 `params.app.title`。
- **短句**：`params.tona.taglines`（字符串数组），`params.tona.taglineInterval` 为毫秒；只有一条时静态显示。只有轮播句需要运行时切换，其余内容都是服务端输出。
- **关于我**：`params.tona.bio`（字符串数组，每项一条；当前是纯文本列表）。不再读取简历页的 bio。
- **常用工具**：`params.tona.item_groups`，每组有 `name`；`items[]` 含 `title`、`href`、`light_icon`，需要深色版时再给 `dark_icon`。主题只渲染图标（`aria-label`/`title` 为名称），不会自动加文字标签。
- **最新博文**：`content/posts/` 常规页按日期倒序；`params.home.posts.paginate` 控制每页数量（默认 10）。
- **页脚**：起始年 `params.footer.since`，品牌 `params.tona.brand`，描述 `params.tona.description`。

顶部主导航来自 Hugo 的 `menu.main`。窄屏（<768px）显示图标、隐藏文字；图标按菜单名称匹配（指示牌、博客、简历、导航、后台），未知名称回退到齿轮图标。新增其它菜单项时可在 `layouts/partials/top-nav.html` 中补充对应 SVG。

### 音乐播放器

音乐配置位于 `[params.tona.music]`：

```toml
[params.tona.music]
  volume = 0.4
  autoplay = true   # 只是尝试自动播放；浏览器会拦截有声自动播放
  order = 'random'  # 'list' 或 'random'
  loop = 'all'      # 'all'、'one' 或 'none'

  [[params.tona.music.audio]]
    name = '一生何求'
    artist = '阿梨粤'
    url = '/audio/yishengheqiu-96k.mp3'
    cover = '/images/music/cover-yishengheqiu.jpg'
```

- 只有 `audio` 非空时才加载本地的 APlayer CSS/JS 并创建左下角播放器。资源在 `static/vendor/aplayer/`，许可见同目录 `LICENSE`。
- `assets/js/tona-music.js` 从 `#tona-music-config` 的 JSON 读取配置。`order`/`loop`/`volume` 会传给 APlayer；播放地址允许站内 `/audio/...` 或 `https://...`。
- `preload: 'none'`，不点播放不下载音频。播放按钮、切歌、列表和音量都交给 APlayer；手机端自动进入窄版。
- 有声自动播放会被浏览器拦截，用户第一次点击/触摸/按键后会再尝试一次。音乐跨整页跳转不会连续播放，这是纯静态多页站的正常行为。
- 当前两首歌是 `tona-geek/shadcn` 中已有的 96 kbps 本地副本；原创作者与权利归原权利人，仅供该个人站点使用。

## 结构

```text
themes/tona-static/
├─ theme.toml
├─ LICENSE
├─ README.md
├─ assets/css/tona.css          设计令牌、布局、组件、Markdown 排版、响应式
├─ assets/js/tona.js            交互（主题、目录、点阵/封面动画、复制代码等）
├─ assets/js/tona-music.js      APlayer 初始化与自动播放降级
├─ layouts/
│  ├─ baseof.html               head、主题防闪烁、导航/页脚、播放器资源
│  ├─ posts/list.html           博客首页
│  ├─ posts/single.html         文章页
│  ├─ _default/                 通用单页、列表、分类、标签
│  ├─ partials/                 top-nav、tona-tools、footer、post-toc 等
│  ├─ shortcodes/               内容短代码
│  └─ 404.html
└─ static/
   ├─ icons/tools/              常用工具图标（浅/深色）
   ├─ icons/brand/              /nav/ 等页面的品牌图标
   └─ vendor/aplayer/           APlayer 1.10.1 与 MIT LICENSE
```

站点根目录还保存：`static/images/music/`（封面）、`static/audio/`（两首 96 kbps 音频，`.mp3` 后缀由 GitHub Pages 正确识别 MIME，因此不需要博客园时期改 `.js` 后缀和 blob 兜底）。

## 定制

- **配色**：`assets/css/tona.css` 顶部的 `:root` 与 `.dark` 变量；`--edge`/`--stripe` 控制细线和斜纹。优先改令牌。
- **首页**：`layouts/posts/list.html` 和各 partial 明确分区；布局、字号和间距按 Tona shadcn 原版细节对齐。`tona-tools.html` 只渲染工具链接与图标。
- **文章**：`layouts/posts/single.html` + `.custom-markdown`。文章头图是横向直角紫蓝渐变，标题/时间/作者居中；正文行高、标题字号、段距、行内目录、代码复制均已调整为接近 Tona shadcn 的阅读节奏。更宽屏（≥1150px）显示右侧目录。
- **主题切换**：浅色 / 深色 / 跟随系统三态，保存到 `localStorage`；不依赖博客园 DOM。
- **动画**：封面点阵用 canvas；标题逐字乱码动画由 `tona.js` 的 `initHyperText()` 实现，`prefers-reduced-motion` 下会跳过。

## 无障碍与降级

- 导航、分页、标签等全部是普通链接，禁用 JavaScript 仍可阅读文章、切换页面。
- 主题选择、封面点阵、目录高亮、代码复制、播放器是渐进增强；`prefers-reduced-motion` 下停止主要动效。
- 导航在当前区域有 `is-active`/`aria-current="page"`，移动端仅图标的导航项有 `aria-label` 和屏幕阅读器文字。
- 不包含原版 Tona 的博客园关注/推荐/评论/收藏、访问计数等依赖博客园接口的功能；本主题也没有加载统计或广告脚本。

## 许可与致谢

主题的静态实现：FXTWink，MIT。视觉设计、组件逻辑与部分设计令牌源自 [Tona](https://github.com/guangzan/tona)，Copyright (c) 2021 guangzan，MIT；本站部署配置参考了 `tona-geek/shadcn`（Tona shadcn v1.0.0，基于 tona v1.0.27）。APlayer Copyright (c) DIYgod，MIT（见 `static/vendor/aplayer/LICENSE`）。工具图标来自 Simple Icons / Iconify，相关商标归其所有者；头像与音乐文件由用户提供，权利归原权利人。完整主题许可见 `LICENSE`。

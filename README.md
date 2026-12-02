# Likr715.github.io

黎同学的个人主页。

使用 GitHub Pages 托管，访问地址：**<https://likr715.github.io>**

站点用 **Astro + React 岛 + TypeScript** 构建：页面在构建期输出静态 HTML，只有需要交互的部件（主题/语言切换、图片灯箱）才挂 React 岛。

## 目录

- `src/pages/` — 路由。`index.astro`（主站）、`portfolio/`（作品集三页）、`404.astro`、`coming-soon.astro`
- `src/layouts/` — `SiteLayout`（主站 head 与全局脚本）、`PortfolioLayout`（作品集共享样式与脚本）
- `src/components/` — React 岛：`ThemeToggle`、`LangToggle`、`PhotoLightbox`、`PhotoDialog`
- `src/scripts/` — 非 React 的部分：语言渲染、滚动渐入、导航、爱心、打字机
- `src/data/i18n.ts` — 中英文案字典（75 条）
- `src/styles/` — `site.css`（主站三主题）、`portfolio.css`
- `public/` — 原样发布的静态资源：`photos/`（原图 + 480/960 WebP）、`portfolio/assets/`（图片与 Hero 视频）、`.nojekyll`
- `tools/hero-bg/` — 作品集首屏动画的生成脚本（需要 ffmpeg）

## 命令

```bash
npm install
npm run dev      # 本地开发
npm run build    # 输出到 dist/
npm run preview  # 预览构建产物
npm run check    # 类型与模板检查
```

## 说明

- 主站有三套主题（简白 / 暖纸 / 暗色）与中英切换，选择存在 localStorage；首屏由 head 里的内联脚本恢复，避免闪烁
- 没有 JS 时页面依然可读：`.reveal` 的初始隐藏挂在 `html.js` 上，照片链接直接指向原图
- 作品集入口目前指向 `coming-soon` 占位页；上线时把 `src/pages/index.astro` 里两处 `href="/coming-soon/"` 改成 `/portfolio/`，再删掉 `coming-soon.astro`

## 部署

`.github/workflows/deploy.yml` 会在推送到 `main` 时自动执行 `npm ci` → `npm run check` → `npm run build`，把 `dist/` 作为 Pages 制品发布。`dist/` 不提交进仓库。

**首次启用需要手动改一次仓库设置**：Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。

注意：本站是"用户站点"（仓库名 `Likr715.github.io`），站点位于域名根目录，所以不需要配 `base`；换成项目子路径才需要。

改动只在 `astro-migration` 分支上时不会触发部署，`main` 仍发布旧版静态站。

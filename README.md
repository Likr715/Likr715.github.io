# Likr715.github.io

黎同学的个人主页。

使用 GitHub Pages 托管，访问地址：**<https://likr715.github.io>**

## 说明

- `index.html` — 主页源文件（单文件，无外部依赖）
- `portfolio/` — 独立作品集子站，尚未完工；主页的「作品集」「看看作品」两个入口暂时指向 `coming-soon.html`。上线时把 `index.html` 里这两处 `href` 改回 `portfolio/index.html`，再删掉占位页
- `coming-soon.html` — 作品集的临时占位页（继承主站主题与语言，`noindex`）
- `photos/` — 摄影原图与主站用的 480/960 派生 WebP（`-480.webp` / `-960.webp`），原图始终保留；作品集的展示图另存于 `portfolio/assets/images/`
- `.nojekyll` — 关闭 Jekyll 处理，确保静态文件原样发布

## 更新方式

修改本地文件后提交并推送到 `main` 分支，Pages 会自动重新构建。主页与作品集均在推送后同时发布。

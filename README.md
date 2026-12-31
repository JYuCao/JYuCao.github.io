# JYCao.github.io

曹家宇的个人主页与技术博客，使用 Astro 构建并部署到 GitHub Pages。

## 本地开发

```bash
npm install
npm run dev
```

## 检查与构建

```bash
npm run build
```

构建产物位于 `dist/`。推送到 `master` 后，GitHub Actions 会自动构建并发布网站。

## 修改内容

- 主页内容和个人资料：`src/content/pages/home.md`
- 博客文章：`src/content/blog/`
- 笔记：`src/content/notes/`，按专题建立子目录
- 新增普通页面：在 `src/content/pages/` 添加 Markdown 文件；文件名会成为页面地址
- 在普通页面 frontmatter 中设置 `navigation` 后，该页面会自动出现在顶部导航
- 站点名称和固定导航：`src/config/site.ts`

内容文件只负责文字和元数据，页面结构由 `src/components/ContentPage.astro` 统一渲染，视觉样式集中在 `src/styles/global.css`。

新增页面示例：

```md
---
title: 项目
description: 我的项目记录。
eyebrow: PROJECTS
navigation:
  label: 项目
  order: 15
---

## 第一个项目

这里直接编写 Markdown 内容。
```

将它保存为 `src/content/pages/projects.md` 后，会自动生成 `/projects/` 页面并加入导航。省略 `navigation` 即可生成不显示在顶部导航中的独立页面。

## 新增笔记

专题在 `src/lib/notes.ts` 的 `NOTE_SUBJECTS` 中登记，目录名对应专题键。笔记放在 `src/content/notes/<专题>/<文件名>.md`，站内链接使用生成后的路径，例如 `/notes/generative/ddpm/`。

### 长文笔记

`generative`、`rl`、`tta` 的 `format` 为 `article`。标题取自 frontmatter，二、三级标题自动生成目录。`description` 用于专题列表和页面摘要，`order` 决定同专题内的阅读顺序。行内公式使用 `$...$`，独立公式用单独成行的 `$$` 包围，由 KaTeX 在构建时渲染。

```md
---
title: 从 DDPM 理解扩散模型
description: 推导噪声预测目标与反向采样。
label: 第 1 篇
order: 1
---

## 前向扩散

设单步噪声方差为 $\beta_t$。
```

### 思维导图

`math`、`cn`、`os` 的 `format` 为 `map`。每篇笔记需要在 frontmatter 中填写 `title`，可通过 `markmap` 调整导图选项。

```md
---
title: 新章节
markmap:
  colorFreezeLevel: 3
---

## 第一节

### 知识点
```

分类名称和介绍集中在 `src/lib/notes.ts`。在已有分类目录中新增 Markdown 后，会自动出现在对应的二级页面；新增笔记分类时，再在该配置文件中登记分类即可。

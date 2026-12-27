# 摩西游记

[阅读博客](https://mercyou.github.io/) · [文章目录](https://mercyou.github.io/archives/) · [RSS](https://mercyou.github.io/atom.xml)

## 写一篇新文章

在 [source/_posts](source/_posts) 新建一份 Markdown 文件，如 winter-walk.md。文件名也是文章永久链接的一部分，建议使用小写英文和短横线。

```markdown
---
title: 冬天散步
date: 2026-12-28 10:00:00
categories: 足迹
tags: [散步, 冬天]
---
放在首页的开头。

<!-- more -->

从这里开始写正文。
```

日期采用北京时间。只提交准备公开的内容。图片放在 source/images，文章中用 ![图片说明](/images/example.jpg) 引用。提交到 main 后 GitHub Actions 会构建并发布，分类、标签、归档和搜索自动更新。项目入口在 source/projects/index.md。

## 本地预览

使用 Node.js 22 或 24。在此目录运行 npm ci 和 npm start，访问 http://localhost:4000/ 。npm run build 生成 public 目录。样式在 source/paper.css。

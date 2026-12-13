# Velai Desktop Pro 官方原生插件仓库 (`velai-desktop-plugins`)

[English](./README.md) | [简体中文](./README.zh-CN.md)

[![Plugin CI Check](https://github.com/supervelai/velai-desktop-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/supervelai/velai-desktop-plugins/actions/workflows/ci.yml)

**Velai Desktop Pro** 官方开源插件商店仓库，收录 **4 款高实用度精选原生插件**（`manifest_version: 2` / `host_api: 2`）及极简官方模板。

所有预构建的 `.velai-plugin` 产物均在构建阶段经过**轻量级编译压缩与混淆**（无需服务端鉴权、可任意分享给他人直接安装），支持在 **Velai Desktop Pro 插件商店一键安装**，也支持直接从 [GitHub Releases](https://github.com/supervelai/velai-desktop-plugins/releases) 下载导入或自行编译二开。

---

## 精选官方插件清单（4 款）

| # | 插件 ID | 名称 | 核心特性 | 作用域 & 展示面 | 预构建包 |
|---|---|---|---|---|---|
| 1 | `personal-goal-calendar` | **个人目标规划与日历提醒助手** | OKR/里程碑拆解、交互式月/周日历、每日打卡复盘；免费用户本地完整可用，Pro 用户可联动小澜助手与飞书/钉钉/QQ 晨报推送 | `account` · `workspace/chat/assistant` | `dist/personal-goal-calendar.velai-plugin` |
| 2 | `novel-studio-pro` | **小说完全编写系统** | 多平台搜书参考书架、本地 TXT/MD 导入、护眼沉浸看书与 AI 拆书卡、左右分屏参考写作台、工作区 Markdown CAS 同步及 AI 审校流水线 | `project` · `workspace/chat` | `dist/novel-studio-pro.velai-plugin` |
| 3 | `short-drama-studio` | **短剧开发与视频工作台联动系统** | 多平台短剧参考库、工作区视频应用内原生播放（`host.media.open`）与秒级拉片、一键新增与组合提示词工坊、60-90秒卡点剧本台及一键导出交接视频工作台 | `project` · `workspace/chat` | `dist/short-drama-studio.velai-plugin` |
| 4 | `usage-analytics-hub` | **个人会话与用量统计大屏** | 直连宿主真实 Token 用量遥测（5m/1h/今日/7天/30天）、会话与项目元数据、月度预算告警与复盘笔记 | `account` · `workspace/chat/assistant` | `dist/usage-analytics-hub.velai-plugin` |

---

## 安装与分享

### 方式一：在 Velai Desktop Pro 插件商店一键安装
打开 **Velai Desktop Pro → 插件 → 插件商店**（默认官方仓库 `supervelai/velai-desktop-plugins`），直接点击 **「一键安装」**。

### 方式二：直接下载或分享 `.velai-plugin` 安装包
从本仓库 [`dist/`](./dist) 或 [GitHub Releases](https://github.com/supervelai/velai-desktop-plugins/releases) 下载任意 `.velai-plugin` 文件，可直接分享给任何人，对方在 **插件管理 → 导入本地插件** 中拖入即可安装启用。

---

## 本地编译与校验（Node.js >= 20，零外部依赖）

```bash
# 打包并执行轻量编译混淆，生成 dist/*.velai-plugin 与 catalog.json
npm run build

# 对混淆后的真实归档产物执行 V2 契约校验与 QuickJS 串行沙箱测试
npm run verify

# CI 同款一键全检
npm run check
```

配套模板与文档：
- [`templates/basic`](./templates/basic) / [`templates/ai-review`](./templates/ai-review)：极简官方插件开发模板
- [`docs/quickstart.md`](./docs/quickstart.md)：5 分钟开发与打包导入指南

## 许可协议

MIT License

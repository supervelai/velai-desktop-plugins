# Velai Desktop Pro Official Plugins (`velai-desktop-plugins`)

[English](./README.md) | [简体中文](./README.zh-CN.md)

[![Plugin CI Check](https://github.com/supervelai/velai-desktop-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/supervelai/velai-desktop-plugins/actions/workflows/ci.yml)

Official open-source plugin catalog and curated native plugins (`manifest_version: 2` / `host_api: 2`) for **Velai Desktop Pro**.

All pre-built `.velai-plugin` packages are compiled and lightly obfuscated at build time (zero server dependency, 100% shareable and locally installable by anyone), and can be installed with one click directly from the **Velai Desktop Pro Plugin Store** or downloaded from [GitHub Releases](https://github.com/supervelai/velai-desktop-plugins/releases).

---

## Official Curated Plugins (4)

| # | `plugin_id` | Name | Highlights | Scope & Surfaces | Package |
|---|---|---|---|---|---|
| 1 | `personal-goal-calendar` | **Personal Goal & Calendar Assistant** (`个人目标规划与日历提醒助手`) | OKR goal breakdown, interactive calendar, recurring reminders & habit check-ins; works locally for Free users and integrates with Velai Pro Assistant & IM channels | `account` · `workspace/chat/assistant` | `dist/personal-goal-calendar.velai-plugin` |
| 2 | `novel-studio-pro` | **Novel Studio Pro** (`小说完全编写系统`) | Multi-platform novel discovery & reference bookshelf, local TXT/MD import, immersive reader & AI breakdown cards, split-screen reference writing, workspace Markdown CAS export & AI review pipeline | `project` · `workspace/chat` | `dist/novel-studio-pro.velai-plugin` |
| 3 | `short-drama-studio` | **Short Drama Studio** (`短剧开发与视频工作台联动系统`) | Multi-platform short drama reference library, built-in native video playback (`host.media.open`) & beat breakdown, one-click Prompt Workshop, 60–90s vertical script editor & one-click handoff to Velai Pro Video Workbench | `project` · `workspace/chat` | `dist/short-drama-studio.velai-plugin` |
| 4 | `usage-analytics-hub` | **Usage Analytics Hub** (`个人会话与用量统计大屏`) | Real host token usage telemetry (`5m/1h/today/7d/30d`), session & project metadata, monthly budget alerts, and personal review notes | `account` · `workspace/chat/assistant` | `dist/usage-analytics-hub.velai-plugin` |

---

## Install & Share

### Option 1: One-Click Install in Velai Desktop Pro Store
Open **Velai Desktop Pro → Plugins → Plugin Store** (default repository: `supervelai/velai-desktop-plugins`), browse the catalog, and click **Install**.

### Option 2: Download & Share `.velai-plugin` Directly
Download any `.velai-plugin` file from [`dist/`](./dist) or [GitHub Releases](https://github.com/supervelai/velai-desktop-plugins/releases) and share it with anyone. Recipients can import it directly via **Plugins → Import Local Plugin** without needing any account-specific server license.

---

## Build & Verify Locally (Node.js >= 20, Zero npm Dependencies)

```bash
# Build & lightly obfuscate all plugins into dist/*.velai-plugin + catalog.json
npm run build

# Verify V2 contract, QuickJS syntax, and run sandbox tests against the obfuscated packages
npm run verify

# Full CI check
npm run check
```

Also included:
- [`templates/basic`](./templates/basic) & [`templates/ai-review`](./templates/ai-review): minimal starter templates
- [`docs/quickstart.md`](./docs/quickstart.md): quickstart guide for customizing and building your own `.velai-plugin`

## License

MIT

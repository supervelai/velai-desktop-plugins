# 10 分钟开发与编译你的第一个 Velai V2 插件

本仓库为 **Velai Desktop Pro（所有免费与付费用户）** 提供开箱即用的精品开源插件、极简开发模板与零依赖本地打包校验工具链。

## 1. 环境要求

- Node.js >= 20（零外部 npm 依赖，直接运行即可）

## 2. 目录结构

- `plugins/`：4 个官方精选开源插件
- `templates/`：2 个极简官方开发模板（`basic`、`ai-review`，对齐 Velai Pro 官方 `plugin-dev.mjs`）
- `shared/`：共享主题同步模板（`v2-host-kit.mjs`）与前台 AI 工作流防重发助手（`velai-workflow.js`）
- `dist/`：打包生成的 `.velai-plugin` 归档包（可直接导入 Velai Desktop → 插件管理）

## 3. 从模板新建与编译插件

```bash
# 1. 复制模板到 plugins/ 目录
cp -R templates/ai-review plugins/06-my-plugin

# 2. 修改 plugins/06-my-plugin/manifest.json（确保 plugin_id 唯一）
#    编写 backend/index.js 与单文件 ui/index.html（可在脚本前写 <!-- velai:workflow --> 自动内联工作流助手）
#    补充 verify.mjs 沙箱自测

# 3. 打包全部插件并生成 catalog.json
npm run build

# 4. 运行全量契约校验与沙箱测试
npm run check
```

## 4. 在 Velai Desktop Pro 中安装

1. 打开 **Velai Desktop Pro → 插件管理 → 安装插件**，选择 `dist/<plugin_id>.velai-plugin`；
2. 核对权限声明并确认启用；
3. 也可为已安装插件配置 GitHub 更新源 `supervelai/velai-desktop-plugins`，自动追踪新版本 Release。

## 5. 新版 V2 核心能力速查

- **多页签与开场建议**：在 `manifest.workbench` 中声明 `tabs`（最多 8 个）和 `starters`（最多 6 个）；
- **多 AI 角色路由**：在 `manifest.ai.roles` 中声明最多 4 个角色（如 `analyst` / `draft` / `critic`），由用户在工作台顶栏自由映射模型；
- **前台 AI 防重发**：在 `ui/index.html` 中写一次 `<!-- velai:workflow -->`，使用 `velaiWorkflow.run(action, input)` 自动生成 UUID v4 并在 `outcome_unknown` 时锁页对账；
- **多阶段持久作业（支持 AI 阶段与阶段接力）**：在 `manifest.workbench.jobs` 中组合本地阶段与 `ai: true, gate: true` 阶段，第 2 阶段起可用 `input: "previous"` 接收上一步的完整 JSON 输出。

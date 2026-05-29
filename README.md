# Claude Code Skills

## 目录

| 技能 | 功能 |
|------|------|
| [md-to-pdf](./md-to-pdf) | Markdown 转 PDF |
| [notifier](./notifier) | 语音 + 系统通知 |

---

## md-to-pdf

**功能**：将 Markdown 文件转换为 PDF 文件

**使用方法**：
```bash
node ~/.claude/skills/md-to-pdf/scripts/index.js --input file.md --output file.pdf
```

**参数**：
- `--input` / `-i`：输入的 Markdown 文件（必需）
- `--output` / `-o`：输出的 PDF 文件（可选，默认与源文件同目录）

**示例**：
```bash
# 输出到指定位置
node ~/.claude/skills/md-to-pdf/scripts/index.js -i readme.md -o readme.pdf

# 输出到同目录（自动命名）
node ~/.claude/skills/md-to-pdf/scripts/index.js -i readme.md
```

---

## notifier

**功能**：任务状态语音提醒 + 系统通知

**触发场景**：

| 状态 | 触发时机 | 提示音 |
|------|----------|--------|
| `waiting` | 等待权限确认 | waitting.mp3 |
| `completed` | 任务正常完成 | completed.mp3 |
| `failure` | 任务异常失败 | err.mp3 |

**已配置 Hooks**：
- `PermissionRequest` → waiting
- `Stop` → completed
- `StopFailure` → failure

**跨平台支持**：macOS / Windows / Linux

**详见**：[notifier/README.md](./notifier/README.md)

---

## 其他内置技能

以下技能为 Claude Code 内置，可通过 `/skill-name` 直接调用：

| 技能 | 功能 |
|------|------|
| `/md-to-pdf` | 导出 PDF |
| `/update-config` | 修改配置文件 |
| `/keybindings-help` | 键盘快捷键 |
| `/verify` | 验证代码改动 |
| `/code-review` | 代码审查 |
| `/claude-api` | API 开发 |
| `/init` | 初始化 CLAUDE.md |

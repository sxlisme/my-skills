# Claude Code 语音通知技能

## 功能说明

通过提示音和系统通知，实时反馈 Claude Code 的运行状态。支持 **macOS**、**Windows** 和 **Linux**。

### 通知类型

| 状态 | 触发时机 | 效果 |
|------|----------|------|
| `waiting` | 需要确认权限时 | 播放等待提示音 + 系统通知 |
| `completed` | Claude 正常完成时 | 播放完成提示音 + 系统通知 |
| `failure` | Claude 异常失败时 | 播放失败提示音 + 系统通知 |

---

## 目录结构

```
~/.claude/skills/notifier/
├── notifier.js       # 核心脚本 (跨平台)
├── waitting.mp3     # 等待提示音 (macOS/Linux)
├── waitting.wav     # 等待提示音 (Windows)
├── completed.mp3    # 完成提示音 (macOS/Linux)
├── completed.wav    # 完成提示音 (Windows)
├── err.mp3          # 失败提示音 (macOS/Linux)
├── err.wav          # 失败提示音 (Windows)
└── README.md        # 本文档
```

---

## 安装配置

### 1. 确认文件存在

```
~/.claude/skills/notifier/
├── notifier.js
├── waitting.mp3 / waitting.wav
├── completed.mp3 / completed.wav
└── err.mp3 / err.wav
```

### 2. 配置 Hooks

在 `~/.claude/settings.json` 中添加：

```json
{
  "hooks": {
    "PermissionRequest": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "node ~/.claude/skills/notifier/notifier.js waiting",
            "timeout": 30
          }
        ]
      }
    ],
    "Stop": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "node ~/.claude/skills/notifier/notifier.js completed",
            "timeout": 30
          }
        ]
      }
    ],
    "StopFailure": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "node ~/.claude/skills/notifier/notifier.js failure",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
```

---

## 重要说明

### --bare 模式会忽略 Hooks

启动 Claude Code 时如果使用了 `--bare` 参数，**所有 hooks 都不会执行**：

```bash
# hooks 会执行
claude

# hooks 不会执行（最小化模式，跳过 hooks、插件、LSP）
claude --bare
```

如果发现通知没有触发，请检查是否误用了 `--bare` 参数。

---

## 跨平台支持

### macOS

- 音频播放：`afplay`（系统内置）
- 系统通知：`osascript`（系统内置）
- 音频格式：`.mp3`

### Windows

- 音频播放：PowerShell + PresentationCore
- 系统通知：Windows Toast Notification
- 音频格式：`.wav`

### Linux

- 音频播放：`paplay`（优先级）或 `aplay`
- 系统通知：`notify-send`
- 音频格式：`.mp3`

---

## 测试

```bash
# 测试等待通知
node ~/.claude/skills/notifier/notifier.js waiting

# 测试完成通知
node ~/.claude/skills/notifier/notifier.js completed

# 测试失败通知
node ~/.claude/skills/notifier/notifier.js failure
```

---

## 自定义

### 修改提示音

将音频文件替换为同名文件即可（macOS/Linux 用 `.mp3`，Windows 用 `.wav`）。

### 修改通知文本

编辑 `notifier.js` 中的 `configs` 对象：

```javascript
const configs = {
  waiting: {
    audio: AUDIO_FILES.waitting,
    notify: { title: '自定义标题', text: '自定义内容' },
  },
  completed: {
    audio: AUDIO_FILES.completed,
    notify: { title: '自定义标题', text: '自定义内容' },
  },
  failure: {
    audio: AUDIO_FILES.failure,
    notify: { title: '自定义标题', text: '自定义内容' },
  }
};
```

### 添加新状态

1. 在 `configs` 中添加新状态
2. 准备对应的音频文件（`.mp3` 和 `.wav`）
3. 在 `settings.json` 中添加对应的 hook 配置

---

## 工作原理

1. Claude Code 触发相应事件（权限请求/任务完成/任务失败）
2. 执行 `notifier.js` 脚本
3. 自动检测操作系统类型
4. 根据平台选择对应的音频格式（mp3/wav）和播放方式
5. 调用对应平台的音频播放和通知 API
6. 播放/通知失败不影响主流程（try-catch 包裹）

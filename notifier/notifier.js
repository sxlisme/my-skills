#!/usr/bin/env node

/**
 * Claude Code 状态通知技能
 * 支持: macOS / Windows / Linux 系统通知 + 语音播放
 *
 * 使用方式:
 *   node notifier.js [status]
 *
 *   status 可选值:
 *     waiting   - 请确认（语音 + 通知）
 *     completed - 已完成（语音 + 通知）
 */

const { execSync } = require('child_process');
const path = require('path');
const os = require('os');

// 检测操作系统
const platform = os.platform(); // 'darwin' | 'win32' | 'linux'

// 音频文件扩展名
const audioExt = platform === 'win32' ? '.wav' : '.mp3';

// 音频文件路径
function getAudioPath(name) {
  return path.join(__dirname, name + audioExt);
}

// 音频文件路径
function getAudioPath(name) {
  return path.join(__dirname, name + audioExt);
}

// 音频文件路径
const AUDIO_FILES = {
  waiting: getAudioPath('waitting'),
  completed: getAudioPath('completed'),
  failure: getAudioPath('err'),
};

// 音频播放函数
function playAudio(filePath) {
  try {
    if (platform === 'darwin') {
      // macOS: 使用 afplay
      execSync(`afplay "${filePath}"`, { stdio: 'ignore' });
    } else if (platform === 'win32') {
      // Windows: 使用 PowerShell 播放 wav
      const escapedPath = filePath.replace(/\\/g, '\\\\').replace(/'/g, "''");
      execSync(
        `powershell -c "Add-Type -AssemblyName PresentationCore; $mediaPlayer = New-Object System.Windows.Media.MediaPlayer; $mediaPlayer.Open('${escapedPath}'); $mediaPlayer.Play(); Start-Sleep -Seconds 3; $mediaPlayer.Stop()"`,
        { stdio: 'ignore', windowsHide: true }
      );
    } else {
      // Linux: 尝试使用 paplay 或 aplay
      const cmd = `paplay "${filePath}" 2>/dev/null || aplay "${filePath}" 2>/dev/null || echo "No audio player found"`;
      execSync(cmd, { stdio: 'ignore' });
    }
  } catch (e) {
    // 播放失败不影响主流程
  }
}

// 系统通知函数
function notify(title, text) {
  try {
    if (platform === 'darwin') {
      // macOS: 使用 osascript
      execSync(
        `osascript -e 'display notification "${text}" with title "${title}"'`,
        { stdio: 'ignore' }
      );
    } else if (platform === 'win32') {
      // Windows: 使用 PowerShell ToastNotification
      const psScript = `
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
        $template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
        $textNodes = $template.GetElementsByTagName('text')
        [void]$textNodes.Item(0).AppendChild($template.CreateTextNode('${title}'))
        [void]$textNodes.Item(1).AppendChild($template.CreateTextNode('${text}'))
        $toast = [Windows.UI.Notifications.ToastNotification]::new($template)
        [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Claude Code').Show($toast)
      `.replace(/\n/g, ' ').replace(/"/g, '\\"');
      execSync(`powershell -c "${psScript}"`, {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      // Linux: 使用 notify-send
      execSync(`notify-send "${title}" "${text}"`, { stdio: 'ignore' });
    }
  } catch (e) {
    // 通知失败不影响主流程
  }
}

// 主函数
function main() {
  const [, , status = 'waiting'] = process.argv;

  const configs = {
    waiting: {
      audio: AUDIO_FILES.waiting,
      notify: { title: '⏳ 等待确认', text: '请确认操作' },
    },
    completed: {
      audio: AUDIO_FILES.completed,
      notify: { title: '✅ 完成', text: '任务已完成' },
    },
    failure: {
      audio: AUDIO_FILES.failure,
      notify: { title: '❌ 任务失败', text: '执行过程中发生错误' },
    },
  };

  const config = configs[status];

  if (!config) {
    console.error(`未知状态: ${status}`);
    console.log('可用状态: waiting | completed');
    process.exit(1);
  }

  const platformName = platform === 'darwin' ? 'macOS' : platform === 'win32' ? 'Windows' : 'Linux';
  console.log(`📌 平台: ${platformName}`);
  console.log(`🔊 播放: ${path.basename(config.audio)}`);
  playAudio(config.audio);

  if (config.notify) {
    console.log(`📢 通知: ${config.notify.text}`);
    notify(config.notify.title, config.notify.text);
  }

  console.log(`\n✅ 状态 ${status} 通知已发送`);
}

// 直接运行时执行
if (require.main === module) {
  main();
}

module.exports = { playAudio, notify };

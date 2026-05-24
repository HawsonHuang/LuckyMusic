# Suno AI 音乐生成 API 接口文档

## 概述

用于音乐达人聊天场景中的 AI 作曲：AI 返回音乐创作描述 → 用户点击"生成音乐"按钮 → 调用 Suno API → 等待 AI 生成 → 返回可播放音频。

参考文档: `www.suno-api.io/docs/#/quick-start`

---

## 接口一：提交音乐生成任务

### 接口信息

| 项目 | 说明 |
|---|---|
| 请求地址 | `POST https://www.suno-api.io/api/v1/generate` |
| 请求方式 | `POST` |
| Content-Type | `application/json` |
| 超时时间 | 180000ms（3分钟） |
| 调用方 | `utils/ai-service.js` → `AI.generateMusic(prompt, options)` |

### 请求参数

| 参数名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `prompt` | string | 是 | 英文音乐描述 prompt，来自 AI 返回的 `musicGeneration.description`。要求包含：场景画面 + 乐器 + 情绪氛围 + 节奏。60-150 词 |
| `instrumental` | boolean | 否 | `true` = 纯音乐无人声，`false` = 可带人声。来自 AI 返回的 `musicGeneration.instrumental` |
| `model` | string | 否 | 模型名称，默认 `chirp-v3.5` |

### 鉴权

```
Authorization: Bearer {apiKey}
```

- 优先使用 `options.sunoApiKey`
- 未配置时回退到当前激活 API 的 `apiKey`

### 响应格式

```json
{
  "id": "任务唯一标识",
  "status": "pending",
  "audio_url": "生成完成后音频直链",
  "title": "生成曲目标题"
}
```

### 内部返回（调用方拿到）

```js
{
  taskId: "任务ID",
  status: "pending",         // pending | completed | failed
  audioUrl: "音频链接",
  title: "曲目标题",
  raw: { /* 原始响应 */ }
}
```

---

## 接口二：查询任务状态

### 接口信息

| 项目 | 说明 |
|---|---|
| 请求地址 | `GET https://www.suno-api.io/api/v1/task/{taskId}` |
| 请求方式 | `GET` |
| 超时时间 | 30000ms |
| 调用方 | `utils/ai-service.js` → `AI.queryMusicTask(taskId, options)` |

### 请求参数

| 参数名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `taskId` | string | 是 | 路径参数，由接口一返回的 `id` |

### 响应格式

```json
{
  "id": "任务ID",
  "status": "completed",
  "audio_url": "生成完成的音频直链",
  "title": "曲目标题"
}
```

---

## 调用链路（音乐达人聊天）

```
AI 返回 type="music_gen" 的 JSON
  → handleMusicResult() 创建 music_gen 卡片（genStatus: "idle"）
  → 前端渲染卡片：描述文本 + instrumental 标签 + "🎶 生成音乐" 按钮
  → 用户点击按钮
  → onGenerateMusic()
      ├─ 设置 genStatus: "loading"  → 前端显示 "🎧 AI 正在创作中..."
      ├─ 调用 AI.generateMusic(description, { instrumental })
      │   └─ POST /api/v1/generate
      ├─ 成功 → genStatus: "done"  → 显示 taskId / audioUrl
      └─ 失败 → genStatus: "error" → 显示错误信息
```

### UI 状态机

```
idle ──[点击按钮]──→ loading ──[API 成功]──→ done
                      │                        │
                      └──[API 失败]──→ error    └── audioUrl 有值 → 可播放
                                                └── audioUrl 空 → 提示等待服务端处理
```

### 调用代码位置

- `utils/ai-service.js:144` — `generateMusic()` 接口封装
- `utils/ai-service.js:191` — `queryMusicTask()` 状态查询
- `pages/chat/chat.js:385` — `onGenerateMusic()` 按钮处理 + 状态流转

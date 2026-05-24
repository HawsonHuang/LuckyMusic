# 音乐达人 AI 返回格式文档

音乐达人角色通过 `AI.chatAndParseJSON()` 调用，AI 必须返回纯 JSON，由 `handleMusicResult()` 根据 `type` 字段分发到不同的 UI 卡片渲染。

---

## 格式总览

| type | 触发场景 | UI 渲染 | 用户操作 |
|---|---|---|---|
| `"playlist"` | 推荐已有歌曲 | 歌单卡片列表 | 点击 ▶ 播放 |
| `"music_gen"` | AI 创作新音乐 | 音乐生成卡片 | 点击按钮调用 Suno API |
| `"text"` | 普通聊天 | 标准文本气泡 | 无 |

---

## 格式一：歌单推荐（type: "playlist"）

### JSON Schema

```json
{
  "type": "playlist",
  "text": "推荐文案（1-2句，显示在卡片顶部）",
  "playlist": [
    {
      "title": "歌曲名（真实存在，用于曲库搜索）",
      "artist": "艺术家/演奏者",
      "style": "曲风标签（3-6字）",
      "reason": "推荐理由（1句）"
    }
  ]
}
```

### 字段映射 → UI

```
┌─────────────────────────────────────────────┐
│ 音乐达人                                    │ ← roleName（固定）
│ text                                        │ ← text 字段
│                                             │
│ ┌─────────────────────────────────┐         │
│ │ title              style（标签）│ ▶      │ ← playlist[] 每一项
│ │ artist                         │         │
│ └─────────────────────────────────┘         │
│ ┌─────────────────────────────────┐         │
│ │ ...更多曲目...                  │         │
│ └─────────────────────────────────┘         │
└─────────────────────────────────────────────┘
```

| JSON 字段 | UI 元素 | 样式 |
|---|---|---|
| `text` | 卡片推荐文案 | `.msg-bubble__text` |
| `playlist[].title` | 曲目标题 | `.playlist-card__title` 加粗 |
| `playlist[].artist` | 副标题 | `.playlist-card__artist` 灰色小字 |
| `playlist[].style` | 风格标签 | `.playlist-card__style` 金色圆角 pill |
| `playlist[].reason` | 推荐理由 | 预留，当前仅在详情展示 |

### 处理流程

```
AI 返回 playlist JSON
  → handleMusicResult() 创建 msgType="playlist" 消息
  → 立即渲染卡片壳子 + "🔍 正在曲库中搜索..."
  → 后台 searchPlaylistTracks() 逐首调用 MusicSearch
  → 更新 msg.tracks，前端渲染真实曲目列表
  → 用户点击 ▶ → onPlayPlaylistTrack() → AudioPlayer.playPlaylist()
```

### 约束

- `playlist` 数组 4-8 首
- `title` 和 `artist` 必须真实存在，将用于音乐搜索 API 的 `query` 参数
- 搜索词拼接方式：`title + " " + artist`

---

## 格式二：AI 音乐创作（type: "music_gen"）

### JSON Schema

```json
{
  "type": "music_gen",
  "text": "引导文案（1-2句中文，显示在卡片顶部）",
  "musicGeneration": {
    "description": "英文音乐描述（60-150词），作为 Suno API 的 prompt 入参",
    "instrumental": true
  }
}
```

### 字段映射 → UI

```
┌─────────────────────────────────────────────┐
│ 音乐达人                                    │ ← roleName
│ text                                        │ ← text 字段
│                                             │
│ ┌─────────────────────────────────┐         │
│ │ description（英文 prompt 全文） │         │ ← musicGeneration.description
│ │                                 │         │
│ │ [🎹 纯音乐] 或 [🎤 带人声]     │         │ ← instrumental 决定
│ │                                 │         │
│ │ ┌─────────────────────────┐     │         │
│ │ │     🎶 生成音乐         │     │         │ ← 按钮，点击触发 Suno API
│ │ └─────────────────────────┘     │         │
│ └─────────────────────────────────┘         │
└─────────────────────────────────────────────┘
```

| JSON 字段 | UI 元素 | 样式 |
|---|---|---|
| `text` | 卡片引导文案 | `.msg-bubble__text` |
| `musicGeneration.description` | 英文 prompt 全文 | `.musicgen-card__desc` 限高可滚动 |
| `musicGeneration.instrumental` | `true` → "🎹 纯音乐" 标签 | `.musicgen-tag--inst` 蓝色 |
|  | `false` → "🎤 带人声" 标签 | `.musicgen-tag--vocal` 金色 |
| (按钮) | "🎶 生成音乐" | `.musicgen-btn` 渐变按钮 |

### 按钮状态机

| genStatus | UI 显示 | 说明 |
|---|---|---|
| `idle` | "🎶 生成音乐" 按钮 | 初始状态，等待用户点击 |
| `loading` | "🎧 AI 正在创作中，预计需要 1-2 分钟..." | 调用 Suno API 中 |
| `done` | "✅ 音乐已生成：{title}" + taskId/audioUrl | API 返回成功 |
| `error` | "❌ 生成失败：{genError}" | API 调用失败 |

### 处理流程

```
AI 返回 music_gen JSON
  → handleMusicResult() 创建 msgType="music_gen" 消息（genStatus: "idle"）
  → 前端渲染卡片 + 按钮
  → 用户点击按钮
  → onGenerateMusic()
      ├─ genStatus → "loading"
      ├─ AI.generateMusic(description, { instrumental })
      │   └─ POST suno-api.io/api/v1/generate
      ├─ 成功 → genStatus: "done"，存储 genResult
      └─ 失败 → genStatus: "error"，存储 genError
```

### 约束

- `description` 必须为英文（Suno 模型只接受英文 prompt）
- 60-150 词，包含场景画面 + 乐器 + 情绪氛围 + 节奏
- `instrumental: true` = 纯音乐，`false` = 可带人声

---

## 格式三：普通文本（type: "text"）

```json
{
  "type": "text",
  "text": "普通文本回复，支持 \\n 换行"
}
```

渲染为标准 AI 文本气泡（支持 markdown → rich-text）。

---

## 容错机制

```
AI.chatAndParseJSON()
  ├─ 解析成功 → handleMusicResult() 按 type 分发
  └─ 解析失败 → 回退 AI.chat() 普通聊天（使用"日常聊天" prompt）
                └─ 仍失败 → 本地离线回复 generateReply('music')
```

---

## 代码位置

| 文件 | 行号 | 职责 |
|---|---|---|
| `utils/ai-service.js:107` | `chatAndParseJSON()` | 调用 AI 并解析 JSON |
| `pages/chat/chat.js:228` | `doSend()` | 音乐达人入口，调用 chatAndParseJSON |
| `pages/chat/chat.js:257` | `handleMusicResult()` | 按 type 分发，创建对应消息对象 |
| `pages/chat/chat.js:309` | `searchPlaylistTracks()` | 歌单异步搜索曲库 |
| `pages/chat/chat.js:344` | `onPlayPlaylistTrack()` | 歌单点击播放 |
| `pages/chat/chat.js:385` | `onGenerateMusic()` | 音乐生成按钮逻辑 |
| `app.js:101` | `prompt_default_3` | 音乐推荐系统提示词 |

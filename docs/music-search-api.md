# 音乐搜索 API 接口文档

## 概述

用于音乐达人聊天场景中的歌单匹配：AI 返回推荐歌单 → 逐首搜索曲库 → 返回可播放的真实音频 URL → 渲染歌单卡片 → 用户点击即可播放。

---

## 接口信息

| 项目 | 说明 |
|---|---|
| 请求地址 | `http://114.55.119.188:1234/search` |
| 请求方式 | `GET` |
| 超时时间 | 10000ms（10秒） |
| 调用方 | `utils/music-search.js` → `searchMusic(query, topk)` |

---

## 请求参数

| 参数名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `query` | string | 是 | 搜索关键词。由 `track.title + " " + track.artist` 拼接，单次搜索一个词 |
| `topk` | number | 否 | 返回结果数量，默认为 3（聊天场景逐首匹配），全局搜索场景为 5-10 |

---

## 响应格式

### 成功响应（HTTP 200）

```json
{
  "results": [
    {
      "id": "唯一标识（字符串或数字）",
      "name": "曲目名称",
      "artists": "艺术家/演奏者",
      "album": "专辑名称",
      "url": "音频文件直链（mp3/wav 等）",
      "intro": "简介/说明文本",
      "reason": "推荐理由"
    }
  ]
}
```

### 字段映射（API → 播放器）

| API 返回字段 | 播放器 Track 字段 | 说明 |
|---|---|---|
| `id` | `id` | 去重标识 |
| `name` | `title` | 歌曲名，卡片主标题 |
| `artists` | `artist` | 艺术家，卡片副标题 |
| `album` | `album` | 专辑（保留） |
| `url` | `src` / `url` | 音频直链，传给 InnerAudioContext |
| `intro` | `intro` | 额外信息 |
| `reason` | `reason` | 匹配理由 |

---

## 调用链路（音乐达人聊天）

```
用户发送消息
  → AI 返回 type="playlist" 的 JSON（含 playlist[] 数组）
  → handleMusicResult() 创建 playlistMsg（tracksLoading: true）
  → searchPlaylistTracks() 异步遍历 playlist[]
  → 每首以 "title artist" 为 query 调用本接口（topk=3）
  → 合并去重后写入 msg.tracks
  → 前端渲染歌单卡片列表
  → 用户点击 ▶ → AudioPlayer.playPlaylist(allTracks, index)
```

### 调用代码位置

- `utils/music-search.js:18` — `searchMusic()` 封装
- `pages/chat/chat.js:309` — `searchPlaylistTracks()` 批量搜索
- `pages/chat/chat.js:344` — `onPlayPlaylistTrack()` 点击播放

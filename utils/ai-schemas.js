/**
 * ====== AI 返回格式接口定义 ======
 *
 * 定义所有 AI 调用的结构化返回 Schema，包括：
 *   1. 空间分析 / 2. 八字分析 / 3. 综合分析 / 4. 每日问候
 *   5. 音乐达人（歌单推荐 + AI作曲） ← 聊天页核心
 *
 * 使用方式：
 *   var Schemas = require('../../utils/ai-schemas')
 *   Schemas.music.validate(result)   // → { ok, errors }
 *   Schemas.music.buildPromptHint()  // → 追加到系统提示词
 */

// ============================================================
// 通用子类型
// ============================================================

var Suggestion = {
  title:    { key: 'title',    type: 'string', required: true, desc: '建议标题' },
  detail:   { key: 'detail',   type: 'string', required: true, desc: '详细说明' },
  priority: { key: 'priority', type: 'string', required: true, desc: '优先级：高/中/低' }
}

var MusicItem = {
  title:    { key: 'title',    type: 'string', required: true, desc: '曲名' },
  style:    { key: 'style',    type: 'string', required: true, desc: '风格' },
  reason:   { key: 'reason',   type: 'string', required: true, desc: '推荐理由' },
  duration: { key: 'duration', type: 'string', required: true, desc: '建议时长' }
}

// ============================================================
// 1. 空间分析
// ============================================================

var workspaceAnalysis = {
  overview: '空间综述（整体评价，1-2句）',
  analysis: '详细分析（能量场、朝向、空间布局、五行等）',
  suggestions: [{ title: '建议标题', detail: '详细说明', priority: '高/中/低' }],
  musicRecommendations: [{ title: '曲名', style: '风格', reason: '推荐理由', duration: '建议时长' }]
}

// ============================================================
// 2. 八字分析
// ============================================================

var profileAnalysis = {
  overview: '个人综述（整体评价，1-2句）',
  analysis: '详细分析（日主、性格、运势、季节五行等）',
  suggestions: [{ title: '建议标题', detail: '详细说明', priority: '高/中/低' }],
  musicRecommendations: [{ title: '曲名', style: '风格', reason: '推荐理由', duration: '建议时长' }]
}

// ============================================================
// 3. 综合分析（位置 + 八字 + 今日问答）
// ============================================================

var dailyAnalysis = {
  primary:     { type: 'string', required: true,  desc: '主导状态：舒展/活跃/稳定/沉静/清朗' },
  desc:        { type: 'string', required: true,  desc: '简短描述（1-2句）' },
  detail:      { type: 'string', required: true,  desc: '详细分析（200-400字）' },
  advice:      { type: 'string', required: true,  desc: '今日行动建议（1-2句）' },
  musicDesc:   { type: 'string', required: true,  desc: '歌单氛围：「场景·风格」格式' },
  musicTags:   { type: 'array',  required: true,  desc: '音乐搜索关键词（3-5个）' },
  fortune:     { type: 'string', required: true,  desc: '朋友圈分享文案（1句，带emoji）' }
}

// ============================================================
// 4. 每日问候
// ============================================================

var dailyGreeting = {
  greeting:  { type: 'string', required: true, desc: '温暖个性化问候语（1句）' },
  questions: { type: 'array',  required: true, desc: '两个问题：[{text, options:[...]}, ...]' }
}

// ============================================================
// 5. 音乐达人（聊天页核心）
// ============================================================
// 三种返回格式，通过 AI 返回的 type 字段区分
// ============================================================

var MUSIC_TYPES = {
  PLAYLIST:  'playlist',
  MUSIC_GEN: 'music_gen',
  TEXT:      'text'
}

// ---- 5a. 歌单推荐（type: "playlist"） ----

var playlistSchema = {

  type: 'playlist',
  desc: 'AI 推荐已有歌曲，前端渲染为可点击播放的歌单卡片列表。',

  // 顶层字段
  fields: {
    type:     { key: 'type',     type: 'string', required: true,  desc: '固定值 "playlist"',                        ui: '路由，不渲染' },
    text:     { key: 'text',     type: 'string', required: true,  desc: '推荐文案（1-2句，卡片顶部展示）',            ui: '.msg-bubble__text' },
    playlist: { key: 'playlist', type: 'array',  required: true,  desc: '曲目列表，4-8首',   minItems: 4, maxItems: 8, ui: '.playlist-cards 容器' }
  },

  // playlist[] 中每条 track 字段
  trackFields: {
    title:  { key: 'title',  type: 'string', required: true,  desc: '歌曲名（必须真实存在，用于曲库搜索）',  ui: '.playlist-card__title    加粗主标题' },
    artist: { key: 'artist', type: 'string', required: true,  desc: '艺术家/演奏者',                           ui: '.playlist-card__artist   灰色副标题' },
    style:  { key: 'style',  type: 'string', required: true,  desc: '曲风标签（3-6字）',                       ui: '.playlist-card__style    金色圆角 pill' },
    reason: { key: 'reason', type: 'string', required: false, desc: '推荐理由（1句）',                          ui: '详情区（预留）' }
  },

  // 处理链路
  pipeline: [
    { step: 1, where: 'handleMusicResult()',    what: '创建 msgType="playlist" 消息，tracksLoading: true' },
    { step: 2, where: 'chat.wxml',              what: '渲染壳子："🔍 正在曲库中搜索匹配曲目..."' },
    { step: 3, where: 'searchPlaylistTracks()', what: '遍历 playlist，逐首 title+artist 调 MusicSearch.search()' },
    { step: 4, where: 'chat.wxml',              what: 'msg.tracks 有数据后渲染真实卡片列表' },
    { step: 5, where: 'onPlayPlaylistTrack()',  what: '用户点 ▶ → AudioPlayer.playPlaylist(allTracks, index)' }
  ],

  // 默认值
  defaults: {
    text: '为你推荐以下音乐',
    tracksLoading: true,
    tracks: []
  }
}

// ---- 5b. AI 音乐创作（type: "music_gen"） ----

var musicGenSchema = {

  type: 'music_gen',
  desc: 'AI 设计一段音乐画面描述，前端渲染"生成音乐"按钮，点击调用 Suno API 进行 AI 作曲。',

  // 顶层字段
  fields: {
    type:            { key: 'type',            type: 'string', required: true, desc: '固定值 "music_gen"',              ui: '路由，不渲染' },
    text:            { key: 'text',            type: 'string', required: true, desc: '引导文案（1-2句中文）',           ui: '.msg-bubble__text 卡片顶部' },
    musicGeneration: { key: 'musicGeneration', type: 'object', required: true, desc: '音乐创作参数',                     ui: '.musicgen-card 容器' }
  },

  // musicGeneration 内字段
  genFields: {
    description:  { key: 'description',  type: 'string',  required: true, desc: '英文prompt（60-150词），发送给Suno API。含场景+乐器+情绪+节奏', ui: '.musicgen-card__desc 正文区，max-height 可滚动' },
    instrumental: { key: 'instrumental', type: 'boolean', required: true, desc: 'true=纯音乐无人声 / false=可带人声',                         ui: '.musicgen-tag  true→"🎹 纯音乐"(蓝) / false→"🎤 带人声"(金)' }
  },

  // 按钮状态机
  stateMachine: {
    idle:    { value: 'idle',    next: 'loading',      ui: '"🎶 生成音乐" 按钮（可点击）' },
    loading: { value: 'loading', next: 'done|error',   ui: '"🎧 AI 正在创作中，预计需要 1-2 分钟..." 动画脉冲' },
    done:    { value: 'done',    next: null,            ui: '"✅ 音乐已生成：{title}" + taskId/audioUrl' },
    error:   { value: 'error',   next: 'idle',          ui: '"❌ 生成失败：{genError}"' }
  },

  // 处理链路
  pipeline: [
    { step: 1, where: 'handleMusicResult()',  what: '创建 msgType="music_gen" 消息，genStatus: "idle"' },
    { step: 2, where: 'chat.wxml',            what: '渲染卡片：描述文本 + instrumental标签 + 生成按钮' },
    { step: 3, where: 'onGenerateMusic()',    what: 'genStatus→loading，调用 AI.generateMusic(description,{instrumental})' },
    { step: 4, where: 'ai-service.js',        what: 'POST suno-api.io/api/v1/generate' },
    { step: 5, where: 'onGenerateMusic()',    what: '成功→done+genResult / 失败→error+genError' }
  ],

  // 默认值
  defaults: {
    text: '我为你设计了一段音乐',
    genStatus: 'idle'
  }
}

// ---- 5c. 普通文本（type: "text"） ----

var textSchema = {
  type: 'text',
  desc: '标准文本气泡，支持 markdown→rich-text。',
  fields: {
    type: { key: 'type', type: 'string', required: true, desc: '固定值 "text"',     ui: '路由' },
    text: { key: 'text', type: 'string', required: true, desc: '文本回复，支持 \\n', ui: '.msg-bubble__text / rich-text' }
  }
}

// ============================================================
// 校验方法
// ============================================================

/**
 * 校验 AI 返回的音乐达人结构化 JSON
 * @param {Object} result - AI.chatAndParseJSON() 的返回值
 * @returns {{ ok: boolean, type: string, errors: string[] }}
 */
function validateMusicResult(result) {
  if (!result || typeof result !== 'object') {
    return { ok: false, type: 'unknown', errors: ['返回值为空或非对象'] }
  }

  var type = result.type
  if (!type) {
    return { ok: false, type: 'unknown', errors: ['缺少 type 字段'] }
  }

  var errors = []

  if (type === 'playlist') {
    if (!result.text || typeof result.text !== 'string') {
      errors.push('playlist.text: 缺失或类型错误（应为 string）')
    }
    if (!Array.isArray(result.playlist)) {
      errors.push('playlist.playlist: 缺失或类型错误（应为 array）')
    } else {
      if (result.playlist.length < 4) {
        errors.push('playlist.playlist: 至少4首，当前' + result.playlist.length + '首')
      }
      for (var i = 0; i < result.playlist.length; i++) {
        var t = result.playlist[i]
        if (!t.title)  errors.push('playlist[' + i + '].title: 缺失')
        if (!t.artist) errors.push('playlist[' + i + '].artist: 缺失')
        if (!t.style)  errors.push('playlist[' + i + '].style: 缺失')
      }
    }

  } else if (type === 'music_gen') {
    if (!result.text || typeof result.text !== 'string') {
      errors.push('music_gen.text: 缺失或类型错误')
    }
    if (!result.musicGeneration || typeof result.musicGeneration !== 'object') {
      errors.push('music_gen.musicGeneration: 缺失')
    } else {
      var mg = result.musicGeneration
      if (!mg.description || typeof mg.description !== 'string') {
        errors.push('music_gen.musicGeneration.description: 缺失或类型错误（应为英文 string）')
      }
      if (typeof mg.instrumental !== 'boolean') {
        errors.push('music_gen.musicGeneration.instrumental: 缺失或类型错误（应为 boolean）')
      }
    }

  } else if (type === 'text') {
    if (!result.text || typeof result.text !== 'string') {
      errors.push('text.text: 缺失或类型错误')
    }

  } else {
    errors.push('未知 type: ' + type)
  }

  return { ok: errors.length === 0, type: type, errors: errors }
}

/**
 * 生成可追加到系统提示词的输出格式说明
 * @returns {string}
 */
function buildMusicPromptHint() {
  return '\n\n# 输出格式（严格 JSON，无 Markdown 包裹）\n' +
    '你必须根据用户意图，选择以下三种格式之一输出：\n\n' +
    '## 格式一：歌单推荐\n' +
    '用于用户想听已有音乐的场景。\n' +
    '{"type":"playlist","text":"推荐语（1-2句）","playlist":[{"title":"真实歌曲名","artist":"艺术家","style":"曲风标签","reason":"推荐理由"}]}\n' +
    '- playlist 至少4首，最多8首\n' +
    '- title 和 artist 必须真实存在，曲库将用它们搜索\n' +
    '- style 为3-6字中文标签（如：钢琴独奏、古筝禅意、电子轻音乐）\n\n' +
    '## 格式二：AI音乐创作\n' +
    '用于用户想生成/创作新音乐的场景。\n' +
    '{"type":"music_gen","text":"引导语（1-2句中文）","musicGeneration":{"description":"英文prompt 60-150词，含场景+乐器+情绪+节奏","instrumental":true}}\n' +
    '- description 必须是英文（Suno AI模型只接受英文）\n' +
    '- instrumental: true=纯音乐无人声，false=可带人声\n\n' +
    '## 格式三：普通文本\n' +
    '用于闲聊、咨询、不确定意图时。\n' +
    '{"type":"text","text":"回复内容（支持 \\\\n 换行）"}'
}

// ============================================================
// 导出
// ============================================================

module.exports = {

  // 类型常量
  MUSIC_TYPES: MUSIC_TYPES,

  // Schema 定义（结构参考）
  schemas: {
    workspaceAnalysis: workspaceAnalysis,
    profileAnalysis:   profileAnalysis,
    dailyAnalysis:     dailyAnalysis,
    dailyGreeting:     dailyGreeting,
    playlist:          playlistSchema,
    musicGen:          musicGenSchema,
    text:              textSchema
  },

  // 通用子类型
  Suggestion: Suggestion,
  MusicItem:   MusicItem,

  // 音乐达人相关
  music: {
    types:          MUSIC_TYPES,
    playlist:       playlistSchema,
    musicGen:       musicGenSchema,
    text:           textSchema,
    validate:       validateMusicResult,
    buildPromptHint: buildMusicPromptHint
  }
}

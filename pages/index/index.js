const app = getApp()
const AI = require('../../utils/ai-service')
const AudioPlayer = require('../../utils/audio-player')
const MusicSearch = require('../../utils/music-search')

// ====== 硬编码题库（AI 不可用时的 fallback） ======
const BINARY_POOL = [
  { id: 'b1', text: '今天更想独处还是交谈？', options: ['想独处', '想交谈'], map: { '想独处': { e: '沉静', sub: '稳定' }, '想交谈': { e: '舒展', sub: '活跃' } } },
  { id: 'b2', text: '现在感觉偏冷还是偏热？', options: ['偏冷', '偏热'], map: { '偏冷': { e: '沉静', sub: '清朗' }, '偏热': { e: '活跃', sub: '舒展' } } },
  { id: 'b3', text: '今天想安静一点还是热闹一点？', options: ['安静一点', '热闹一点'], map: { '安静一点': { e: '稳定', sub: '沉静' }, '热闹一点': { e: '活跃', sub: '舒展' } } },
  { id: 'b4', text: '早起精神满满还是有点困？', options: ['精神满满', '有点困'], map: { '精神满满': { e: '活跃', sub: '舒展' }, '有点困': { e: '沉静', sub: '稳定' } } },
  { id: 'b5', text: '今天偏向理性还是感性？', options: ['更理性', '更感性'], map: { '更理性': { e: '清朗', sub: '稳定' }, '更感性': { e: '舒展', sub: '沉静' } } },
  { id: 'b6', text: '今天想专注做事还是随性而为？', options: ['专注做事', '随性而为'], map: { '专注做事': { e: '清朗', sub: '稳定' }, '随性而为': { e: '舒展', sub: '活跃' } } },
  { id: 'b7', text: '现在需要咖啡还是需要茶？', options: ['咖啡提神', '茶饮放松'], map: { '咖啡提神': { e: '活跃', sub: '清朗' }, '茶饮放松': { e: '沉静', sub: '稳定' } } }
]

const MULTI_POOL = [
  { id: 'm1', text: '今天心情怎么样？', options: ['愉悦', '平静', '有点累', '烦躁', '充满干劲'], map: { '愉悦': { e: '舒展', sub: '沉静', desc: '心情愉悦' }, '平静': { e: '稳定', sub: '沉静', desc: '心态平和' }, '有点累': { e: '沉静', sub: '稳定', desc: '需要充电' }, '烦躁': { e: '活跃', sub: '清朗', desc: '心绪微躁' }, '充满干劲': { e: '活跃', sub: '舒展', desc: '能量满格' } } },
  { id: 'm2', text: '昨晚睡得怎么样？', options: ['很好', '一般', '不太好', '失眠'], map: { '很好': { e: '稳定', sub: '沉静', desc: '睡眠充足' }, '一般': { e: '稳定', sub: '舒展', desc: '基本恢复' }, '不太好': { e: '沉静', sub: '活跃', desc: '休息欠佳' }, '失眠': { e: '活跃', sub: '清朗', desc: '心神未定' } } },
  { id: 'm3', text: '现在最想做什么？', options: ['专注工作', '放松休息', '出去走走', '和人聊聊'], map: { '专注工作': { e: '清朗', sub: '稳定', desc: '目标明确' }, '放松休息': { e: '沉静', sub: '稳定', desc: '急需放松' }, '出去走走': { e: '舒展', sub: '活跃', desc: '渴望透气' }, '和人聊聊': { e: '活跃', sub: '舒展', desc: '需要连接' } } },
  { id: 'm4', text: '今天想吃什么口味？', options: ['清淡', '酸甜', '咸香', '辛辣'], map: { '清淡': { e: '稳定', sub: '沉静', desc: '倾向清淡' }, '酸甜': { e: '舒展', sub: '稳定', desc: '偏爱清新' }, '咸香': { e: '沉静', sub: '清朗', desc: '需要滋养' }, '辛辣': { e: '活跃', sub: '清朗', desc: '寻求刺激' } } },
  { id: 'm5', text: '现在的精力状态？', options: ['精力充沛', '还算可以', '需要充电', '几乎耗尽'], map: { '精力充沛': { e: '活跃', sub: '舒展', desc: '能量充足' }, '还算可以': { e: '稳定', sub: '活跃', desc: '状态尚可' }, '需要充电': { e: '沉静', sub: '稳定', desc: '需要休整' }, '几乎耗尽': { e: '沉静', sub: '清朗', desc: '深度疲劳' } } }
]

// Demo 音频
const DEMO_AUDIO = {
  ambient: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  piano: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  nature: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  electronic: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  strings: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
  guitar: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
  flute: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
  orchestral: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
}

const MUSIC_LIBRARY = [
  { title: '晨光入林', mood: '舒展 / 清新', tempo: 'mid', reason: '自然音景配合轻弦乐，呼应舒展型特质', tags: ['自然', '弦乐', '清晨'], src: DEMO_AUDIO.ambient },
  { title: '静水流深', mood: '沉静 / 专注', tempo: 'slow', reason: '稳定低频节奏帮助进入深度专注状态', tags: ['环境', '低音', '冥想'], src: DEMO_AUDIO.ambient },
  { title: '星夜轻语', mood: '柔和 / 放松', tempo: 'slow', reason: '柔和的夜色氛围，适合放松身心', tags: ['夜晚', '钢琴', '安静'], src: DEMO_AUDIO.piano },
  { title: '竹林晨风', mood: '清新 / 灵动', tempo: 'mid', reason: '竹笛与风铃交织，传递舒展灵动的气息', tags: ['东方', '竹笛', '清新'], src: DEMO_AUDIO.flute },
  { title: '山雨微光', mood: '沉静 / 深邃', tempo: 'slow', reason: '细雨般的白噪音配合弦乐，沉静中蕴含力量', tags: ['雨声', '弦乐', '沉静'], src: DEMO_AUDIO.strings },
  { title: '暖阳午后', mood: '温暖 / 惬意', tempo: 'mid', reason: '温暖慵懒的午后氛围，适合稳定型状态', tags: ['温暖', '吉他', '午后'], src: DEMO_AUDIO.guitar },
  { title: '城市脉动', mood: '活跃 / 节奏', tempo: 'fast', reason: '轻快的电子节拍，呼应活跃型特质', tags: ['电子', '节奏', '都市'], src: DEMO_AUDIO.electronic },
  { title: '海上日出', mood: '开阔 / 振奋', tempo: 'fast', reason: '开阔的声场配合渐进节奏，适合开启新的一天', tags: ['开阔', '管弦', '清晨'], src: DEMO_AUDIO.orchestral },
  { title: '月下独白', mood: '清朗 / 内省', tempo: 'mid', reason: '清冷的钢琴独奏，适合清朗型状态的思考时刻', tags: ['钢琴', '独奏', '夜晚'], src: DEMO_AUDIO.piano },
  { title: '松风入谷', mood: '舒展 / 沉稳', tempo: 'slow', reason: '松林间的风与低音共鸣，舒展中带着沉稳', tags: ['自然', '低音', '山林'], src: DEMO_AUDIO.nature },
  { title: '星河漫步', mood: '梦幻 / 轻盈', tempo: 'mid', reason: '轻盈的合成器音色，适合需要灵感的时刻', tags: ['电子', '梦幻', '星空'], src: DEMO_AUDIO.electronic },
  { title: '雨后初晴', mood: '清新 / 明亮', tempo: 'mid', reason: '雨后清新空气般的明亮音色，舒展身心', tags: ['清新', '钢琴', '雨后'], src: DEMO_AUDIO.piano }
]

const MOOD_TAG_MAP = {
  '舒展': ['清新', '舒展', '自然'],
  '活跃': ['活跃', '节奏', '电子'],
  '稳定': ['温暖', '沉稳', '柔和'],
  '沉静': ['沉静', '深邃', '安静'],
  '清朗': ['清朗', '内省', '钢琴']
}

const BGM_NARRATION = [
  { id: 'zen', label: '禅意独白', desc: '轻BGM + 哲理短句诵读', bgm: '静水流深' },
  { id: 'story', label: '睡前故事', desc: '柔和BGM + 经典短篇朗读', bgm: '星夜轻语' },
  { id: 'focus', label: '专注伴读', desc: '低音量BGM + 知识科普音频', bgm: '松风入谷' },
  { id: 'morning', label: '晨间资讯', desc: '清新BGM + 今日要闻播报', bgm: '晨光入林' },
  { id: 'custom', label: '自定义独白', desc: '选好BGM后输入你想听的主题', bgm: '' }
]

const FORTUNE_POOL = [
  '✨ 今日状态打卡！舒展而有序的一天，推荐一首好音乐陪伴你。',
  '🎵 音乐是今天的注脚。打卡完毕，状态已就绪！',
  '🌿 每天一点小记录，让生活更有节奏感。今日状态：已打卡！',
  '💫 今天的你，值得一首专属BGM。来看看今天的状态分析吧~',
  '🎧 打卡完成！今天的音乐推荐已生成，来听听看？',
  '🍃 倾听身体的小信号，每一天都值得被认真对待。',
  '🎼 用一首歌的时间，校准今天的节奏。打卡~',
  '☀️ 今天的状态，决定了今天的BGM。已打卡，感觉良好！'
]

const STATE_MAP = {
  '舒展': {
    desc: '今天呈现舒展型特质，清新有活力，适合开启新事物。',
    detail: '你的身心状态偏向轻盈舒展，对外界环境的感知较为敏锐，对新事物的接受度处于高位。\n\n📌 行动建议：上午适合推进需要创意的任务，午后安排整理与规划。环境方面保持空间明亮通风，东南方位采光条件较好，适合作为主要活动区域。\n\n⚠️ 注意：避免精力高峰时被琐事频繁打断，可先列好优先级清单再动手。\n\n🎵 音乐方向：自然音景与轻弦乐类型最匹配当前状态。',
    musicDescs: ['自然音景 / 轻弦乐', '竹笛与风铃 / 清晨氛围', '鸟鸣溪流 / 田园牧歌', '空灵电子 / 开阔声场'],
    advice: '上午适合推进需要创意的任务，午后可安排整理与规划。环境方面保持空间明亮通风，东南方位尤为有利。音乐推荐自然音景与轻弦乐类型。'
  },
  '活跃': {
    desc: '今天呈现活跃型特质，精力充沛但需注意节奏把控。',
    detail: '你的内在能量处于较高水平，行动力强但可能伴随轻微的注意力分散。建议将充沛的能量引导到明确的目标上，而非四处出击。\n\n📌 行动建议：先列好优先级再行动，避免多线程切换消耗精力。中午适当休息15分钟可帮助恢复专注力。环境方面保持桌面整洁、光线充足。\n\n⚠️ 注意：下午时段能量可能回落，不宜在低谷期强迫自己高强度输出。\n\n🎵 音乐方向：节奏明快但不过分刺激的纯音乐，帮助你保持节奏稳定。',
    musicDescs: ['节奏明快 / 电子轻音乐', '都市律动 / 轻爵士', '拉丁节奏 / 打击乐', '活力流行 / 放克节奏'],
    advice: '建议先列好优先级再行动，避免多线程切换消耗精力。中午适当休息15分钟可恢复专注。环境方面保持桌面整洁、光线充足。音乐推荐节奏明快但不过分刺激的纯音乐。'
  },
  '稳定': {
    desc: '今天呈现稳定型特质，心态平稳，适合稳扎稳打。',
    detail: '你的身心节奏处于平衡区间，不急不躁，适合处理需要耐心和持续投入的深度任务。今天的能量曲线较为平缓，不会出现明显的高峰和低谷。\n\n📌 行动建议：上午效率较高，适合攻克最难的任务。午后适合交流沟通类事务，利用稳定的情绪状态处理人际关系。\n\n⚠️ 注意：稳定虽好，也别忘了适时起身活动，保持身体微循环畅通。\n\n🎵 音乐方向：节奏稳健的钢琴或吉他独奏，与你的平稳节奏呼应。',
    musicDescs: ['钢琴独奏 / 吉他轻弹', '温暖民谣 / 轻缓后摇', '室内弦乐 / 巴洛克', '轻柔爵士 / 沙发音乐'],
    advice: '适合处理需要耐心的深度工作，上午效率较高。午后适合交流沟通。环境方面保持温暖舒适的光线，可摆放小型绿植增添生机。音乐推荐节奏稳健的钢琴或吉他独奏。'
  },
  '沉静': {
    desc: '今天呈现沉静型特质，适合内省与深度思考。',
    detail: '你的能量偏内收，对外界的刺激较为敏感，更倾向于独处和安静的环境。这是适合沉淀和深度工作的好时机，但也需注意不要过度内耗。\n\n📌 行动建议：以温和节奏推进事务，避免安排过多社交活动。注意适当起身活动、补充水分。环境方面保持柔和间接照明，避免强光直射造成不适。\n\n⚠️ 注意：长时间的独处和内省可能让情绪下沉，傍晚建议出门短暂散步换气。\n\n🎵 音乐方向：低频环境音和舒缓弦乐，营造安全包容的声学空间。',
    musicDescs: ['环境低音 / 舒缓弦乐', '雨声白噪 / 冥想音乐', '西藏颂钵 / 深度放松', '低沉大提琴 / 氛围电子'],
    advice: '以温和节奏推进事务，避免安排过多社交。注意适当起身活动、补充水分。环境方面保持柔和间接照明。音乐推荐低频环境音和舒缓弦乐。'
  },
  '清朗': {
    desc: '今天呈现清朗型特质，思维清晰敏锐，适合分析与决策。',
    detail: '你的认知清晰度今天处于较高水平，逻辑思维能力强，善于发现问题的本质。这是做决策、分析和规划的黄金时机，但也要注意不要过于苛刻或冷漠。\n\n📌 行动建议：上午思路最为清晰，适合处理需要逻辑分析的任务。傍晚时段留给放松和充电，避免把工作压力带入晚间。\n\n⚠️ 注意：清朗型状态下可能忽略情感层面的需求，适当关注身边人的感受。\n\n🎵 音乐方向：结构清晰的钢琴独奏或金属音色轻音乐，与你的理性节奏呼应。',
    musicDescs: ['钢琴独奏 / 金属音色轻音乐', '水晶钵 / 极简电子', '玻璃竖琴 / 空灵人声', '结构清晰的室内乐'],
    advice: '适合处理需要逻辑分析的任务，上午思路最为清晰。傍晚适合放松充电。环境方面保持空间有序、线条简洁。音乐推荐结构清晰的钢琴独奏或金属音色轻音乐。'
  }
}

// ====== 工具 ======
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }

// 根据每日状态构建图片生成提示词
function buildImagePrompt(derivedState) {
  var primary = derivedState.primary || '稳定'
  var desc = derivedState.desc || ''
  var fortune = derivedState.fortune || ''
  var detail = derivedState.detail || ''
  var today = getTodayStr()

  // 视觉风格映射
  var visualMap = {
    '舒展': {
      palette: 'soft sage green and warm cream gradients, fresh spring atmosphere',
      bg: 'flowing organic curves, abstract leaf silhouettes, gentle upward sweeping lines, morning dew light particles',
      mood: 'fresh, uplifting, full of vitality and new beginnings'
    },
    '活跃': {
      palette: 'vibrant warm amber and soft coral gradients, dynamic sunrise energy',
      bg: 'radial burst geometric lights, energetic upward motion lines, sparkling particles, kinetic abstract shapes',
      mood: 'dynamic, passionate, bursting with energy and momentum'
    },
    '稳定': {
      palette: 'warm earth tones with gold and ivory accents, grounded and peaceful',
      bg: 'structured balanced grid patterns, solid geometric blocks, warm ambient glow, concentric circles',
      mood: 'calm, grounded, steady and reassuring'
    },
    '沉静': {
      palette: 'deep indigo blue and soft lavender gradients, quiet night atmosphere',
      bg: 'elegant flowing wave patterns, fluid light halos, subtle star-like sparkles, gentle rippling curves',
      mood: 'serene, introspective, deep calm with subtle depth'
    },
    '清朗': {
      palette: 'crisp silver white and pale icy blue gradients, clear crystalline light',
      bg: 'clean minimal geometric lines, crystalline prism refractions, precise grid intersections, airy open space',
      mood: 'clear, sharp, lucid and refined'
    }
  }

  var vis = visualMap[primary] || visualMap['稳定']

  // 从 detail 中提取关键视觉意象（取前80字作为氛围参考）
  var detailHint = detail ? detail.substring(0, 80) : ''

  return [
    'A beautiful square poster for a daily wellness check-in, 1:1 ratio, vertical orientation.',
    'Color palette: ' + vis.palette + '.',
    'Background design: ' + vis.bg + '.',
    'Overall mood: ' + vis.mood + '.',
    'At the top in elegant small typography: the date "' + today + '".',
    'Center stage, displayed prominently in large artistic Chinese typography, the quote: "' + fortune + '".',
    'Below the quote, a subtle descriptive line: "' + desc + '".',
    'Visual atmosphere inspiration: ' + detailHint + '.',
    'The composition should have generous white space, breathing room, clean modern aesthetic.',
    'No crowded elements, minimalist luxury style, soft atmospheric lighting.',
    'The overall feeling should be like a premium wellness app share card.',
    'No English text except the date. All other text in Chinese.'
  ].join(' ')
}

function getTodayStr() {
  const now = new Date()
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
}

function getTimePeriod() {
  const h = new Date().getHours()
  if (h < 6) return '深夜'
  if (h < 9) return '早上'
  if (h < 12) return '上午'
  if (h < 14) return '中午'
  if (h < 18) return '下午'
  if (h < 22) return '傍晚'
  return '深夜'
}

Page({
  data: {
    themeClass: '',
    // AI 生成的问候语和问题
    aiGreeting: '',
    aiQuestions: null,
    aiLoading: false,

    // 今日题目（AI 生成或 fallback）
    binaryQ: null,
    multiQ: null,

    // 答案
    checkinData: { binary: '', multi: '' },
    allAnswered: false,
    checkedIn: false,
    binaryFeedback: '',
    multiFeedback: '',

    // AI 综合分析结果
    derivedState: null,
    statusExpanded: false,
    aiAnalysisLoading: false,

    // 音乐
    musicMode: 'listen',
    showCreatePanel: false,
    audioType: 'full',
    recommendedTracks: [],
    currentTrackIndex: 0,

    // 创作模式
    createTempo: 'mid',
    createStyle: 'nature',
    createBgmStyle: 'ambient',
    createNarration: '',
    createNarrationType: 'zen',
    narrationTypes: BGM_NARRATION,

    // 本地创作面板
    createPrompt: '',
    createInstrumental: true,
    createSubmitting: false,
    createResult: null,
    createError: '',

    todayDate: '',

    // 分享图生成
    shareImageLoading: false,
    shareImageUrl: '',
    shareImageError: ''
  },

  onUnload() {
    if (this._unsubAudio) this._unsubAudio()
    AudioPlayer.stop()
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    var that = this
    // 订阅 AudioPlayer 事件，同步播放索引
    this._unsubAudio = AudioPlayer.subscribe(function (event, data) {
      if (event === 'indexchange') {
        var pl = AudioPlayer.getPlaylist()
        if (pl.index !== that.data.currentTrackIndex) {
          that.setData({ currentTrackIndex: pl.index })
        }
      }
    })

    const today = getTodayStr()
    const cd = app.globalData.checkin

    if (cd.done && cd.date === today) {
      this.setData({
        checkedIn: true,
        todayDate: today,
        binaryQ: cd.binaryQ || null,
        multiQ: cd.multiQ || null,
        checkinData: cd.answers || { binary: '', multi: '' }
      })
      // 恢复已存储的分析结果
      if (cd.derivedState) {
        this.setData({ derivedState: cd.derivedState })
        // 优先恢复缓存的歌单，避免重复搜索曲库
        if (cd.recommendedTracks && cd.recommendedTracks.length > 0) {
          this.setData({
            recommendedTracks: cd.recommendedTracks,
            currentTrackIndex: cd.currentTrackIndex || 0
          })
        } else {
          this.matchTracks(cd.derivedState.primary, cd.derivedState.musicTags, cd.derivedState.musicDesc)
        }
      }
    } else {
      this.setData({ todayDate: today })
      // 优先尝试 AI 生成问候与问题
      this.fetchAIGreeting()
    }
  },

  // ====== AI 生成每日问候与问题 ======
  async fetchAIGreeting() {
    this.setData({ aiLoading: true })

    // 安全超时：8 秒后无论 AI 是否返回，强制走 fallback
    var that = this
    var safetyTimer = setTimeout(function () {
      if (that.data.aiLoading) {
        console.warn('AI问候超时，使用本地题库')
        that.setData({
          aiGreeting: '早上好，今天感觉如何？',
          aiQuestions: null,
          binaryQ: pick(BINARY_POOL),
          multiQ: pick(MULTI_POOL),
          aiLoading: false
        })
      }
    }, 8000)

    const pf = app.globalData.profile
    const ws = app.globalData.workspace
    const now = new Date()

    const userContent = [
      'current_date：' + getTodayStr(),
      'current_time：' + getTimePeriod(),
      'user_name：' + (pf.name || '未设置'),
      'user_profile：' + (pf.birthday ? '生日' + pf.birthday + '，' : '') + (pf.gender || '') + (pf.birthplace ? '，出生地' + pf.birthplace : ''),
      'user_workspace：' + (ws.placeType || '未设置') + (ws.direction ? '，朝向' + ws.direction : ''),
      '请生成今日问候语和两个问题。'
    ].join('\n')

    try {
      const systemPrompt = AI.getSystemPrompt('每日问候')
      const result = await AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 0.8, maxTokens: 512, timeout: 15000 })

      if (result && result.greeting && result.questions && result.questions.length >= 2) {
        clearTimeout(safetyTimer)
        const q1 = result.questions[0]
        const q2 = result.questions[1]
        this.setData({
          aiGreeting: result.greeting,
          aiQuestions: result.questions,
          binaryQ: { id: 'ai_b', text: q1.text, options: q1.options, map: {} },
          multiQ: { id: 'ai_m', text: q2.text, options: q2.options, map: {} },
          aiLoading: false
        })
        return
      }
    } catch (err) {
      console.warn('AI问候生成失败，使用本地题库:', err.message || err)
    }

    // Fallback：本地题库
    clearTimeout(safetyTimer)
    this.setData({
      aiGreeting: '早上好，今天感觉如何？',
      aiQuestions: null,
      binaryQ: pick(BINARY_POOL),
      multiQ: pick(MULTI_POOL),
      aiLoading: false
    })
  },

  // ====== 答题 ======
  onBinaryTap(e) {
    if (this.data.checkedIn) return
    const opt = e.currentTarget.dataset.opt
    this.setData({ 'checkinData.binary': opt, binaryFeedback: '收到，「' + opt + '」' })
    this.checkAllAnswered()
  },

  onMultiTap(e) {
    if (this.data.checkedIn) return
    const opt = e.currentTarget.dataset.opt
    this.setData({ 'checkinData.multi': opt, multiFeedback: '理解了 ✨' })
    this.checkAllAnswered()
  },

  checkAllAnswered() {
    const { binary, multi } = this.data.checkinData
    if (binary && multi) this.setData({ allAnswered: true })
  },

  // ====== 打卡（先显示加载，等待 AI 分析完成后展示结果） ======
  onCheckin() {
    if (this.data.checkedIn) return
    if (!this.data.allAnswered) {
      wx.showToast({ title: '两个问题都回答一下就好~', icon: 'none' })
      return
    }

    const today = getTodayStr()
    const { binaryQ, multiQ, checkinData } = this.data

    // 保存基本打卡数据（不含分析结果）
    app.saveCheckin({
      done: true,
      date: today,
      answers: checkinData,
      binaryQ: binaryQ,
      multiQ: multiQ
    })

    // 显示全屏加载遮罩，阻塞页面
    this.setData({ aiAnalysisLoading: true })

    // 调用 AI 综合分析
    this.fetchAIAnalysis(checkinData, binaryQ, multiQ)
  },

  // ====== AI 综合分析（基于位置+个人+问答） ======
  async fetchAIAnalysis(answers, binaryQ, multiQ) {
    const pf = app.globalData.profile
    const ws = app.globalData.workspace

    const userContent = [
      'current_date：' + getTodayStr(),
      'user_profile：',
      '  姓名：' + (pf.name || '未知'),
      '  出生日期：' + (pf.birthday || '未知'),
      '  性别：' + (pf.gender || '未知'),
      '  出生地：' + (pf.birthplace || '未知'),
      'user_workspace：',
      '  朝向：' + (ws.direction || '未知'),
      '  空间类型：' + (ws.placeType || '未知'),
      '  空间描述：' + (ws.placeDesc || '无'),
      '  照片：' + (ws.photoPath ? '已上传' : '未上传'),
      'user_answers：',
      '  问题1（' + (binaryQ ? binaryQ.text : '') + '）：' + (answers.binary || ''),
      '  问题2（' + (multiQ ? multiQ.text : '') + '）：' + (answers.multi || ''),
      '请综合以上信息进行每日状态分析。'
    ].join('\n')

    try {
      const systemPrompt = AI.getSystemPrompt('每日分析')
      const result = await AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 0.7, maxTokens: 1024, timeout: 30000 })

      if (result && result.primary) {
        const derivedState = {
          primary: result.primary || '稳定',
          desc: result.desc || '',
          detail: result.detail || '',
          advice: result.advice || '',
          musicDesc: result.musicDesc || '',
          musicTags: result.musicTags || [],
          fortune: result.fortune || pick(FORTUNE_POOL),
          isAI: true
        }

        this.setData({ derivedState, checkedIn: true, statusExpanded: true, aiAnalysisLoading: false })
        this.matchTracks(derivedState.primary, result.musicTags, result.musicDesc)

        // 持久化分析结果
        const cd = app.globalData.checkin
        cd.derivedState = derivedState
        app.saveCheckin(cd)
        return
      }
    } catch (err) {
      console.warn('AI分析失败，使用本地推导:', err.message || err)
    }

    // Fallback：本地推导
    this.localDerive(answers, binaryQ, multiQ)
    this.setData({ checkedIn: true, statusExpanded: true, aiAnalysisLoading: false })
  },

  // ====== 本地推导（fallback） ======
  localDerive(answers, binaryQ, multiQ) {
    let primaryTally = {}, subTally = {}
    let count = 0

    if (answers.binary && binaryQ && binaryQ.map && binaryQ.map[answers.binary]) {
      const p = binaryQ.map[answers.binary]
      primaryTally[p.e] = (primaryTally[p.e] || 0) + 1
      subTally[p.sub] = (subTally[p.sub] || 0) + 1
      count++
    }
    if (answers.multi && multiQ && multiQ.map && multiQ.map[answers.multi]) {
      const p = multiQ.map[answers.multi]
      primaryTally[p.e] = (primaryTally[p.e] || 0) + 1.2
      subTally[p.sub] = (subTally[p.sub] || 0) + 1
      count++
    }

    if (count === 0) return

    const primary = Object.entries(primaryTally).sort((a, b) => b[1] - a[1])[0][0]
    const sub = Object.entries(subTally).sort((a, b) => b[1] - a[1])[0][0]
    const state = STATE_MAP[primary] || STATE_MAP['稳定']

    const musicTags = MOOD_TAG_MAP[primary] || ['自然', '柔和']
    const derivedState = {
      primary,
      sub,
      desc: state.desc,
      detail: state.detail,
      advice: state.advice,
      musicDesc: state.musicDescs ? state.musicDescs[0] : '',
      musicTags: musicTags,
      fortune: pick(FORTUNE_POOL),
      isAI: false
    }

    this.setData({ derivedState })
    this.matchTracks(primary, musicTags, derivedState.musicDesc)

    const cd = app.globalData.checkin
    cd.derivedState = derivedState
    app.saveCheckin(cd)
  },

  // ====== 恢复已打卡状态（onLoad 时） ======
  deriveAndShow(answers, binaryQ, multiQ) {
    const cd = app.globalData.checkin
    if (cd.derivedState && cd.derivedState.isAI) {
      this.setData({ derivedState: cd.derivedState })
      this.matchTracks(cd.derivedState.primary, cd.derivedState.musicTags, cd.derivedState.musicDesc)
    } else {
      this.localDerive(answers, binaryQ, multiQ)
    }
  },

  // ====== 匹配音乐曲库（优先搜索 API，fallback 本地曲库） ======
  async matchTracks(primary, aiTags, musicDesc) {
    const targetTags = aiTags || MOOD_TAG_MAP[primary] || ['自然', '柔和']

    // 优先尝试音乐搜索 API
    try {
      const searchResult = await MusicSearch.searchForMood({
        musicDesc: musicDesc || (this.data.derivedState && this.data.derivedState.musicDesc) || '',
        musicTags: targetTags,
        primary: primary,
        topk: 10
      })
      if (searchResult && searchResult.length > 0) {
        this.setData({ recommendedTracks: searchResult, currentTrackIndex: 0 })
        this.cacheTracks(searchResult)
        return
      }
    } catch (e) {
      console.warn('音乐搜索API不可用，使用本地曲库:', e.message || e)
    }

    // Fallback：本地曲库匹配
    const scored = MUSIC_LIBRARY.map(t => {
      let score = 0
      for (const tag of targetTags) {
        if (t.tags.includes(tag)) score += 2
        if (t.mood.includes(tag)) score += 1
      }
      return { ...t, score }
    })
    scored.sort((a, b) => b.score - a.score)
    const tracks = scored.slice(0, 10)
    this.setData({ recommendedTracks: tracks, currentTrackIndex: 0 })
    this.cacheTracks(tracks)
  },

  // 缓存歌单到 checkin 数据，避免页面切换后重复搜索
  cacheTracks(tracks) {
    var cd = app.globalData.checkin
    cd.recommendedTracks = tracks
    cd.currentTrackIndex = 0
    app.saveCheckin(cd)
  },

  // ====== 音乐控制 ======
  onPlayTrack(e) {
    var idx = e.currentTarget.dataset.index
    if (idx === this.data.currentTrackIndex) {
      AudioPlayer.toggle()
      return
    }
    this.setData({ currentTrackIndex: idx })
    AudioPlayer.playPlaylist(this.data.recommendedTracks, idx)
    AudioPlayer.play()
  },

  onPlayPause() { AudioPlayer.toggle() },

  onPrevTrack() {
    AudioPlayer.playPrev()
    const pl = AudioPlayer.getPlaylist()
    this.setData({ currentTrackIndex: pl.index })
  },

  onNextTrack() {
    AudioPlayer.playNext()
    const pl = AudioPlayer.getPlaylist()
    this.setData({ currentTrackIndex: pl.index })
  },

  // ====== 生成分享图 ======
  async onShareImage() {
    if (this.data.shareImageLoading) return

    const { derivedState } = this.data
    if (!derivedState) {
      wx.showToast({ title: '请先完成打卡', icon: 'none' })
      return
    }

    // 显示加载状态
    this.setData({ shareImageLoading: true, shareImageError: '', statusExpanded: true })

    wx.showLoading({ title: 'AI 绘图中...\n约需1-2分钟，先听听音乐吧', mask: true })

    var prompt = buildImagePrompt(derivedState)

    try {
      var results = await AI.generateImage(prompt, {
        size: '1024x1024',
        quality: 'high',
        response_format: 'url',
        timeout: 180000
      })

      wx.hideLoading()

      if (results && results.length > 0 && results[0].url) {
        var imageUrl = results[0].url
        this.setData({ shareImageLoading: false, shareImageUrl: imageUrl })
        wx.showToast({ title: '图片已生成，可保存到相册', icon: 'success' })
      } else {
        throw new Error('未获取到图片 URL')
      }
    } catch (err) {
      wx.hideLoading()
      console.warn('图片生成失败:', err.message || err)
      this.setData({
        shareImageLoading: false,
        shareImageError: err.message || '生成失败，请稍后重试'
      })
      wx.showToast({ title: '图片生成失败，可稍后重试', icon: 'none' })
    }
  },

  // 预览大图
  onPreviewShareImage() {
    if (!this.data.shareImageUrl) return
    wx.previewImage({
      urls: [this.data.shareImageUrl],
      current: this.data.shareImageUrl
    })
  },

  // 保存图片到本地相册
  onSaveShareImage() {
    var that = this
    var imageUrl = this.data.shareImageUrl
    if (!imageUrl) return

    wx.showLoading({ title: '下载中...' })

    // 先下载到本地临时文件
    wx.downloadFile({
      url: imageUrl,
      timeout: 30000,
      success: function (res) {
        if (res.statusCode === 200) {
          // 保存到相册
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: function () {
              wx.hideLoading()
              wx.showToast({ title: '已保存到相册', icon: 'success' })
            },
            fail: function (err) {
              wx.hideLoading()
              // 权限被拒，引导用户授权
              if (err.errMsg && err.errMsg.indexOf('auth deny') !== -1) {
                wx.showModal({
                  title: '需要授权',
                  content: '请允许保存图片到相册',
                  confirmText: '去设置',
                  success: function (modalRes) {
                    if (modalRes.confirm) {
                      wx.openSetting()
                    }
                  }
                })
              } else {
                wx.showToast({ title: '保存失败', icon: 'none' })
              }
            }
          })
        } else {
          wx.hideLoading()
          wx.showToast({ title: '下载失败，请重试', icon: 'none' })
        }
      },
      fail: function () {
        wx.hideLoading()
        wx.showToast({ title: '下载失败，请检查网络', icon: 'none' })
      }
    })
  },

  onToggleStatus() {
    this.setData({ statusExpanded: !this.data.statusExpanded })
  },

  onRedo() {
    AudioPlayer.stop()
    this.setData({
      checkedIn: false, statusExpanded: false,
      checkinData: { binary: '', multi: '' }, allAnswered: false,
      binaryFeedback: '', multiFeedback: '',
      derivedState: null, recommendedTracks: [], currentTrackIndex: 0,
      aiAnalysisLoading: false, shareImageUrl: '', shareImageError: ''
    })
    app.saveCheckin({ done: false, date: '', answers: {}, binaryQ: null, multiQ: null, recommendedTracks: null })
    // 重新获取 AI 问候/问题
    this.fetchAIGreeting()
  },

  // ====== AI 生成音乐风格变体 ======
  async fetchMusicVariation(derivedState) {
    var primary = derivedState.primary || '稳定'
    var currentDesc = derivedState.musicDesc || ''
    var currentTags = (derivedState.musicTags || []).join('、')

    var userContent = [
      '当前音乐风格：' + currentDesc,
      '当前搜索标签：' + currentTags,
      '主导能量状态：' + primary + '型',
      '请给出一个不同的音乐推荐方向（场景和风格都要有变化），用于搜索音乐库。',
      '换一种完全不同的氛围，比如：上一轮是清晨主题，这次换夜晚或午后；上一轮是钢琴，这次换电子或管弦。'
    ].join('\n')

    var systemPrompt = '# Role\n你是音乐风格变体生成器。根据当前音乐风格，给出一个不同的推荐方向。\n\n# Rules\n- musicDesc 格式：「场景·风格」（如：夜色都市·电子轻节奏 / 午后暖阳·吉他民谣）\n- musicTags 是3-5个具体音乐搜索关键词\n- 必须与当前风格有明显差异\n\n# Output Format\n{ "musicDesc": "...", "musicTags": ["...", "..."] }'

    try {
      var result = await AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 1.0, maxTokens: 256, timeout: 15000 })
      if (result && result.musicDesc) {
        return { musicDesc: result.musicDesc, musicTags: result.musicTags || [] }
      }
    } catch (e) {
      console.warn('fetchMusicVariation 失败:', e.message || e)
    }
    return null
  },

  // ====== AI 生成具体歌名建议 ======
  async fetchSongSuggestions(derivedState) {
    var primary = derivedState.primary || '稳定'
    var musicDesc = derivedState.musicDesc || ''

    var userContent = [
      '音乐氛围：' + musicDesc,
      '能量状态：' + primary + '型',
      '请推荐5-10首适合的中文纯音乐或轻音乐曲名，每首一行，只要曲名不要其他内容。',
      '注意：这些曲名将用于在音乐库中搜索，请使用常见曲名。'
    ].join('\n')

    var systemPrompt = '你是音乐推荐专家。根据音乐氛围和能量状态，推荐5-10首适合的纯音乐或轻音乐曲名（中文优先）。每行一个曲名，不要编号、不要解释。只输出曲名列表。'

    try {
      var resp = await AI.chat(systemPrompt, userContent, { temperature: 0.9, maxTokens: 512, timeout: 20000 })
      if (resp && resp.text) {
        // 解析：每行一个歌名
        var lines = resp.text.split(/[\n\r]+/)
        var names = []
        for (var i = 0; i < lines.length; i++) {
          var name = lines[i].replace(/^[\d\.\-\s、，]+/, '').trim()
          if (name && name.length >= 2 && name.length <= 30) {
            names.push(name)
          }
        }
        return names.slice(0, 10)
      }
    } catch (e) {
      console.warn('fetchSongSuggestions 失败:', e.message || e)
    }
    return null
  },

  async onRefreshPlaylist() {
    const { derivedState } = this.data
    if (!derivedState) return
    const primary = derivedState.primary
    AudioPlayer.stop()

    // 步骤1：AI 生成新的音乐风格变体
    wx.showLoading({ title: 'AI 正在搭配新风格...' })
    try {
      const variation = await this.fetchMusicVariation(derivedState)
      if (variation) {
        this.setData({
          'derivedState.musicDesc': variation.musicDesc,
          'derivedState.musicTags': variation.musicTags
        })
        derivedState.musicDesc = variation.musicDesc
        derivedState.musicTags = variation.musicTags
      }
    } catch (e) {
      console.warn('AI风格生成失败，使用现有风格:', e.message || e)
    }

    const targetTags = derivedState.musicTags || MOOD_TAG_MAP[primary] || ['自然', '柔和']

    // 步骤2：搜索音乐 API
    wx.showLoading({ title: '搜索曲库中...' })
    var searchResult = null
    try {
      searchResult = await MusicSearch.searchForMood({
        musicDesc: derivedState.musicDesc || '',
        musicTags: targetTags,
        primary: primary,
        topk: 10
      })
    } catch (e) {
      console.warn('音乐搜索失败:', e.message || e)
    }

    // 步骤3：曲库无结果 → AI 生成具体歌名再搜
    if (!searchResult || searchResult.length === 0) {
      try {
        const songNames = await this.fetchSongSuggestions(derivedState)
        if (songNames && songNames.length > 0) {
          for (var i = 0; i < songNames.length; i++) {
            try {
              var tracks = await MusicSearch.search(songNames[i], 3)
              if (tracks && tracks.length > 0) {
                if (!searchResult) searchResult = []
                for (var j = 0; j < tracks.length; j++) {
                  searchResult.push(tracks[j])
                }
                if (searchResult.length >= 8) break
              }
            } catch (e2) { /* 单个搜索失败继续 */ }
          }
        }
      } catch (e) {
        console.warn('AI歌名生成失败:', e.message || e)
      }
    }

    wx.hideLoading()

    if (searchResult && searchResult.length > 0) {
      // 去重
      var seen = {}
      var deduped = []
      for (var k = 0; k < searchResult.length; k++) {
        var t = searchResult[k]
        var key = t.id || t.title
        if (!seen[key]) {
          seen[key] = true
          deduped.push(t)
        }
      }
      var finalTracks = deduped.slice(0, 10)
      this.setData({ recommendedTracks: finalTracks, currentTrackIndex: 0 })
      this.cacheTracks(finalTracks)
      return
    }

    // 步骤4：最终 fallback —— 本地曲库随机排序
    const scored = MUSIC_LIBRARY.map(t => {
      let score = Math.random() * 3
      for (const tag of targetTags) {
        if (t.tags.includes(tag)) score += 2
        if (t.mood.includes(tag)) score += 1
      }
      return { ...t, score }
    })
    scored.sort((a, b) => b.score - a.score)
    var localTracks = scored.slice(0, 10)
    this.setData({ recommendedTracks: localTracks, currentTrackIndex: 0 })
    this.cacheTracks(localTracks)
  },

  onGoCreateMusic() {
    // 检查 AI 是否可用
    var cfg = app.globalData.apiConfig
    var hasAI = cfg && cfg.apis && cfg.apis.length > 0
    if (hasAI) {
      // AI 可用 → 跳转聊天页，自动发送"我要创作音乐"
      app.globalData.currentSessionId = ''
      wx.setStorageSync('aifs_current_session', '')
      app.globalData.pendingChatAction = {
        role: 'music',
        autoSend: '我要创作音乐'
      }
      wx.redirectTo({ url: '/pages/chat/chat' })
    } else {
      // AI 不可用 → 显示本地创作面板
      this.setData({ showCreatePanel: true })
    }
  },

  // 关闭创作面板
  onCloseCreatePanel() {
    this.setData({ showCreatePanel: false })
  },

  // 本地创作面板 → 调用 Suno API 生成音乐
  async onCreateMusicSubmit() {
    var that = this
    var prompt = (this.data.createPrompt || '').trim()
    if (!prompt) {
      wx.showToast({ title: '请输入音乐描述', icon: 'none' })
      return
    }

    this.setData({ createSubmitting: true, createResult: null, createError: '' })

    try {
      var result = await AI.generateMusic(prompt, {
        instrumental: this.data.createInstrumental || false
      })
      this.setData({
        createSubmitting: false,
        createResult: result,
        createError: ''
      })
      wx.showToast({ title: '音乐生成任务已提交', icon: 'success' })
    } catch (err) {
      this.setData({
        createSubmitting: false,
        createResult: null,
        createError: err.message || '生成失败'
      })
    }
  },

  // 创作面板输入变更
  onCreatePromptInput(e) {
    this.setData({ createPrompt: e.detail.value })
  },

  // 切换纯音乐/人声
  onToggleInstrumental() {
    this.setData({ createInstrumental: !this.data.createInstrumental })
  },

  onGoRecent() {
    wx.navigateTo({ url: '/pages/recent/recent' })
  },

  noop() {}
})

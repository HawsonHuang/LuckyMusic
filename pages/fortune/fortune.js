const app = getApp()
const AI = require('../../utils/ai-service')
const AudioPlayer = require('../../utils/audio-player')
const MusicSearch = require('../../utils/music-search')
const { generateFortuneFallback } = require('../../utils/analysis-schemas')

Page({
  data: {
    themeClass: '',
    wsStatus: 'red',
    wsStatusText: '未填写',
    wsOverview: '',
    wsAnalysis: '',
    wsSuggestions: [],
    wsMusic: [],
    pfStatus: 'red',
    pfStatusText: '未填写',
    pfOverview: '',
    pfAnalysis: '',
    pfSuggestions: [],
    pfMusic: [],
    // 综合 AI 分析
    combinedReady: false,
    combinedLoading: false,
    combinedResult: null
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    this.refreshAll()
  },

  onShow() {
    this.refreshAll()
  },

  refreshAll() {
    const ws = app.globalData.workspace
    const pf = app.globalData.profile

    const hasPhoto = !!ws.photoPath
    const hasDirection = !!ws.direction
    const hasPlaceType = !!ws.placeType
    const wsCount = [hasPhoto, hasDirection, hasPlaceType].filter(Boolean).length
    let wsStatus, wsStatusText
    if (wsCount === 0) { wsStatus = 'red'; wsStatusText = '未填写' }
    else if (wsCount === 3) { wsStatus = 'green'; wsStatusText = '已完善' }
    else { wsStatus = 'yellow'; wsStatusText = '待完善' }

    const hasName = !!pf.name
    const hasGender = !!pf.gender
    let pfStatus, pfStatusText
    if (!hasName) { pfStatus = 'red'; pfStatusText = '未填写' }
    else if (hasName && hasGender) { pfStatus = 'green'; pfStatusText = '已完善' }
    else { pfStatus = 'yellow'; pfStatusText = '待完善' }

    const combinedReady = wsStatus === 'green' && pfStatus === 'green'

    // 读取 AI 分析结果，按接口格式组织
    const wsResult = app.globalData.workspaceAnalysis
    const pfResult = app.globalData.profileAnalysis

    const wsData = this.formatWorkspace(ws, wsResult)
    const pfData = this.formatProfile(pf, pfResult)

    this.setData({
      wsStatus, wsStatusText,
      wsOverview: wsData.overview,
      wsAnalysis: wsData.analysis,
      wsSuggestions: wsData.suggestions,
      wsMusic: wsData.musicRecommendations,
      pfStatus, pfStatusText,
      pfOverview: pfData.overview,
      pfAnalysis: pfData.analysis,
      pfSuggestions: pfData.suggestions,
      pfMusic: pfData.musicRecommendations,
      combinedReady,
      combinedResult: app.globalData.fortuneAnalysis || null
    })
  },

  // 将空间数据 + AI结果 格式化为接口格式
  formatWorkspace(ws, ai) {
    const hasPhoto = !!ws.photoPath
    const hasDirection = !!ws.direction
    const hasPlaceType = !!ws.placeType

    // 无任何数据
    if (!hasPhoto && !hasDirection && !hasPlaceType) {
      return {
        overview: '尚未设置位置信息',
        analysis: '点击左上角「编辑」录入空间环境数据后，可获取基于朝向、采光与空间布局的个性化分析建议。',
        suggestions: [],
        musicRecommendations: []
      }
    }

    // 有 AI 结果则优先使用
    if (ai && ai.overview) {
      return {
        overview: ai.overview || '',
        analysis: ai.analysis || ai.energy || '',
        suggestions: ai.suggestions || [],
        musicRecommendations: ai.musicRecommendations || []
      }
    }

    // 无 AI 结果，用本地数据拼装
    const dirNames = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北']
    const dirDeg = parseFloat(ws.direction) || 0
    const dirName = ws.direction ? dirNames[Math.round(dirDeg / 45) % 8] : '未知'

    let overview = ws.placeType || '工作空间'
    if (ws.direction) overview += ' · 朝向' + dirName
    if (hasPhoto) overview += ' · 已拍照'

    let analysis = ''
    if (hasDirection) analysis += '当前记录朝向为 ' + ws.direction + '（' + dirName + '）。建议保持该方位整洁开阔，有利于空间流通感和自然采光。\n\n'
    if (hasPlaceType) {
      const tips = {
        '办公室': '办公环境建议保持桌面左侧整洁，利用自然光线安排工作位。',
        '家里': '居家空间以舒适自然为主，东南方位适合布置休闲区域。',
        '学校': '学习空间建议采光充足，桌面正前方留白有助于思维清晰。',
        '卧室': '卧室注重安静与光线控制，床位避免正对门窗。',
        '书房': '书房建议利用自然光线，阅读区面向开阔方向。'
      }
      analysis += tips[ws.placeType] || (ws.placeType + '空间建议保持通风良好、光线适宜。')
    }
    if (ws.placeDesc) analysis += '\n\n备注：' + ws.placeDesc

    let suggestions = []
    if (hasDirection) suggestions.push({ title: '保持方位整洁', detail: dirName + '方位保持开阔整洁，避免堆放杂物', priority: '中' })
    if (hasPlaceType) suggestions.push({ title: '优化空间布局', detail: '根据' + ws.placeType + '特性调整布局，保持通风和光线充足', priority: '中' })
    if (!hasPhoto) suggestions.push({ title: '补充空间照片', detail: '上传照片可获得更精准的空间分析', priority: '高' })

    return { overview, analysis, suggestions, musicRecommendations: [] }
  },

  // 将个人数据 + AI结果 格式化为接口格式
  formatProfile(pf, ai) {
    if (!pf.name) {
      return {
        overview: '尚未填写个人档案',
        analysis: '点击左上角「编辑」录入基本信息后，可获取基于个人特质的环境匹配与音乐推荐分析。',
        suggestions: [],
        musicRecommendations: []
      }
    }

    // 有 AI 结果则优先使用
    if (ai && ai.overview) {
      return {
        overview: ai.overview || '',
        analysis: ai.analysis || (ai.personality || '') + '\n\n' + (ai.currentFortune || ''),
        suggestions: ai.suggestions || this.buildProfileSuggestions(pf, ai),
        musicRecommendations: ai.musicRecommendations || ai.musicMatch || []
      }
    }

    // 无 AI 结果，用本地数据拼装
    let overview = pf.name
    if (pf.gender) overview += ' · ' + pf.gender
    if (pf.birthday) overview += ' · ' + pf.birthday

    let analysis = pf.name + '，根据你提供的信息，个人特质偏向沉稳内敛型，注重环境秩序感与舒适度。'
    if (pf.birthday) {
      const m = parseInt(pf.birthday.split('-')[1]) || 4
      const season = m >= 3 && m <= 5 ? '春季' : m >= 6 && m <= 8 ? '夏季' : m >= 9 && m <= 11 ? '秋季' : '冬季'
      const element = season === '春季' ? '绿色/木质' : season === '夏季' ? '暖色/明亮' : season === '秋季' ? '白色/金属' : '蓝色/深色'
      analysis += '\n\n出生日期 ' + pf.birthday + ' 对应' + season + '，建议多接触' + element + '色调的环境元素。'
    }
    if (pf.gender) {
      analysis += '\n\n' + (pf.gender === '女' ? '环境方面建议注重柔和光线与自然材质，暖色调灯光配合绿植营造舒适氛围。' : '环境方面建议保持空间明亮通透，适当加入金属或玻璃材质元素。')
    }

    let suggestions = []
    if (pf.birthday) suggestions.push({ title: '顺应季节调频', detail: '根据出生季节调整生活节奏和色彩偏好', priority: '中' })
    if (pf.gender) suggestions.push({ title: '个性化空间', detail: '根据个人特质优化环境布局和光线', priority: '中' })
    suggestions.push({ title: '音乐疗愈', detail: '推荐节奏平稳、旋律清晰的类型，如自然音景、轻钢琴独奏、古典弦乐等', priority: '中' })

    return { overview, analysis, suggestions, musicRecommendations: [] }
  },

  buildProfileSuggestions(pf, ai) {
    const suggs = []
    if (ai.seasonAdvice) {
      suggs.push({ title: '季节调频', detail: ai.seasonAdvice.season + '季·五行' + ai.seasonAdvice.element + '｜推荐色彩：' + ai.seasonAdvice.colors + '｜适合活动：' + ai.seasonAdvice.activities, priority: '中' })
    }
    if (ai.healthTips) {
      if (ai.healthTips.sleep) suggs.push({ title: '睡眠', detail: ai.healthTips.sleep, priority: '中' })
      if (ai.healthTips.diet) suggs.push({ title: '饮食', detail: ai.healthTips.diet, priority: '中' })
      if (ai.healthTips.exercise) suggs.push({ title: '运动', detail: ai.healthTips.exercise, priority: '低' })
    }
    return suggs
  },

  // ====== 综合 AI 分析 ======
  onCombinedAnalysis() {
    if (this.data.combinedLoading) return

    const ws = app.globalData.workspace
    const pf = app.globalData.profile
    const direction = ws.direction || ''
    const directionDeg = parseFloat(direction) || 0
    const dirNames = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北']
    const dirName = direction ? dirNames[Math.round(directionDeg / 45) % 8] : '未知'

    const userContent = [
      '请结合以下空间和个人的信息进行综合分析：',
      '【空间信息】',
      '朝向：' + (direction || '未知') + ' (' + dirName + ')',
      '地点类型：' + (ws.placeType || '未填写'),
      '地点描述：' + (ws.placeDesc || '无'),
      '照片：' + (ws.photoPath ? '已上传' : '未上传'),
      '',
      '【个人信息】',
      '姓名：' + (pf.name || '未知'),
      '出生日期：' + (pf.birthday || '未知'),
      '性别：' + (pf.gender || '未知'),
      '出生地：' + (pf.birthplace || '未知'),
      '',
      '请综合以上所有信息，给出风水与命理的综合分析评估，并推荐匹配的音乐。'
    ].join('\n')

    this.setData({ combinedLoading: true })

    const systemPrompt = AI.getSystemPrompt('综合运势')
    const onDone = (result) => {
      this.setData({ combinedLoading: false, combinedResult: result })
      app.globalData.fortuneAnalysis = result
    }

    AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 0.7, maxTokens: 2048, timeout: 120000 })
      .then(onDone)
      .catch((err) => {
        console.warn('综合AI分析失败，使用离线分析:', err.message || err)
        const fallback = generateFortuneFallback(pf, ws)
        onDone(fallback)
      })
  },

  // ====== 音乐播放 ======
  async onPlayMusic(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return
    const demoUrl = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'

    // 如果已有真实音频 URL，直接播放
    if (item.src || item.url) {
      AudioPlayer.playUrl(item.src || item.url || demoUrl, item.title, item.style || item.duration || '')
      return
    }

    // 搜索真实音频
    wx.showLoading({ title: '搜索音乐中...' })
    try {
      const query = (item.title || '').replace(/[《》「」]/g, '') + ' ' + (item.style || '')
      const tracks = await MusicSearch.search(query, 3)
      wx.hideLoading()
      if (tracks && tracks.length > 0) {
        AudioPlayer.playUrl(tracks[0].url, tracks[0].title, tracks[0].artist || item.style || '')
        return
      }
    } catch (e) {
      wx.hideLoading()
      console.warn('音乐搜索失败，使用demo:', e.message || e)
    }

    AudioPlayer.playUrl(demoUrl, item.title, item.style || item.duration || '')
  },

  onStopMusic() {
    AudioPlayer.stop()
  },

  onGoWorkspace() {
    if (this.data.wsStatus === 'green') {
      wx.navigateTo({ url: '/pages/workspace-analysis/workspace-analysis' })
    } else {
      wx.navigateTo({ url: '/pages/workspace-setup/workspace-setup' })
    }
  },

  onGoProfile() {
    if (this.data.pfStatus === 'green') {
      wx.navigateTo({ url: '/pages/profile-analysis/profile-analysis' })
    } else {
      wx.navigateTo({ url: '/pages/profile/profile' })
    }
  }
})

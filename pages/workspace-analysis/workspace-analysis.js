const app = getApp()
const AudioPlayer = require('../../utils/audio-player')
const MusicSearch = require('../../utils/music-search')
const { generateWorkspaceFallback } = require('../../utils/analysis-schemas')

Page({
  data: {
    themeClass: '',
    photoPath: '',
    direction: '',
    placeType: '',
    placeDesc: '',
    overview: '',
    analysis: '',
    suggestions: [],
    musicRecommendations: [],
    isAI: false
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    const ws = app.globalData.workspace
    this.setData({
      photoPath: ws.photoPath || '',
      direction: ws.direction || '',
      placeType: ws.placeType || '',
      placeDesc: ws.placeDesc || ''
    })

    const aiResult = app.globalData.workspaceAnalysis
    if (aiResult && (aiResult.overview || aiResult.analysis)) {
      this.renderAIResult(aiResult)
    } else {
      this.renderFallback(ws)
    }
  },

  renderAIResult(result) {
    this.setData({
      isAI: true,
      overview: result.overview || '',
      analysis: result.analysis || result.energy || '',
      suggestions: (result.suggestions || []).map(s => ({
        ...s,
        priorityClass: s.priority === '高' ? 'priority-high' : (s.priority === '中' ? 'priority-mid' : 'priority-low')
      })),
      musicRecommendations: result.musicRecommendations || []
    })
  },

  renderFallback(ws) {
    const result = generateWorkspaceFallback(ws)
    this.renderAIResult(result)
    this.setData({ isAI: false })
  },

  onEditWorkspace() {
    wx.navigateTo({ url: '/pages/workspace-setup/workspace-setup' })
  },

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
  }
})

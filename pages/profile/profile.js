const app = getApp()
const AI = require('../../utils/ai-service')
const { generateProfileFallback } = require('../../utils/analysis-schemas')

Page({
  data: {
    themeClass: '',
    name: '',
    birthday: '',
    gender: '',
    birthplace: '',
    genderOptions: ['男', '女']
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    const pf = app.globalData.profile
    this.setData({
      name: pf.name || '',
      birthday: pf.birthday || '',
      gender: pf.gender || '',
      birthplace: pf.birthplace || ''
    })
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value })
  },

  onBirthdayChange(e) {
    this.setData({ birthday: e.detail.value })
  },

  onClearBirthday() {
    this.setData({ birthday: '' })
  },

  onGenderTap(e) {
    this.setData({ gender: e.currentTarget.dataset.gender })
  },

  onBirthplaceInput(e) {
    this.setData({ birthplace: e.detail.value })
  },

  onSave() {
    const { name, birthday, gender, birthplace } = this.data
    if (!name.trim()) {
      wx.showToast({ title: '请至少填写姓名或昵称', icon: 'none' })
      return
    }
    if (!gender) {
      wx.showToast({ title: '建议选择性别以获得更精准建议', icon: 'none' })
    }

    app.saveProfile({ name: name.trim(), birthday, gender, birthplace })

    // 构建提示内容
    const pf = app.globalData.profile
    const now = new Date()
    const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
    const userContent = [
      '请分析以下个人信息：',
      'current_date（今日日期）：' + todayStr,
      'birth_date（出生日期）：' + (pf.birthday || '未知'),
      'name（姓名）：' + (pf.name || '未知'),
      'birth_time（出生时辰）：未提供',
      'gender（性别）：' + (pf.gender || '未知'),
      'birthplace（出生地）：' + (pf.birthplace || '未知'),
      '请根据以上信息进行个人节律与能量赋能分析，并推荐匹配的好运音乐。'
    ].join('\n')

    wx.showLoading({ title: 'AI 分析中...', mask: true })

    const systemPrompt = AI.getSystemPrompt('八字分析')
    const doNavigate = (result) => {
      wx.hideLoading()
      app.globalData.profileAnalysis = result
      wx.navigateTo({ url: '/pages/profile-analysis/profile-analysis' })
    }

    AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 0.7, maxTokens: 2048, timeout: 120000 })
      .then(doNavigate)
      .catch((err) => {
        console.warn('AI 分析失败，使用离线分析:', err.message || err)
        const fallback = generateProfileFallback(pf)
        doNavigate(fallback)
      })
  }
})

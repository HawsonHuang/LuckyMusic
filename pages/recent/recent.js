const app = getApp()

Page({
  data: {
    themeClass: '',
    recentList: []
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    const list = app.globalData.recentTracks || []
    this.setData({ recentList: list })
  },

  onShow() {
    const list = app.globalData.recentTracks || []
    this.setData({ recentList: list })
  }
})

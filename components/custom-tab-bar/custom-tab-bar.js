Component({
  properties: {
    active: {
      type: String,
      value: 'home'
    }
  },
  data: {
    tabs: [
      {
        key: 'home',
        label: '首页',
        path: '/pages/index/index',
        icon: '◐'
      },
      {
        key: 'chat',
        label: '聊天',
        path: '/pages/chat/chat',
        icon: '◎'
      },
      {
        key: 'fortune',
        label: '测算',
        path: '/pages/fortune/fortune',
        icon: '◇'
      }
    ]
  },
  methods: {
    onTabTap(event) {
      const { key, path } = event.currentTarget.dataset
      if (key === this.data.active) {
        return
      }

      wx.redirectTo({
        url: path
      })
    }
  }
})

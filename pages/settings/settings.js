const app = getApp()

Page({
  data: {
    musicVolume: 80,
    autoPlay: true,
    cacheMusic: true,
    notifyDaily: true,
    notifyTime: '09:00',

    apiList: [],
    activeApiId: '',
    themeClass: '',
    isDark: true
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '', isDark: theme === 'dark' })
    this.loadApiList()
  },

  onShow() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '', isDark: theme === 'dark' })
    this.loadApiList()
  },

  onToggleTheme(e) {
    var isDark = e.detail.value
    var theme = isDark ? 'dark' : 'light'
    this.setData({ isDark: isDark, themeClass: theme === 'light' ? 'theme-light' : '' })
    app.saveTheme(theme)
    // 动态切换页面主题 class
    var pages = getCurrentPages()
    for (var i = 0; i < pages.length; i++) {
      var page = pages[i]
      if (page.setData && page !== this) {
        page.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
      }
    }
  },

  loadApiList() {
    const cfg = app.globalData.apiConfig || { apis: [], activeApiId: '' }
    let apiList = cfg.apis || []
    if (apiList.length === 0) {
      apiList = [
        { id: 'api_default_1', baseUrl: 'https://api.qingyuntop.top', apiKey: 'sk-BNkLUCAdPtQgtmE2rMx7Zjvy7IKKCbzMkKmFg47HRPYKdn5U', model: 'gpt-5.4-mini' },
        { id: 'api_default_2', baseUrl: 'https://new.12ai.org', apiKey: 'sk-ELXx4W6Y6IuByBLLhrVsSxrmJB3BzARK7RZmsU6yTefWeOxG', model: 'gpt-image-2' }
      ]
      const activeApiId = 'api_default_1'
      app.saveApiConfig({ apis: apiList, activeApiId })
      this.setData({ apiList, activeApiId })
    } else {
      this.setData({
        apiList,
        activeApiId: cfg.activeApiId || ''
      })
    }
  },

  // ====== 音乐设置 ======
  onVolumeChange(e) {
    this.setData({ musicVolume: e.detail.value })
  },

  onToggleAutoPlay() {
    this.setData({ autoPlay: !this.data.autoPlay })
  },

  onToggleCache() {
    this.setData({ cacheMusic: !this.data.cacheMusic })
  },

  // ====== 通知设置 ======
  onToggleNotify() {
    this.setData({ notifyDaily: !this.data.notifyDaily })
  },

  // ====== API 管理 ======
  onApiFieldInput(e) {
    const { id, field } = e.currentTarget.dataset
    const value = e.detail.value
    const apiList = this.data.apiList.map(item => {
      if (item.id === id) return { ...item, [field]: value }
      return item
    })
    this.setData({ apiList })
    this.saveApiList()
  },

  onAddApi() {
    const apiList = [...this.data.apiList, {
      id: 'api_' + Date.now(),
      baseUrl: '',
      apiKey: '',
      model: 'gpt-5.4-mini'
    }]
    this.setData({ apiList })
    this.saveApiList()
  },

  onSetActiveApi(e) {
    const id = e.currentTarget.dataset.id
    const activeApiId = this.data.activeApiId === id ? '' : id
    app.saveApiConfig({ activeApiId })
    this.setData({ activeApiId })
  },

  // ====== API 连通性与 Key 有效性检测 ======

  _resolveEndpoint(baseUrl) {
    const base = baseUrl.trim().replace(/\/+$/, '')
    return base.endsWith('/v1') ? base : base + '/v1'
  },

  onTestApi(e) {
    const id = e.currentTarget.dataset.id
    const api = this.data.apiList.find(a => a.id === id)
    if (!api) return

    // 本地前置校验
    const baseUrl = api.baseUrl.trim()
    if (!baseUrl) {
      wx.showToast({ title: 'Base URL 不能为空', icon: 'none' })
      return
    }
    if (!baseUrl.startsWith('https://')) {
      wx.showToast({ title: 'Base URL 必须以 https:// 开头', icon: 'none' })
      return
    }
    if (!api.apiKey || !api.apiKey.trim()) {
      wx.showToast({ title: 'API Key 不能为空', icon: 'none' })
      return
    }

    this.setApiItem(id, { _testing: true, _tested: false, _testDetail: null })
    this._runFullTest(id, api)
  },

  _parseModelList(body) {
    if (!body) return null
    try {
      const obj = typeof body === 'string' ? JSON.parse(body) : body
      const list = Array.isArray(obj.data) ? obj.data : (Array.isArray(obj) ? obj : [])
      const models = list
        .filter(m => m && m.id)
        .map(m => ({ id: m.id, name: m.id, owned_by: m.owned_by || '' }))
      if (models.length > 0) return { models, count: models.length }
      if (list.length === 0 && Array.isArray(obj.data || obj)) return { empty: true }
      return null
    } catch (e) {
      return null
    }
  },

  _runFullTest(id, api) {
    const baseUrl = api.baseUrl.trim()
    const apiKey = api.apiKey.trim()
    const model = (api.model || 'gpt-5.4-mini').trim()
    const endpoint = this._resolveEndpoint(baseUrl)
    const modelsUrl = endpoint + '/models'
    const startTime = Date.now()
    const results = []
    let modelCount = 0

    const finish = (serverOk, keyOk, apiOk) => {
      const elapsed = Date.now() - startTime
      const testDetail = { serverOk, keyOk, apiOk, modelCount, endpoint, elapsed, results, timestamp: new Date().toISOString() }
      this.setApiItem(id, {
        _testing: false, _tested: true,
        _reachable: apiOk,
        _testDetail: testDetail
      })
      this._showTestResult(baseUrl, endpoint, testDetail)
    }

    wx.request({
      url: modelsUrl,
      method: 'GET',
      header: {
        'Authorization': 'Bearer ' + apiKey,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      timeout: 12000,
      success: (res) => {
        const sc = res.statusCode
        const body = res.data
        const el = Date.now() - startTime

        if (sc === 401) {
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: 401, error: 'Key 无效或过期', elapsed: el })
          finish(true, false, false)
          return
        }
        if (sc === 403) {
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: 403, error: 'Key 无权限', elapsed: el })
          finish(true, false, false)
          return
        }
        if (sc === 404) {
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: 404, error: 'Base URL 错误或网关未实现 /v1/models', elapsed: el })
          finish(false, false, false)
          return
        }
        if (sc < 200 || sc >= 300) {
          const errMsg = (body && (body.message || (body.error && body.error.message))) || ('HTTP ' + sc)
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: sc, error: errMsg, elapsed: el })
          finish(true, false, false)
          return
        }

        const parsed = this._parseModelList(body)
        if (parsed && parsed.models) {
          modelCount = parsed.count
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: sc, modelCount: parsed.count, elapsed: el })

          const chatUrl = endpoint + '/chat/completions'
          const chatBody = { model: model, messages: [{ role: 'user', content: 'hi' }], max_tokens: 1 }
          wx.request({
            url: chatUrl,
            method: 'POST',
            data: chatBody,
            header: {
              'Authorization': 'Bearer ' + apiKey,
              'Content-Type': 'application/json'
            },
            timeout: 15000,
            success: (res2) => {
              const sc2 = res2.statusCode
              const el2 = Date.now() - startTime - el
              if (sc2 >= 200 && sc2 < 300) {
                results.push({ step: 'API 调用', url: chatUrl, statusCode: sc2, elapsed: el2 })
                finish(true, true, true)
              } else {
                const err2 = (res2.data && (res2.data.message || (res2.data.error && res2.data.error.message))) || ('HTTP ' + sc2)
                results.push({ step: 'API 调用', url: chatUrl, statusCode: sc2, error: err2, elapsed: el2 })
                finish(true, true, false)
              }
            },
            fail: (err2) => {
              const el2 = Date.now() - startTime - el
              results.push({ step: 'API 调用', url: chatUrl, statusCode: 0, error: err2.errMsg || '请求失败', elapsed: el2 })
              finish(true, true, false)
            }
          })
          return
        }

        if (parsed && parsed.empty) {
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: sc, error: '返回空模型列表 — Key 可能无效', elapsed: el })
        } else {
          results.push({ step: '拉取模型', url: modelsUrl, statusCode: sc, error: '响应格式非 OpenAI 兼容', elapsed: el })
        }
        finish(true, false, false)
      },
      fail: (err) => {
        const el = Date.now() - startTime
        results.push({ step: '拉取模型', url: modelsUrl, statusCode: 0, error: err.errMsg || '网络请求失败（检查域名白名单、HTTPS 证书）', elapsed: el })
        finish(false, false, false)
      }
    })
  },

  _showTestResult(baseUrl, endpoint, detail) {
    const lines = detail.results.map(r => {
      const icon = r.error ? '✗' : '✓'
      const modelInfo = r.modelCount ? ' [' + r.modelCount + '个模型]' : ''
      const code = r.statusCode > 0 ? ' HTTP ' + r.statusCode : ''
      return icon + ' ' + r.step + ' (' + r.elapsed + 'ms):' + code + (r.error ? ' ' + r.error : '') + modelInfo
    })

    let title, subtitle
    if (detail.apiOk) {
      title = '✓ 全部通过 (' + detail.modelCount + '个模型)'
      subtitle = 'Base URL: ' + baseUrl + '\nEndpoint: ' + endpoint
    } else if (detail.keyOk) {
      title = '△ Key 有效但 API 异常'
      subtitle = '获取到 ' + detail.modelCount + '个模型\nEndpoint: ' + endpoint
    } else if (detail.serverOk) {
      title = '✗ Key 无效'
      subtitle = 'Base URL 可达，但 API Key 鉴权失败\nEndpoint: ' + endpoint
    } else {
      title = '✗ 服务器不可达'
      subtitle = 'Endpoint: ' + endpoint
    }

    wx.showModal({
      title: title,
      content: subtitle + '\n\n' + lines.join('\n') + '\n\n总耗时: ' + detail.elapsed + 'ms',
      showCancel: false,
      confirmText: '确定',
      confirmColor: detail.apiOk ? '#5ec59e' : '#e05555'
    })
  },

  onTestAllApis() {
    const apis = this.data.apiList.filter(a => a.baseUrl.trim() && a.apiKey.trim())
    if (apis.length === 0) {
      wx.showToast({ title: '没有可检测的 API', icon: 'none' })
      return
    }
    wx.showLoading({ title: '正在逐一检测...', mask: true })
    let idx = 0
    const runNext = () => {
      if (idx >= apis.length) {
        wx.hideLoading()
        const total = apis.length
        const apiOk = this.data.apiList.filter(a => a._testDetail && a._testDetail.apiOk).length
        const keyOk = this.data.apiList.filter(a => a._testDetail && a._testDetail.keyOk).length
        const serverOk = this.data.apiList.filter(a => a._testDetail && a._testDetail.serverOk).length
        wx.showModal({
          title: '检测完成',
          content: '服务器可达: ' + serverOk + '/' + total + '\nKey 有效(有模型): ' + keyOk + '/' + total + '\nAPI 可用: ' + apiOk + '/' + total,
          showCancel: false,
          confirmText: '确定'
        })
        return
      }
      const api = apis[idx]
      this.setApiItem(api.id, { _testing: true, _tested: false, _testDetail: null })
      this._runFullTest(api.id, api)
      idx++
      if (idx < apis.length) {
        setTimeout(runNext, 500)
      } else {
        runNext()
      }
    }
    runNext()
  },

  setApiItem(id, patch) {
    const apiList = this.data.apiList.map(item => {
      if (item.id === id) return { ...item, ...patch }
      return item
    })
    this.setData({ apiList })
  },

  onDeleteApi(e) {
    const id = e.currentTarget.dataset.id
    if (this.data.apiList.length <= 1) {
      const apiList = [{ id: 'api_' + Date.now(), baseUrl: '', apiKey: '', model: 'gpt-5.4-mini' }]
      let { activeApiId } = this.data
      if (activeApiId === id) activeApiId = ''
      app.saveApiConfig({ apis: [], activeApiId })
      this.setData({ apiList, activeApiId })
      return
    }
    wx.showModal({
      title: '删除API',
      content: '确定要删除这个API配置吗？',
      confirmText: '删除',
      confirmColor: '#e05555',
      cancelText: '取消',
      success: (res) => {
        if (!res.confirm) return
        let apiList = this.data.apiList.filter(a => a.id !== id)
        let { activeApiId } = this.data
        if (activeApiId === id) {
          activeApiId = apiList.length > 0 ? apiList[0].id : ''
        }
        this.setData({ apiList, activeApiId })
        this.saveApiList()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  saveApiList() {
    const validApis = this.data.apiList.filter(a => a.baseUrl.trim())
    const { activeApiId } = this.data
    app.saveApiConfig({ apis: validApis, activeApiId })
  },

  // ====== 其他 ======
  onClearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除本地缓存吗？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '缓存已清除', icon: 'success' })
        }
      }
    })
  },

  onAbout() {
    wx.showModal({
      title: '关于',
      content: 'AI风水音乐 v1.0\n结合AI与传统文化的音乐陪伴小程序',
      showCancel: false,
      confirmText: '知道了'
    })
  }
})

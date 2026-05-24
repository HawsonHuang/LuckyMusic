const app = getApp()
const AI = require('../../utils/ai-service')
const { generateWorkspaceFallback } = require('../../utils/analysis-schemas')

Page({
  data: {
    themeClass: '',
    step: 1,
    totalSteps: 3,

    // 步骤1：拍照
    photoPath: '',
    photoTaken: false,

    // 步骤2：罗盘
    compassDirection: '',
    compassReady: false,
    compassMeasuring: false,
    compassManual: '',
    compassMode: 'auto', // 'auto' | 'manual'

    // 步骤3：定位
    placeType: '',
    placeTypes: ['办公室', '家里', '学校', '卧室', '书房', '其他'],
    placeTypeCustom: '',
    placeDesc: '',
    locationLat: '',
    locationLng: '',
    locationReady: false
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    const ws = app.globalData.workspace
    if (ws.photoPath) {
      this.setData({ photoPath: ws.photoPath, photoTaken: true })
    }
    if (ws.direction) {
      this.setData({ compassDirection: ws.direction, compassReady: true })
      // 判断是否为纯数字（手动输入）
      if (/^\d+(\.\d+)?°?$/.test(ws.direction)) {
        this.setData({ compassManual: ws.direction.replace('°', ''), compassMode: 'manual' })
      }
    }
    if (ws.location) {
      this.setData({
        locationLat: ws.location.latitude,
        locationLng: ws.location.longitude,
        locationReady: true
      })
    }
    if (ws.placeType) {
      if (this.data.placeTypes.includes(ws.placeType)) {
        this.setData({ placeType: ws.placeType })
      } else {
        this.setData({ placeType: '其他', placeTypeCustom: ws.placeType })
      }
    }
    if (ws.placeDesc) {
      this.setData({ placeDesc: ws.placeDesc })
    }
  },

  onUnload() {
    this.cleanupCompass()
  },

  // ====== 步骤1：拍照 ======
  onTakePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      success: (res) => {
        this.setPhoto(res.tempFiles[0].tempFilePath)
      },
      fail: (err) => {
        if (err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '拍照失败', icon: 'none' })
        }
      }
    })
  },

  onChooseFromAlbum() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        this.setPhoto(res.tempFiles[0].tempFilePath)
      },
      fail: (err) => {
        if (err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '选择图片失败', icon: 'none' })
        }
      }
    })
  },

  setPhoto(path) {
    this.setData({ photoPath: path, photoTaken: true })
    const now = new Date()
    app.saveWorkspace({
      photoPath: path,
      updatedAt: `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`
    })
  },

  onRetakePhoto() {
    this.setData({ photoPath: '', photoTaken: false })
  },

  // ====== 步骤2：罗盘 ======
  onCompassModeSwitch(e) {
    const mode = e.currentTarget.dataset.mode
    this.setData({ compassMode: mode, compassMeasuring: false })
    this.cleanupCompass()
  },

  onManualCompassInput(e) {
    let val = e.detail.value.replace(/[^\d.]/g, '')
    if (val !== '') {
      const num = parseFloat(val)
      if (num > 360) val = '360'
      if (num < 0) val = '0'
    }
    this.setData({ compassManual: val })
  },

  onConfirmManualCompass() {
    const val = parseFloat(this.data.compassManual)
    if (isNaN(val) || val < 0 || val > 360) {
      wx.showToast({ title: '请输入 0~360 之间的数值', icon: 'none' })
      return
    }
    const dir = val.toFixed(1) + '°'
    this.setData({ compassDirection: dir, compassReady: true })
    app.saveWorkspace({ direction: dir })
    wx.showToast({ title: '已记录: ' + dir, icon: 'success' })
  },

  onStartCompass() {
    this.cleanupCompass()
    this.setData({ compassMeasuring: true, compassReady: false, compassDirection: '' })

    let received = false

    wx.startCompass({
      success: () => {
        this._compassCallback = (result) => {
          if (received) return
          received = true
          const deg = (result.direction || 0).toFixed(1)
          const dir = deg + '°'
          this.setData({ compassDirection: dir, compassReady: true, compassMeasuring: false })
          app.saveWorkspace({ direction: dir })
        }
        wx.onCompassChange(this._compassCallback)

        this._compassTimer = setTimeout(() => {
          if (!received) {
            received = true
            this.setData({
              compassDirection: '获取失败，请重试',
              compassReady: true,
              compassMeasuring: false
            })
          }
        }, 8000)
      },
      fail: () => {
        this.setData({
          compassDirection: '罗盘不可用（模拟器不支持）',
          compassReady: true,
          compassMeasuring: false
        })
      }
    })
  },

  onConfirmCompass() {
    const dir = this.data.compassDirection
    this.cleanupCompass()
    app.saveWorkspace({ direction: dir })
    wx.showToast({ title: '已记录: ' + dir, icon: 'success' })
  },

  onRetryCompass() {
    this.setData({ compassDirection: '', compassReady: false })
  },

  cleanupCompass() {
    if (this._compassTimer) {
      clearTimeout(this._compassTimer)
      this._compassTimer = null
    }
    if (this._compassCallback) {
      wx.offCompassChange(this._compassCallback)
      this._compassCallback = null
    }
    wx.stopCompass({ success: () => {}, fail: () => {} })
  },

  // ====== 步骤3：定位 ======
  onPlaceTypeTap(e) {
    const t = e.currentTarget.dataset.type
    if (t === this.data.placeType) {
      this.setData({ placeType: '', placeTypeCustom: '' })
    } else {
      this.setData({ placeType: t })
      if (t !== '其他') {
        this.setData({ placeTypeCustom: '' })
      }
    }
  },

  onPlaceTypeCustomInput(e) {
    this.setData({ placeTypeCustom: e.detail.value })
  },

  onPlaceDescInput(e) {
    this.setData({ placeDesc: e.detail.value })
  },

  onAutoLocate() {
    wx.showLoading({ title: '定位中...' })
    wx.getLocation({
      type: 'wgs84',
      success: (res) => {
        wx.hideLoading()
        const lat = res.latitude.toFixed(6)
        const lng = res.longitude.toFixed(6)
        this.setData({
          locationLat: lat,
          locationLng: lng,
          locationReady: true
        })
        app.saveWorkspace({ location: { latitude: lat, longitude: lng } })
        wx.showToast({ title: '定位成功', icon: 'success' })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '定位失败，可跳过此步', icon: 'none' })
      }
    })
  },

  // ====== 步骤导航 ======
  onNextStep() {
    const { step, photoTaken, compassDirection } = this.data

    if (step === 1 && !photoTaken) {
      wx.showToast({ title: '建议拍照后再继续', icon: 'none' })
    }
    if (step === 2 && !compassDirection) {
      wx.showToast({ title: '建议获取方向后再继续', icon: 'none' })
    }

    if (step < 3) {
      this.setData({ step: step + 1 })
    } else {
      this.onFinish()
    }
  },

  onPrevStep() {
    if (this.data.step > 1) {
      this.setData({ step: this.data.step - 1 })
    }
  },

  onFinish() {
    const { placeType, placeTypeCustom, placeDesc, locationLat, locationLng, photoPath } = this.data
    const finalPlaceType = placeType === '其他' ? placeTypeCustom : placeType
    const wsData = { placeType: finalPlaceType, placeDesc: placeDesc }
    if (locationLat) {
      wsData.location = { latitude: locationLat, longitude: locationLng }
    }
    app.saveWorkspace(wsData)

    // 收集所有空间数据用于 AI 分析
    const ws = app.globalData.workspace
    const direction = ws.direction || ''
    const directionDeg = parseFloat(direction) || 0
    const directionNames = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北']
    const dirName = direction ? directionNames[Math.round(directionDeg / 45) % 8] : '未知'

    // 构建用户提示内容
    const photoInfo = photoPath ? '已上传空间照片，将进行视觉分析。' : '未上传照片。'
    const userContent = [
      '请分析以下空间信息：',
      'geo_location（经纬度/城市）：' + (locationLat ? locationLat + ', ' + locationLng : '未定位'),
      'facing_direction（工位朝向）：' + (direction || '未知') + ' (' + dirName + ')',
      'workspace_image（工位图像）：' + (photoPath ? '已上传' : '未上传'),
      'place_type（空间类型）：' + (finalPlaceType || '未填写'),
      'place_desc（备注描述）：' + (placeDesc || '未填写'),
      '请根据以上信息进行空间能量解码分析，并推荐匹配的好运音乐。'
    ].join('\n')

    wx.showLoading({ title: 'AI 分析中...', mask: true })

    const systemPrompt = AI.getSystemPrompt('空间分析')
    const doNavigate = (result) => {
      wx.hideLoading()
      app.globalData.workspaceAnalysis = result
      wx.redirectTo({ url: '/pages/workspace-analysis/workspace-analysis' })
    }

    // 如有照片，转 base64 传入（多模态）
    const makeRequest = () => {
      AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 0.7, maxTokens: 2048, timeout: 120000 })
        .then(doNavigate)
        .catch((err) => {
          console.warn('AI 分析失败，使用离线分析:', err.message || err)
          const fallback = generateWorkspaceFallback(ws)
          doNavigate(fallback)
        })
    }

    if (photoPath) {
      this._photoToBase64(photoPath, (base64) => {
        // 将图片作为额外信息加入用户 prompt（小程序 wx.request 不支持 vision，
        // 但如果后端支持，可以扩展此处）
        app.globalData._workspacePhotoBase64 = base64
        makeRequest()
      })
    } else {
      makeRequest()
    }
  },

  _photoToBase64(path, callback) {
    wx.getFileSystemManager().readFile({
      filePath: path,
      encoding: 'base64',
      success: (res) => {
        callback(res.data)
      },
      fail: () => {
        callback(null)
      }
    })
  }
})

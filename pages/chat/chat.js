const app = getApp()
const AI = require('../../utils/ai-service')
const md = require('../../utils/markdown')
const MusicSearch = require('../../utils/music-search')
const AudioPlayer = require('../../utils/audio-player')

Page({
  data: {
    themeClass: '',
    activeRoleId: 'music',
    roles: [
      { id: 'music', name: '音乐达人', desc: '偏音乐推荐与情绪陪伴，根据你的状态推荐合适的旋律与节奏。', color: '#7dd3fc', icon: '🎵' },
      { id: 'fortune', name: '好运大师', desc: '融合空间布局与命理分析，为你提供环境优化建议和运势解读。', color: '#f6c66f', icon: '🍀' }
    ],
    messages: [],
    inputText: '',
    sessionTitle: '',
    scrollTop: 0,
    showHistory: false,
    chatSessions: [],
    currentSessionId: '',
    keyboardHeight: 0,
    inputFocus: false,
    aiLoading: false,
    musicGenLoading: {}  // { [msgId]: true } 跟踪每一条音乐生成状态
  },

  onLoad() {
    var theme = app.globalData.theme || 'dark'
    this.setData({ themeClass: theme === 'light' ? 'theme-light' : '' })
    this.loadSession(app.globalData.currentSessionId)
    this._onKeyboardChange = (res) => {
      this.setData({ keyboardHeight: res.height })
    }
    wx.onKeyboardHeightChange(this._onKeyboardChange)
    this.updateRecommendQuestions()

    // 处理从首页"创作音乐"跳转过来的自动发送
    var pending = app.globalData.pendingChatAction
    if (pending && pending.autoSend) {
      var that = this
      // 切换到指定角色
      if (pending.role && pending.role !== this.data.activeRoleId) {
        this.setData({ activeRoleId: pending.role })
      }
      // 延迟发送，等页面渲染完成
      setTimeout(function () {
        that.doSend(pending.autoSend)
      }, 400)
      app.globalData.pendingChatAction = null
    }
  },

  onUnload() {
    if (this._onKeyboardChange) {
      wx.offKeyboardHeightChange(this._onKeyboardChange)
    }
  },

  onShow() {
    const sessions = app.globalData.chatSessions || []
    this.setData({ chatSessions: sessions })
  },

  updateRecommendQuestions() {
    const pool = {
      music: [
        '今天适合听什么类型的音乐？',
        '我有点焦虑，什么旋律能帮我放松？',
        '推荐一些适合专注工作的背景音乐',
        '晚上睡不着，有什么助眠音乐推荐？',
        '工作压力大，听什么音乐能减压？',
        '早上起床适合听什么音乐提神？',
        '有什么适合冥想的纯音乐推荐？',
        '心情低落时适合听什么歌？',
        '想给自己充充电，推荐一些能量音乐',
        '周末宅家适合听什么类型的音乐？',
        '下雨天适合搭配什么音乐？',
        '运动健身时听什么音乐更有动力？',
        '读书时适合听什么背景音乐？',
        '通勤路上推荐一些轻松愉悦的歌单',
        '朋友聚会适合放什么音乐暖场？',
        '最近很疲惫，需要一些治愈系音乐',
        '有没有适合午后小憩的舒缓音乐？',
        '什么音乐能帮我提升创造力？',
        '喝咖啡时适合搭配什么风格的音乐？',
        '心浮气躁的时候听什么能静下来？',
        '有没有类似坂本龙一风格的推荐？',
        '推荐一些适合深夜独处的音乐',
        '想听一些大自然的声音混合轻音乐',
        '最近循环同一首歌腻了，帮我换个口味'
      ],
      fortune: [
        '工位后面是过道怎么化解？',
        '办公桌应该怎么摆放才能旺事业？',
        '今天适合调整工位布局吗？',
        '桌面放什么植物有利于布局？',
        '我今天运势怎么样？',
        '今天适合处理重要决策吗？',
        '帮我看看最近的事业运',
        '在家办公怎么布置能提升效率？',
        '卧室布局有什么需要注意的？',
        '今天什么颜色会给我带来好运？',
        '想在新办公室布置一个招财位，有什么建议？',
        '最近睡眠不好，是不是卧室布局有问题？',
        '要搬家了，选房子应该注意哪些风水要点？',
        '客厅沙发应该怎么摆放比较吉利？',
        '书房怎么布置能提升学习运和考运？',
        '门口正对电梯有什么好的化解方法？',
        '最近人际关系有点紧张，和环境有关吗？',
        '我想在房间里放个鱼缸，放在哪个方位好？',
        '玄关太小怎么办，有没有化解的办法？',
        '今天适合谈合作或签合同吗？',
        '厨房和卫生间门相对怎么处理？',
        '阳台堆了很多杂物会影响运势吗？',
        '我感觉最近能量很低，需要做一次磁场净化',
        '新的一周开始了，这周我的能量节奏是怎样的？'
      ]
    }

    const pick = (arr, n) => {
      const shuffled = [...arr].sort(() => Math.random() - 0.5)
      return shuffled.slice(0, n)
    }

    this.setData({
      recommendQuestions: {
        music: pick(pool.music, 4),
        fortune: pick(pool.fortune, 4)
      }
    })
  },

  loadSession(sessionId) {
    var sessions = app.globalData.chatSessions || []
    var session = sessions.find(function (s) { return s.id === sessionId })
    if (session) {
      var msgs = session.messages || []
      // 恢复时重置所有歌单消息的搜索状态（避免 stuck loading）
      for (var i = 0; i < msgs.length; i++) {
        if (msgs[i].msgType === 'playlist' && msgs[i].tracksLoading && (!msgs[i].tracks || msgs[i].tracks.length === 0)) {
          msgs[i].tracksLoading = false
        }
        if (msgs[i].msgType === 'music_gen' && msgs[i].genStatus === 'loading') {
          msgs[i].genStatus = 'idle'
        }
      }
      this.setData({
        currentSessionId: session.id,
        activeRoleId: session.roleId || 'music',
        messages: msgs,
        sessionTitle: session.title || ''
      })
    } else {
      this.setData({ currentSessionId: '', messages: [], sessionTitle: '' })
    }
  },

  // 切换角色：只改 activeRoleId，不写入消息、不写入记录
  onRoleTap(e) {
    const ds = e.currentTarget.dataset
    const roleId = ds.roleId || ds.roleid
    if (!roleId || roleId === this.data.activeRoleId) return
    const role = this.data.roles.find(r => r.id === roleId)
    if (!role) return

    this.setData({ activeRoleId: roleId })

    // 如果已有对话，添加一条仅本地显示的系统提示（不保存到记录）
    if (this.data.messages.length > 0) {
      const newMsg = {
        id: Date.now(),
        type: 'system',
        text: '已切换至 ' + role.name
      }
      const messages = [...this.data.messages, newMsg]
      this.setData({ messages })
      this.scrollToBottom()
    }
  },

  onRoleLongPress(e) {
    const ds = e.currentTarget.dataset
    const roleId = ds.roleId || ds.roleid
    const role = this.data.roles.find(r => r.id === roleId)
    if (role) {
      wx.showModal({
        title: role.icon + ' ' + role.name,
        content: role.desc,
        showCancel: false,
        confirmText: '知道了'
      })
    }
  },

  onInputChange(e) {
    const val = e.detail.value
    if (val !== undefined) {
      this.setData({ inputText: val })
    }
  },

  onInputFocus() {
    this.setData({ inputFocus: true })
    this.scrollToBottom()
  },

  onInputBlur() {
    this.setData({ inputFocus: false })
  },

  onTapRecommend(e) {
    const text = e.currentTarget.dataset.text
    if (text) {
      this.doSend(text)
    }
  },

  onSend() {
    const text = (this.data.inputText || '').trim()
    if (!text) return
    this.doSend(text)
  },

  // 构建隐形用户背景上下文（对用户不可见，AI可感知）
  buildUserContext: function () {
    var parts = ['[以下是当前用户的背景信息，请在不主动炫耀的前提下自然融入对话]']

    var profile = app.globalData.profile
    if (profile) {
      var pBits = []
      if (profile.name) pBits.push('姓名' + profile.name)
      if (profile.birthday) pBits.push('生日' + profile.birthday)
      if (profile.gender) pBits.push('性别' + profile.gender)
      if (profile.birthplace) pBits.push('出生地' + profile.birthplace)
      if (pBits.length > 0) parts.push('- 个人档案：' + pBits.join('，'))
    }

    var ws = app.globalData.workspace
    if (ws) {
      var wBits = []
      if (ws.direction) wBits.push('朝向' + ws.direction)
      if (ws.placeType) wBits.push('类型' + ws.placeType)
      if (ws.placeDesc) wBits.push('描述：' + ws.placeDesc)
      if (wBits.length > 0) parts.push('- 工位/空间：' + wBits.join('，'))
    }

    var cd = app.globalData.checkin
    if (cd && cd.done) {
      var cBits = []
      if (cd.date) cBits.push('日期' + cd.date)
      if (cd.answers) {
        if (cd.answers.binary) cBits.push('今日选择：' + cd.answers.binary)
        if (cd.answers.multi) cBits.push('当前心境：' + cd.answers.multi)
      }
      var ds = cd.derivedState
      if (ds) {
        if (ds.primary) cBits.push('主导状态：' + ds.primary)
        if (ds.desc) cBits.push('状态描述：' + ds.desc)
        if (ds.musicDesc) cBits.push('音乐偏好：' + ds.musicDesc)
      }
      if (cBits.length > 0) parts.push('- 今日打卡：' + cBits.join('，'))
    }

    if (parts.length === 1) return ''
    parts.push('请根据以上背景信息，为用户提供更精准的个性化回复。\n')
    return parts.join('\n') + '\n'
  },

  async doSend(text) {
    if (this.data.aiLoading) return

    var role = this.data.roles.find(function (r) { return r.id === this.data.activeRoleId }.bind(this))
    var userMsg = { id: Date.now(), type: 'user', text: text }
    var messages = this.data.messages.concat([userMsg])
    this.setData({ messages: messages, inputText: '', aiLoading: true })
    this.scrollToBottom()

    // 构建对话上下文：隐形用户背景 + 最近10轮对话 + 当前问题
    var userContext = this.buildUserContext()
    var recentMsgs = messages.filter(function (m) { return m.type !== 'system' }).slice(-10)
    var contextLines = recentMsgs.map(function (m) {
      return (m.type === 'user' ? '用户' : '助手') + '：' + (m.text || '')
    })
    var userContent = userContext + contextLines.join('\n')

    // 根据角色选择系统提示词
    var promptName = this.data.activeRoleId === 'fortune' ? '好运大师' : '音乐推荐'
    var systemPrompt = AI.getSystemPrompt(promptName)

    // 音乐达人角色：使用结构化 JSON 返回
    if (this.data.activeRoleId === 'music') {
      try {
        var result = await AI.chatAndParseJSON(systemPrompt, userContent, { temperature: 0.8, maxTokens: 1024, timeout: 30000 })
        this.handleMusicResult(result, role)
      } catch (err) {
        console.warn('AI结构化回复失败，尝试普通文本:', err.message || err)
        // 回退：使用普通文本聊天
        try {
          var fallbackPrompt = AI.getSystemPrompt('日常聊天')
          var fb = await AI.chat(fallbackPrompt, userContent, { temperature: 0.8, maxTokens: 1024, timeout: 30000 })
          this.appendAiReply(fb.text, role)
        } catch (e2) {
          this.appendAiReply(this.generateReply('music'), role)
        }
      }
      return
    }

    // 好运大师角色：普通文本聊天
    try {
      var chatResult = await AI.chat(systemPrompt, userContent, { temperature: 0.8, maxTokens: 1024, timeout: 30000 })
      this.appendAiReply(chatResult.text, role)
    } catch (err) {
      console.warn('AI聊天失败，使用离线回复:', err.message || err)
      this.appendAiReply(this.generateReply(this.data.activeRoleId), role)
    }
  },

  // 处理音乐达人结构化返回
  handleMusicResult(result, role) {
    var msgType = result.type || 'text'

    if (msgType === 'playlist' && result.playlist && result.playlist.length > 0) {
      // 歌单推荐：先创建消息，再异步搜索曲库填充
      var playlistMsg = {
        id: Date.now() + 1,
        type: 'assistant',
        msgType: 'playlist',
        roleId: this.data.activeRoleId,
        roleName: role ? role.name : '',
        roleColor: role ? role.color : '#7dd3fc',
        roleIcon: role ? role.icon : '🎵',
        text: result.text || '为你推荐以下音乐',
        playlist: result.playlist,
        tracksLoading: true,
        tracks: []
      }
      var updatedMessages = this.data.messages.concat([playlistMsg])
      this.setData({ messages: updatedMessages, aiLoading: false })
      this.scrollToBottom()
      this.saveCurrentSession(updatedMessages)
      // 异步搜索曲库
      this.searchPlaylistTracks(playlistMsg.id, result.playlist)
      return
    }

    if (msgType === 'music_gen' && result.musicGeneration) {
      var genMsg = {
        id: Date.now() + 1,
        type: 'assistant',
        msgType: 'music_gen',
        roleId: this.data.activeRoleId,
        roleName: role ? role.name : '',
        roleColor: role ? role.color : '#7dd3fc',
        roleIcon: role ? role.icon : '🎵',
        text: result.text || '我为你设计了一段音乐',
        musicGeneration: result.musicGeneration,
        genStatus: 'idle'  // idle | loading | done | error
      }
      var genMessages = this.data.messages.concat([genMsg])
      this.setData({ messages: genMessages, aiLoading: false })
      this.scrollToBottom()
      this.saveCurrentSession(genMessages)
      return
    }

    // 普通文本
    this.appendAiReply(result.text || '', role)
  },

  // 异步搜索歌单曲目
  async searchPlaylistTracks(msgId, playlist) {
    var allTracks = []
    var seen = {}
    for (var i = 0; i < playlist.length; i++) {
      var item = playlist[i]
      var query = (item.title || '') + ' ' + (item.artist || '')
      try {
        var results = await MusicSearch.search(query, 3)
        for (var j = 0; j < results.length; j++) {
          var t = results[j]
          var key = t.id || t.title
          if (!seen[key]) {
            seen[key] = true
            allTracks.push(t)
          }
        }
      } catch (e) {
        console.warn('搜索曲目失败:', query, e.message || e)
      }
    }

    // 更新消息的 tracks
    var messages = this.data.messages
    for (var k = 0; k < messages.length; k++) {
      if (messages[k].id === msgId) {
        messages[k].tracks = allTracks
        messages[k].tracksLoading = false
        break
      }
    }
    this.setData({ messages: messages })
    this.saveCurrentSession(messages)
  },

  // 点击歌单中的曲目 → 播放
  onPlayPlaylistTrack(e) {
    var ds = e.currentTarget.dataset
    var msgId = ds.msgId
    var trackIndex = parseInt(ds.trackIndex)
    if (isNaN(trackIndex)) return

    var messages = this.data.messages
    var allTracks = []
    var targetTrack = null

    // 从消息中找到已缓存的曲目作为播放列表
    for (var i = 0; i < messages.length; i++) {
      if (messages[i].id === msgId && messages[i].tracks) {
        allTracks = messages[i].tracks
        targetTrack = allTracks[trackIndex]
        break
      }
    }

    if (!targetTrack) return

    if (allTracks.length > 0) {
      AudioPlayer.playPlaylist(allTracks, trackIndex)
      AudioPlayer.play()
      wx.showToast({ title: '正在播放: ' + (targetTrack.title || '音乐'), icon: 'none', duration: 2000 })
    } else {
      // 没有缓存，直接搜索播放
      var query = (targetTrack.title || '') + ' ' + (targetTrack.artist || '')
      MusicSearch.search(query, 1).then(function (results) {
        if (results && results.length > 0) {
          AudioPlayer.playTrack(results[0])
          AudioPlayer.play()
          wx.showToast({ title: '正在播放: ' + (results[0].title || '音乐'), icon: 'none', duration: 2000 })
        } else {
          wx.showToast({ title: '未找到该曲目', icon: 'none' })
        }
      }).catch(function () {
        wx.showToast({ title: '搜索失败，请稍后再试', icon: 'none' })
      })
    }
  },

  // 点击生成音乐按钮
  async onGenerateMusic(e) {
    var ds = e.currentTarget.dataset
    var msgId = ds.msgId
    if (!msgId) return

    // 从 messages 中查找 musicGeneration
    var messages = this.data.messages
    var musicGen = null
    for (var idx = 0; idx < messages.length; idx++) {
      if (messages[idx].id === msgId) {
        musicGen = messages[idx].musicGeneration
        break
      }
    }
    if (!musicGen || !musicGen.description) return

    // 设置该消息的生成状态为 loading
    var genLoading = this.data.musicGenLoading || {}
    genLoading[msgId] = true
    this.setData({ musicGenLoading: genLoading })

    // 更新消息状态
    var messages = this.data.messages
    for (var i = 0; i < messages.length; i++) {
      if (messages[i].id === msgId) {
        messages[i].genStatus = 'loading'
        break
      }
    }
    this.setData({ messages: messages })

    try {
      var result = await AI.generateMusic(musicGen.description, {
        instrumental: musicGen.instrumental || false
      })
      // 更新消息状态为完成
      var genLoading2 = this.data.musicGenLoading || {}
      genLoading2[msgId] = false
      var messages2 = this.data.messages
      for (var j = 0; j < messages2.length; j++) {
        if (messages2[j].id === msgId) {
          messages2[j].genStatus = 'done'
          messages2[j].genResult = result
          break
        }
      }
      this.setData({ messages: messages2, musicGenLoading: genLoading2 })
      this.saveCurrentSession(messages2)
      wx.showToast({ title: '音乐生成任务已提交', icon: 'success', duration: 2000 })
    } catch (err) {
      console.warn('音乐生成失败:', err.message || err)
      var genLoading3 = this.data.musicGenLoading || {}
      genLoading3[msgId] = false
      var messages3 = this.data.messages
      for (var k = 0; k < messages3.length; k++) {
        if (messages3[k].id === msgId) {
          messages3[k].genStatus = 'error'
          messages3[k].genError = err.message || '生成失败'
          break
        }
      }
      this.setData({ messages: messages3, musicGenLoading: genLoading3 })
      wx.showToast({ title: '音乐生成失败: ' + (err.message || '未知错误'), icon: 'none', duration: 3000 })
    }
  },

  appendAiReply(reply, role) {
    const aiMsg = {
      id: Date.now() + 1,
      type: 'assistant',
      roleId: this.data.activeRoleId,
      roleName: role ? role.name : '',
      roleColor: role ? role.color : '#7dd3fc',
      roleIcon: role ? role.icon : 'AI',
      text: reply,
      html: md.parse(reply)
    }
    const updatedMessages = [...this.data.messages, aiMsg]
    this.setData({ messages: updatedMessages, aiLoading: false })
    this.scrollToBottom()
    this.saveCurrentSession(updatedMessages)
  },

  generateReply(roleId) {
    const replies = {
      music: [
        '根据你当前的状态，我推荐一些节奏舒缓、旋律柔和的纯音乐。试试以钢琴或古筝为主的轻音乐，有助于稳定心绪。',
        '大自然的环境音非常适合你现在的状态，比如雨声、海浪声或林间鸟鸣，能让情绪自然平复。',
        '今天适合听些轻快的吉他独奏或室内弦乐，节奏明快但不过分刺激，帮你保持清醒和专注。'
      ],
      fortune: [
        '建议你清理桌面杂物，尤其是左前方区域，保持整洁有利于事业运。',
        '工位后方最好有靠山。如果没有实墙，可以用高背椅或在椅背挂一件深色外套来化解。',
        '今日吉位在东南方，可以在那个方向摆一小盆绿植或一杯清水，有助于气场流通。',
        '今日运势平稳中带有小惊喜，适合处理常规事务和收尾工作。下午三点后能量回升，适合与人沟通。',
        '今天更适合独处和深度思考，避免同时开启太多新方向。傍晚时段是你的能量小高峰。',
        '今天木火较旺，适合推进创造性的工作。注意中午时段容易分心，建议做机械性任务缓冲一下。'
      ]
    }
    const pool = replies[roleId] || replies.music
    return pool[Math.floor(Math.random() * pool.length)]
  },

  scrollToBottom() {
    // 先置0再置大值，确保每次都能触发滚动
    this.setData({ scrollTop: 0 }, () => {
      this.setData({ scrollTop: 99999 })
    })
  },

  saveCurrentSession(messages) {
    const sessions = app.globalData.chatSessions || []
    let sessionId = this.data.currentSessionId
    const role = this.data.roles.find(r => r.id === this.data.activeRoleId)

    if (sessionId) {
      const idx = sessions.findIndex(s => s.id === sessionId)
      if (idx >= 0) {
        sessions[idx].messages = messages
        sessions[idx].roleId = this.data.activeRoleId
        const userMsgs = messages.filter(m => m.type === 'user')
        if (userMsgs.length > 0) {
          sessions[idx].title = userMsgs[0].text.slice(0, 20)
        }
        sessions[idx].roleColor = role ? role.color : '#7dd3fc'
        sessions[idx].roleIcon = role ? role.icon : '💬'
      }
    } else if (messages.length > 0) {
      sessionId = 'session_' + Date.now()
      const userMsgs = messages.filter(m => m.type === 'user')
      const title = userMsgs.length > 0 ? userMsgs[0].text.slice(0, 20) : '新对话'
      sessions.unshift({
        id: sessionId,
        title,
        roleId: this.data.activeRoleId,
        roleColor: role ? role.color : '#7dd3fc',
        roleIcon: role ? role.icon : '💬',
        createdAt: new Date().toLocaleString(),
        messages
      })
      this.setData({ currentSessionId: sessionId, sessionTitle: title })
    }

    app.saveChatSessions(sessions, sessionId)
    this.setData({ chatSessions: sessions, currentSessionId: sessionId })
  },

  onNewChat() {
    this.setData({
      currentSessionId: '',
      sessionTitle: '',
      messages: [],
      inputText: ''
    })
    app.saveChatSessions(app.globalData.chatSessions, '')
  },

  onOpenHistory() {
    const sessions = app.globalData.chatSessions || []
    this.setData({ showHistory: true, chatSessions: sessions })
  },

  onCloseHistory() {
    this.setData({ showHistory: false })
  },

  onSelectSession(e) {
    const ds = e.currentTarget.dataset
    const sessionId = ds.sessionId || ds.sessionid
    if (!sessionId) return
    this.setData({ showHistory: false })
    app.globalData.currentSessionId = sessionId
    wx.setStorageSync('aifs_current_session', sessionId)
    this.loadSession(sessionId)
  },

  onDeleteSession(e) {
    const ds = e.currentTarget.dataset
    const sessionId = ds.sessionId || ds.sessionid
    if (!sessionId) return

    wx.showModal({
      title: '删除对话',
      content: '确定要删除这条对话记录吗？',
      confirmText: '删除',
      confirmColor: '#e05555',
      cancelText: '取消',
      success: (res) => {
        if (!res.confirm) return

        const sessions = (app.globalData.chatSessions || []).filter(s => s.id !== sessionId)

        // 如果删除的是当前会话，切回空态
        if (this.data.currentSessionId === sessionId) {
          this.setData({
            currentSessionId: '',
            sessionTitle: '',
            messages: [],
            inputText: ''
          })
          app.saveChatSessions(sessions, '')
        } else {
          app.saveChatSessions(sessions, app.globalData.currentSessionId)
        }
        this.setData({ chatSessions: sessions })

        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  noop() {}
})

const app = getApp()

// ====== AI 服务：统一封装 chat/completions 调用，返回结构化 JSON ======

const AI_SERVICE = {

  // 获取当前激活的 API 配置
  _getActiveApi() {
    const cfg = app.globalData.apiConfig
    if (!cfg || !cfg.apis || !cfg.apis.length) return null
    return cfg.apis.find(a => a.id === cfg.activeApiId) || cfg.apis[0]
  },

  // 获取图片生成可用的所有 API Key（按优先级排序）
  _getImageApiKeys() {
    const cfg = app.globalData.apiConfig
    if (!cfg || !cfg.apis || !cfg.apis.length) return []
    var keys = []
    var seen = {}
    // 第一优先级：12ai.org 的 key
    for (var i = 0; i < cfg.apis.length; i++) {
      var a = cfg.apis[i]
      if (a.baseUrl && a.baseUrl.indexOf('12ai.org') !== -1 && a.apiKey && !seen[a.apiKey]) {
        seen[a.apiKey] = true
        keys.push(a.apiKey.trim())
      }
    }
    // 第二优先级：当前激活的 key
    var active = this._getActiveApi()
    if (active && active.apiKey && !seen[active.apiKey]) {
      seen[active.apiKey] = true
      keys.push(active.apiKey.trim())
    }
    // 第三优先级：其余所有 key
    for (var j = 0; j < cfg.apis.length; j++) {
      var ak = cfg.apis[j].apiKey
      if (ak && !seen[ak]) {
        seen[ak] = true
        keys.push(ak.trim())
      }
    }
    return keys
  },

  // URL 拼接：去尾斜杠 → 补 /v1
  _resolveEndpoint(baseUrl) {
    const base = baseUrl.trim().replace(/\/+$/, '')
    return base.endsWith('/v1') ? base : base + '/v1'
  },

  // 核心调用
  async chat(systemPrompt, userContent, options = {}) {
    const api = this._getActiveApi()
    if (!api || !api.baseUrl || !api.apiKey) {
      throw new Error('API 未配置：请先在设置中配置 AI API')
    }

    const endpoint = this._resolveEndpoint(api.baseUrl)
    const model = options.model || api.model || 'gpt-5.4-mini'
    const temperature = options.temperature || 0.7
    const maxTokens = options.maxTokens || 2048
    const timeout = options.timeout || 60000

    const messages = []
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt })
    }
    messages.push({ role: 'user', content: userContent })

    return new Promise((resolve, reject) => {
      wx.request({
        url: endpoint + '/chat/completions',
        method: 'POST',
        data: {
          model,
          messages,
          temperature,
          max_tokens: maxTokens
        },
        header: {
          'Authorization': 'Bearer ' + api.apiKey.trim(),
          'Content-Type': 'application/json'
        },
        timeout,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const body = res.data
            const text = body && body.choices && body.choices[0]
              ? (body.choices[0].message && body.choices[0].message.content) || ''
              : ''
            resolve({ text, raw: body, model: body.model || model })
          } else {
            const errMsg = (res.data && res.data.error && res.data.error.message) ||
                           (res.data && res.data.message) ||
                           ('HTTP ' + res.statusCode)
            reject(new Error(errMsg))
          }
        },
        fail: (err) => {
          reject(new Error(err.errMsg || '网络请求失败'))
        }
      })
    })
  },

  // 调用并解析 JSON 返回
  async chatAndParseJSON(systemPrompt, userContent, options = {}) {
    // 在系统提示词后面追加 JSON 输出要求
    const jsonHint = '\n\n请严格按照 JSON 格式输出，不要包含 markdown 代码块标记（如 ```json），直接输出纯 JSON。'
    const fullSystem = (systemPrompt || '') + jsonHint

    const { text } = await this.chat(fullSystem, userContent, options)

    // 尝试解析 JSON
    let cleaned = text.trim()
    // 移除可能的 markdown 代码块
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '')
    }

    try {
      return JSON.parse(cleaned)
    } catch (e) {
      // 尝试提取 JSON 块
      const match = cleaned.match(/\{[\s\S]*\}/)
      if (match) {
        try {
          return JSON.parse(match[0])
        } catch (e2) {
          throw new Error('AI 返回格式异常，无法解析 JSON')
        }
      }
      throw new Error('AI 返回格式异常：' + cleaned.substring(0, 100))
    }
  },

  // 根据名称获取系统提示词内容
  getSystemPrompt(name) {
    return app.getPromptByName(name) || ''
  },

  // ====== 音乐生成（Suno API） ======
  // 参考文档: www.suno-api.io/docs/#/quick-start
  // 端点: POST https://www.suno-api.io/api/music/create
  // 查询: GET  https://www.suno-api.io/api/v1/task/:id
  _getSunoConfig() {
    const cfg = app.globalData.sunoConfig
    return {
      apiKey: (cfg && cfg.apiKey) || 'sk-wevjtUzrPsgE3XKwLgszZ9IjLB33MJvVKO8qHaq2CjTJoE1H',
      baseUrl: (cfg && cfg.baseUrl) || 'https://www.suno-api.io'
    }
  },

  async generateMusic(prompt, options) {
    options = options || {}
    var sunoCfg = this._getSunoConfig()
    var sunoBase = options.sunoBaseUrl || sunoCfg.baseUrl
    var endpoint = sunoBase.trim().replace(/\/+$/, '')
    var apiKey = options.sunoApiKey || sunoCfg.apiKey
    var timeout = options.timeout || 180000
    var customMode = options.customMode !== undefined ? options.customMode : false

    var requestData = {
      customMode: customMode,
      prompt: prompt
    }
    // customMode 时附加 style 和 title
    if (customMode) {
      if (options.style) requestData.style = options.style
      if (options.title) requestData.title = options.title
    }

    return new Promise(function (resolve, reject) {
      wx.request({
        url: endpoint + '/api/music/create',
        method: 'POST',
        data: requestData,
        header: {
          'Authorization': 'Bearer ' + apiKey,
          'Content-Type': 'application/json'
        },
        timeout: timeout,
        success: function (res) {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            var body = res.data
            resolve({
              taskId: body.id || body.task_id || '',
              status: body.status || 'pending',
              audioUrl: body.audio_url || body.song_url || '',
              title: body.title || '',
              raw: body
            })
          } else {
            var errMsg = (res.data && res.data.error && res.data.error.message) ||
                         (res.data && res.data.message) ||
                         ('HTTP ' + res.statusCode)
            reject(new Error(errMsg))
          }
        },
        fail: function (err) {
          reject(new Error(err.errMsg || '音乐生成请求失败'))
        }
      })
    })
  },

  // 查询 Suno 音乐生成任务状态
  async queryMusicTask(taskId, options) {
    options = options || {}
    var sunoCfg = this._getSunoConfig()
    var sunoBase = options.sunoBaseUrl || sunoCfg.baseUrl
    var endpoint = sunoBase.trim().replace(/\/+$/, '')
    var apiKey = options.sunoApiKey || sunoCfg.apiKey
    var timeout = options.timeout || 30000

    return new Promise(function (resolve, reject) {
      wx.request({
        url: endpoint + '/api/v1/task/' + taskId,
        method: 'GET',
        header: {
          'Authorization': 'Bearer ' + apiKey,
          'Content-Type': 'application/json'
        },
        timeout: timeout,
        success: function (res) {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            var body = res.data
            resolve({
              taskId: body.id || body.task_id || taskId,
              status: body.status || 'unknown',
              audioUrl: body.audio_url || body.song_url || '',
              title: body.title || '',
              raw: body
            })
          } else {
            var errMsg = (res.data && res.data.error && res.data.error.message) ||
                         (res.data && res.data.message) ||
                         ('HTTP ' + res.statusCode)
            reject(new Error(errMsg))
          }
        },
        fail: function (err) {
          reject(new Error(err.errMsg || '查询音乐任务失败'))
        }
      })
    })
  },

  // ====== 图片生成（gpt-image-2 via 12API） ======
  async generateImage(prompt, options) {
    options = options || {}
    var keys = this._getImageApiKeys()
    if (!keys.length) {
      throw new Error('API 未配置：请先在设置中配置 12ai.org 的 API')
    }

    var imageBase = 'https://cdn.12ai.org'
    var endpoint = this._resolveEndpoint(imageBase)
    var size = options.size || '1024x1024'
    var quality = options.quality || 'high'
    var n = options.n || 1
    var responseFormat = options.response_format || 'url'
    var timeout = options.timeout || 120000
    var that = this

    // 尝试每个 key，直到成功
    var lastError = null
    for (var ki = 0; ki < keys.length; ki++) {
      var apiKey = keys[ki]
      try {
        var result = await new Promise(function (resolve, reject) {
          wx.request({
            url: endpoint + '/images/generations',
            method: 'POST',
            data: {
              model: 'gpt-image-2',
              prompt: prompt,
              size: size,
              quality: quality,
              n: n,
              response_format: responseFormat
            },
            header: {
              'Authorization': 'Bearer ' + apiKey,
              'Content-Type': 'application/json'
            },
            timeout: timeout,
            success: function (res) {
              if (res.statusCode >= 200 && res.statusCode < 300) {
                var body = res.data
                var images = (body && body.data) || []
                var results = images.map(function (img) {
                  return {
                    url: img.url || '',
                    b64Json: img.b64_json || '',
                    revisedPrompt: img.revised_prompt || ''
                  }
                })
                resolve(results)
              } else {
                var errMsg = (res.data && res.data.error && res.data.error.message) ||
                             (res.data && res.data.message) ||
                             ('HTTP ' + res.statusCode)
                reject(new Error(errMsg))
              }
            },
            fail: function (err) {
              reject(new Error(err.errMsg || '图片生成请求失败'))
            }
          })
        })
        // 成功则返回
        if (result && result.length > 0) return result
      } catch (e) {
        lastError = e
        // 401/403 则尝试下一个 key
        if (e.message && (e.message.indexOf('401') !== -1 || e.message.indexOf('403') !== -1)) {
          continue
        }
        // 其他错误直接抛出
        throw e
      }
    }

    // 所有 key 都失败
    throw new Error(lastError ? lastError.message : '所有API Key均未授权图片生成，请检查12ai.org账户是否开通gpt-image-2模型')
  }
}

module.exports = AI_SERVICE

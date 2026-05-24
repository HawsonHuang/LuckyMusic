/**
 * ====== 音乐搜索服务 ======
 * 调用外部音乐搜索 API，获取真实可播放的音乐资源
 *
 * API: http://114.55.119.188:1234/search
 * 参数: query (搜索关键词), topk (返回数量, 默认10)
 * 返回: { results: [{ id, name, artists, album, url, intro, reason }] }
 */

const MUSIC_SEARCH_API = 'http://114.55.119.188:1234/search'

/**
 * 搜索音乐
 * @param {string} query - 搜索关键词（如：自然音景、钢琴独奏、古筝等）
 * @param {number} topk - 返回数量，默认 10
 * @returns {Promise<Array>} 返回格式化后的曲目列表
 */
function searchMusic(query, topk) {
  topk = topk || 10

  return new Promise((resolve, reject) => {
    wx.request({
      url: MUSIC_SEARCH_API,
      method: 'GET',
      data: { query: query, topk: topk },
      timeout: 10000,
      success: function (res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          var data = res.data
          var results = (data && data.results) || []
          // 格式化为播放器可用的曲目格式
          var tracks = results.map(function (item) {
            return {
              id: item.id || '',
              title: item.name || item.title || '未知曲目',
              artist: item.artists || '',
              album: item.album || '',
              src: item.url || '',
              url: item.url || '',
              intro: item.intro || '',
              reason: item.reason || '',
              fromSearch: true
            }
          })
          resolve(tracks)
        } else {
          reject(new Error('音乐搜索返回异常状态: ' + res.statusCode))
        }
      },
      fail: function (err) {
        reject(new Error(err.errMsg || '音乐搜索服务不可用'))
      }
    })
  })
}

/**
 * 根据多个关键词批量搜索，合并去重结果
 * @param {Array<string>} queries - 搜索关键词列表
 * @param {number} perQuery - 每个关键词的返回数量，默认 5
 * @returns {Promise<Array>}
 */
async function searchMulti(queries, perQuery) {
  perQuery = perQuery || 5
  var allTracks = []
  var seen = {}

  for (var i = 0; i < queries.length; i++) {
    try {
      var tracks = await searchMusic(queries[i], perQuery)
      for (var j = 0; j < tracks.length; j++) {
        var t = tracks[j]
        var key = t.id || t.title
        if (!seen[key]) {
          seen[key] = true
          allTracks.push(t)
        }
      }
    } catch (e) {
      console.warn('音乐搜索「' + queries[i] + '」失败:', e.message || e)
    }
  }

  return allTracks
}

/**
 * 根据音乐描述/风格关键词搜索曲目
 * 这是主要的集成入口：传入 AI 生成的 musicDesc 和 musicTags，返回真实曲目
 *
 * @param {Object} options
 * @param {string} options.musicDesc - AI 生成的音乐方向描述（如：自然音景与轻弦乐类型）
 * @param {Array<string>} options.musicTags - 音乐标签（如：['自然', '弦乐', '清晨']）
 * @param {string} options.primary - 主导状态（舒展/活跃/稳定/沉静/清朗）
 * @param {number} options.topk - 期望返回数量，默认 10
 * @returns {Promise<Array>}
 */
async function searchForMood(options) {
  options = options || {}
  var topk = options.topk || 10
  var queries = []

  // 优先使用 musicTags
  if (options.musicTags && options.musicTags.length > 0) {
    for (var i = 0; i < options.musicTags.length; i++) {
      queries.push(options.musicTags[i])
    }
  }

  // 补充 musicDesc 拆出的关键词
  if (options.musicDesc) {
    // 拆分：按 /、与、、· 空格等分割
    var parts = options.musicDesc.split(/[/、与，, ·\-]+/)
    for (var j = 0; j < parts.length; j++) {
      var p = parts[j].trim()
      if (p && p.length >= 2 && queries.indexOf(p) === -1) {
        queries.push(p)
      }
    }
  }

  // 补充 primary 状态对应的搜索词
  var moodQueries = {
    '舒展': ['清新自然', '轻音乐'],
    '活跃': ['轻快节奏', '电子音乐'],
    '稳定': ['钢琴独奏', '温暖纯音乐'],
    '沉静': ['环境音乐', '冥想放松'],
    '清朗': ['钢琴独奏', '古典轻音乐']
  }
  var mq = moodQueries[options.primary]
  if (mq) {
    for (var k = 0; k < mq.length; k++) {
      if (queries.indexOf(mq[k]) === -1) {
        queries.push(mq[k])
      }
    }
  }

  if (queries.length === 0) {
    queries = ['轻音乐', '纯音乐']
  }

  // 每个 query 取适量结果，避免超过 topk
  var perQuery = Math.max(3, Math.ceil(topk / queries.length))
  return searchMulti(queries.slice(0, 4), perQuery)
}

module.exports = {
  search: searchMusic,
  searchMulti: searchMulti,
  searchForMood: searchForMood
}

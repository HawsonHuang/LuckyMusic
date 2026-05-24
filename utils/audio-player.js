/**
 * ====== 全局音频播放器（单例） ======
 * 跨页面持久化，页面切换不中断播放
 */

let _audio = null
let _callbacks = []

function notify(event, data) {
  _callbacks.forEach(fn => {
    try { fn(event, data) } catch (e) {}
  })
}

const AudioPlayer = {

  // 订阅状态变更（组件 onAttach 时调用）
  subscribe(fn) {
    _callbacks.push(fn)
    return () => {
      _callbacks = _callbacks.filter(f => f !== fn)
    }
  },

  // 当前播放信息
  getState() {
    if (!_audio) {
      return { isPlaying: false, currentTime: 0, duration: 0, src: '', title: '', artist: '' }
    }
    return {
      isPlaying: !_audio.paused,
      currentTime: _audio.currentTime || 0,
      duration: _audio.duration || 0,
      src: _audio.src || '',
      title: _audio._title || '',
      artist: _audio._artist || ''
    }
  },

  formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '00:00'
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
  },

  // 播放音频 URL
  playUrl(url, title, artist) {
    this.stop()
    const audio = wx.createInnerAudioContext()
    audio.src = url
    audio.obeyMuteSwitch = false
    audio._title = title || ''
    audio._artist = artist || ''

    audio.onCanplay(() => {
      notify('canplay', { duration: audio.duration })
    })

    audio.onTimeUpdate(() => {
      notify('timeupdate', {
        currentTime: audio.currentTime,
        duration: audio.duration
      })
    })

    audio.onEnded(() => {
      notify('ended', {})
    })

    audio.onError((err) => {
      notify('error', { errMsg: err.errMsg || '播放失败' })
      wx.showToast({ title: '播放失败: ' + (err.errMsg || '未知'), icon: 'none' })
    })

    audio.onPlay(() => {
      notify('play', {})
    })

    audio.onPause(() => {
      notify('pause', {})
    })

    audio.onStop(() => {
      notify('stop', {})
    })

    _audio = audio
  },

  // 播放曲目对象 { title, src/url, style/artist }
  playTrack(track) {
    if (!track) return
    const url = track.src || track.url
    if (!url) {
      wx.showToast({ title: '暂无音频资源', icon: 'none' })
      return
    }
    this.playUrl(url, track.title || track.name, track.style || track.artist || '')
  },

  // 播放列表 + 起始索引
  playPlaylist(playlist, index) {
    this._playlist = playlist || []
    this._index = index || 0
    notify('indexchange', { index: this._index })
    const track = this._playlist[this._index]
    if (track) this.playTrack(track)
  },

  getPlaylist() {
    return { list: this._playlist || [], index: this._index || 0 }
  },

  playNext() {
    const list = this._playlist || []
    if (list.length === 0) return
    this._index = ((this._index || 0) + 1) % list.length
    this.playTrack(list[this._index])
    this.play()
    notify('indexchange', { index: this._index })
  },

  playPrev() {
    const list = this._playlist || []
    if (list.length === 0) return
    this._index = ((this._index || 0) - 1 + list.length) % list.length
    this.playTrack(list[this._index])
    this.play()
    notify('indexchange', { index: this._index })
  },

  play() {
    if (_audio && _audio.paused) {
      _audio.play()
    }
  },

  toggle() {
    if (!_audio) return
    if (_audio.paused) {
      _audio.play()
    } else {
      _audio.pause()
    }
  },

  seek(ratio) {
    if (!_audio || !_audio.duration) return
    const t = Math.max(0, Math.min(_audio.duration, ratio * _audio.duration))
    _audio.seek(t)
  },

  stop() {
    if (_audio) {
      try { _audio.destroy() } catch (e) {}
      _audio = null
    }
  }
}

module.exports = AudioPlayer

const AudioPlayer = require('../../utils/audio-player')

Component({
  properties: {
    // 外部可传入播放列表
    playlist: {
      type: Array,
      value: [],
      observer() { this.syncExternalPlaylist() }
    },
    currentIndex: {
      type: Number,
      value: 0
    },
    // 是否强制显示
    visible: {
      type: Boolean,
      value: false
    }
  },

  data: {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    currentTimeStr: '00:00',
    durationStr: '00:00',
    progress: 0,
    trackTitle: '',
    trackArtist: '',
    hasTrack: false
  },

  lifetimes: {
    attached() {
      this._unsub = AudioPlayer.subscribe((event, data) => {
        this.onPlayerEvent(event, data)
      })
      // 恢复当前播放状态
      const state = AudioPlayer.getState()
      if (state.src) {
        this.setData({
          trackTitle: state.title || '未知曲目',
          trackArtist: state.artist || '',
          isPlaying: state.isPlaying,
          hasTrack: true
        })
      }
    },
    detached() {
      if (this._unsub) this._unsub()
    }
  },

  methods: {
    onPlayerEvent(event, data) {
      switch (event) {
      case 'canplay':
        this.setData({
          duration: data.duration,
          durationStr: AudioPlayer.formatTime(data.duration),
          hasTrack: true
        })
        break
      case 'timeupdate':
        this.setData({
          currentTime: data.currentTime,
          duration: data.duration || this.data.duration,
          currentTimeStr: AudioPlayer.formatTime(data.currentTime),
          durationStr: AudioPlayer.formatTime(data.duration || this.data.duration),
          progress: data.duration ? (data.currentTime / data.duration) * 100 : 0
        })
        break
      case 'play':
        this.setData({ isPlaying: true })
        // 同步曲目信息（处理 playUrl 直接调用不走 playPlaylist 的情况）
        var state = AudioPlayer.getState()
        if (state.title) {
          this.setData({ trackTitle: state.title, trackArtist: state.artist || '' })
        }
        break
      case 'pause':
        this.setData({ isPlaying: false })
        break
      case 'stop':
        this.setData({ isPlaying: false, progress: 0, currentTimeStr: '00:00' })
        break
      case 'ended':
        this.setData({ isPlaying: false })
        break
      case 'error':
        this.setData({ isPlaying: false })
        break
      case 'indexchange':
        this.updateTrackInfo(data.index)
        break
      }
    },

    syncExternalPlaylist() {
      const { playlist, currentIndex } = this.properties
      if (playlist && playlist.length > 0) {
        AudioPlayer.playPlaylist(playlist, currentIndex)
        this.updateTrackInfo(currentIndex)
      }
    },

    updateTrackInfo(index) {
      const pl = AudioPlayer.getPlaylist()
      const track = pl.list[index]
      if (track) {
        this.setData({
          trackTitle: track.title || track.name || '未知曲目',
          trackArtist: track.style || track.artist || ''
        })
      }
    },

    onPlayToggle() {
      var state = AudioPlayer.getState()
      if (!state.src) {
        // 没有加载过音频，尝试从 playlist 属性加载，然后播放
        var pl = this.properties.playlist
        var idx = this.properties.currentIndex
        if (pl && pl.length > 0) {
          AudioPlayer.playPlaylist(pl, idx)
          this.updateTrackInfo(idx)
          AudioPlayer.play()
        } else {
          wx.showToast({ title: '播放列表为空', icon: 'none' })
        }
        return
      }
      AudioPlayer.toggle()
    },

    onPrev() {
      AudioPlayer.playPrev()
    },

    onNext() {
      AudioPlayer.playNext()
    },

    onSeek(e) {
      const query = this.createSelectorQuery()
      query.select('.player-float__track').boundingClientRect((res) => {
        if (!res) return
        const x = e.detail.x || (e.touches && e.touches[0] && e.touches[0].pageX) || 0
        const ratio = Math.max(0, Math.min(1, (x - res.left) / res.width))
        this.setData({ progress: ratio * 100 })
        AudioPlayer.seek(ratio)
      }).exec()
    }
  }
})

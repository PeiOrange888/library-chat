const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    library: null,
    selectedTag: null,
    customText: '',
    tags: [
      { id: 'exam', icon: '📝', label: '考研/考公' },
      { id: 'coding', icon: '💻', label: '编程学习' },
      { id: 'study', icon: '🎓', label: '期末备考' },
      { id: 'cert', icon: '📋', label: '考证' },
      { id: 'thesis', icon: '📖', label: '写论文' },
      { id: 'humanities', icon: '🌍', label: '人文阅读' },
      { id: 'novel', icon: '📚', label: '小说阅读' },
      { id: 'art', icon: '🎨', label: '艺术/其他' },
      { id: 'help', icon: '🆘', label: '求助', isSpecial: true },
      { id: 'partner', icon: '🤝', label: '求搭子' }
    ]
  },

  onLoad: function() {
    const library = app.globalData.currentLibrary;
    this.setData({ library });
  },

  goBack: function() {
    wx.navigateBack();
  },

  selectTag: function(e) {
    const tag = e.currentTarget.dataset.tag;
    this.setData({ selectedTag: tag });
  },

  onCustomInput: function(e) {
    this.setData({ customText: e.detail.value });
  },

  enterChat: function() {
    const { selectedTag, customText, library } = this.data;
    
    let nickname = `${selectedTag.icon}${selectedTag.label}-匿名用户`;
    if (customText && selectedTag.id !== 'help') {
      nickname = `${selectedTag.icon}${customText}-匿名用户`;
    }

    wx.showLoading({ title: '进入中...' });

    wx.cloud.callFunction({
      name: 'login',
      data: {
        libraryId: library._id,
        tag: selectedTag.id,
        nickname: nickname,
        isHelp: selectedTag.id === 'help'
      }
    }).then(res => {
      wx.hideLoading();
      if (res.result.success) {
        app.setUserSession(res.result.data);
        wx.navigateTo({
          url: '/pages/chat/chat'
        });
      } else {
        wx.showToast({
          title: res.result.message || '进入失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    });
  }
});
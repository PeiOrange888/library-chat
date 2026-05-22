const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    library: null,
    userSession: null,
    messages: [],
    helpMessages: [],
    inputText: '',
    onlineCount: 0,
    scrollToId: '',
    showMenuModal: false,
    messageRef: null
  },

  onLoad: function() {
    const library = app.globalData.currentLibrary;
    const userSession = app.globalData.userSession;
    this.setData({ library, userSession });
    this.loadMessages();
    this.listenMessages();
  },

  onUnload: function() {
    if (this.messageRef) {
      this.messageRef.off();
    }
  },

  goBack: function() {
    this.exitChat();
  },

  showMenu: function() {
    this.setData({ showMenuModal: true });
  },

  hideMenu: function() {
    this.setData({ showMenuModal: false });
  },

  stopPropagation: function() {},

  loadMessages: function() {
    const that = this;
    db.collection('messages').where({
      libraryId: that.data.library._id
    }).orderBy('timestamp', 'desc').limit(20).get().then(res => {
      const messages = res.data.map(msg => ({
        ...msg,
        timeText: that.formatTime(msg.timestamp)
      }));
      that.setData({ messages: messages.reverse() });
      that.scrollToBottom();
    });
  },

  listenMessages: function() {
    const that = this;
    this.messageRef = db.collection('messages').where({
      libraryId: that.data.library._id
    }).orderBy('timestamp', 'desc').limit(1).watch({
      onChange: function(snapshot) {
        if (snapshot.docs.length > 0) {
          const newMsg = snapshot.docs[0];
          const exists = that.data.messages.some(m => m._id === newMsg._id);
          if (!exists) {
            newMsg.timeText = that.formatTime(newMsg.timestamp);
            if (newMsg.type === 'help') {
              that.addHelpMessage(newMsg);
            } else {
              that.setData({
                messages: [...that.data.messages, newMsg]
              });
            }
            that.scrollToBottom();
          }
        }
      },
      onError: function(err) {
        console.error('监听消息失败:', err);
      }
    });
  },

  addHelpMessage: function(msg) {
    const that = this;
    let helpMessages = [...this.data.helpMessages, msg];
    if (helpMessages.length > 5) {
      helpMessages = helpMessages.slice(-5);
    }
    that.setData({ helpMessages });
    setTimeout(() => {
      that.setData({
        helpMessages: that.data.helpMessages.filter(m => m._id !== msg._id)
      });
    }, 5 * 60 * 1000);
  },

  scrollToBottom: function() {
    setTimeout(() => {
      const messages = this.data.messages;
      if (messages.length > 0) {
        this.setData({ scrollToId: 'msg-' + messages[messages.length - 1]._id });
      }
    }, 100);
  },

  onInput: function(e) {
    this.setData({ inputText: e.detail.value });
  },

  sendMessage: function() {
    const { inputText, userSession, library } = this.data;
    if (!inputText.trim()) return;

    wx.showLoading({ title: '发送中...' });

    wx.cloud.callFunction({
      name: 'sendMessage',
      data: {
        sessionId: userSession.sessionId,
        libraryId: library._id,
        content: inputText.trim(),
        type: 'normal',
        nickname: userSession.nickname
      }
    }).then(res => {
      wx.hideLoading();
      if (res.result.success) {
        this.setData({ inputText: '' });
      } else {
        wx.showToast({
          title: res.result.message || '发送失败',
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
  },

  sendHelpMessage: function() {
    wx.showModal({
      title: '发送求助',
      editable: true,
      placeholderText: '请输入您的求助内容...',
      success: (res) => {
        if (res.confirm && res.content) {
          this.sendHelp(res.content);
        }
      }
    });
  },

  sendHelp: function(content) {
    const { userSession, library } = this.data;

    wx.showLoading({ title: '发送中...' });

    wx.cloud.callFunction({
      name: 'sendMessage',
      data: {
        sessionId: userSession.sessionId,
        libraryId: library._id,
        content: content,
        type: 'help',
        nickname: userSession.nickname
      }
    }).then(res => {
      wx.hideLoading();
      if (res.result.success) {
        wx.showToast({ title: '求助已发送', icon: 'success' });
      } else {
        wx.showToast({
          title: res.result.message || '发送失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  sendPartnerMessage: function() {
    wx.showModal({
      title: '求搭子',
      editable: true,
      placeholderText: '想找什么样的学习伙伴？...',
      success: (res) => {
        if (res.confirm && res.content) {
          const { userSession, library } = this.data;
          wx.showLoading({ title: '发送中...' });
          wx.cloud.callFunction({
            name: 'sendMessage',
            data: {
              sessionId: userSession.sessionId,
              libraryId: library._id,
              content: `🤝 求搭子：${res.content}`,
              type: 'normal',
              nickname: userSession.nickname
            }
          }).then(res => {
            wx.hideLoading();
            if (res.result.success) {
              wx.showToast({ title: '已发送', icon: 'success' });
            }
          });
        }
      }
    });
  },

  reportMessage: function(e) {
    const message = e.currentTarget.dataset.message;
    wx.showModal({
      title: '举报消息',
      content: `确定要举报这条消息吗？`,
      success: (res) => {
        if (res.confirm) {
          wx.cloud.callFunction({
            name: 'reportMessage',
            data: {
              sessionId: this.data.userSession.sessionId,
              messageId: message._id,
              reason: '违规内容'
            }
          }).then(res => {
            if (res.result.success) {
              wx.showToast({ title: '举报已提交', icon: 'success' });
            }
          });
        }
      }
    });
  },

  applyPrivateChat: function(e) {
    const targetSessionId = e.currentTarget.dataset.session;
    const { userSession, library } = this.data;

    wx.showModal({
      title: '发起私聊',
      content: '确定要向对方发起私聊申请吗？',
      success: (res) => {
        if (res.confirm) {
          wx.cloud.callFunction({
            name: 'applyPrivateChat',
            data: {
              sessionId: userSession.sessionId,
              targetSessionId: targetSessionId,
              libraryId: library._id
            }
          }).then(res => {
            if (res.result.success) {
              wx.showToast({ title: '申请已发送', icon: 'success' });
            } else {
              wx.showToast({ title: res.result.message, icon: 'none' });
            }
          });
        }
      }
    });
  },

  exitChat: function() {
    wx.showModal({
      title: '退出聊天室',
      content: '确定要退出聊天室吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearSession();
          wx.navigateBack({ delta: 2 });
        }
      }
    });
  },

  clearMessages: function() {
    this.setData({ messages: [], helpMessages: [] });
    wx.showToast({ title: '已清空', icon: 'success' });
  },

  formatTime: function(timestamp) {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }
});
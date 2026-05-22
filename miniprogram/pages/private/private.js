const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    chatId: null,
    targetNickname: '',
    messages: [],
    inputText: '',
    remainingTime: '30:00',
    isExtended: false,
    isWarning: false,
    showEndModal: false,
    scrollToId: '',
    timer: null
  },

  onLoad: function(options) {
    const chatId = options.chatId;
    const targetNickname = options.nickname;
    this.setData({ chatId, targetNickname });
    this.loadMessages();
    this.startTimer();
    this.listenMessages();
  },

  onUnload: function() {
    if (this.data.timer) {
      clearInterval(this.data.timer);
    }
  },

  goBack: function() {
    this.endChat();
  },

  loadMessages: function() {
    const that = this;
    db.collection('private_messages').where({
      chatId: that.data.chatId
    }).orderBy('timestamp', 'asc').get().then(res => {
      const messages = res.data.map(msg => ({
        ...msg,
        isMe: msg.sessionId === app.globalData.userSession.sessionId,
        timeText: that.formatTime(msg.timestamp)
      }));
      that.setData({ messages });
      that.scrollToBottom();
    });
  },

  listenMessages: function() {
    const that = this;
    db.collection('private_messages').where({
      chatId: that.data.chatId
    }).orderBy('timestamp', 'desc').limit(1).watch({
      onChange: function(snapshot) {
        if (snapshot.docs.length > 0) {
          const newMsg = snapshot.docs[0];
          const exists = that.data.messages.some(m => m._id === newMsg._id);
          if (!exists) {
            newMsg.isMe = newMsg.sessionId === app.globalData.userSession.sessionId;
            newMsg.timeText = that.formatTime(newMsg.timestamp);
            that.setData({
              messages: [...that.data.messages, newMsg]
            });
            that.scrollToBottom();
          }
        }
      }
    });
  },

  scrollToBottom: function() {
    setTimeout(() => {
      const messages = this.data.messages;
      if (messages.length > 0) {
        this.setData({ scrollToId: 'msg-' + messages[messages.length - 1]._id });
      }
    }, 100);
  },

  startTimer: function() {
    let seconds = 30 * 60;
    const that = this;

    const updateTimer = () => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      that.setData({
        remainingTime: `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
        isWarning: seconds <= 300
      });

      if (seconds <= 0) {
        that.confirmEndChat();
        return;
      }

      seconds--;
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    this.setData({ timer });
  },

  onInput: function(e) {
    this.setData({ inputText: e.detail.value });
  },

  sendMessage: function() {
    const { inputText, chatId } = this.data;
    if (!inputText.trim()) return;

    const userSession = app.globalData.userSession;

    db.collection('private_messages').add({
      data: {
        chatId: chatId,
        sessionId: userSession.sessionId,
        nickname: userSession.nickname,
        content: inputText.trim(),
        timestamp: Date.now()
      }
    }).then(res => {
      this.setData({ inputText: '' });
    }).catch(err => {
      wx.showToast({ title: '发送失败', icon: 'none' });
    });
  },

  extendChat: function() {
    if (this.data.isExtended) {
      wx.showToast({ title: '已经延长过一次', icon: 'none' });
      return;
    }

    wx.cloud.callFunction({
      name: 'handlePrivateChat',
      data: {
        chatId: this.data.chatId,
        action: 'extend'
      }
    }).then(res => {
      if (res.result.success) {
        this.setData({ 
          isExtended: true,
          remainingTime: '30:00'
        });
        wx.showToast({ title: '已延长30分钟', icon: 'success' });
      }
    });
  },

  endChat: function() {
    this.setData({ showEndModal: true });
  },

  hideEndModal: function() {
    this.setData({ showEndModal: false });
  },

  stopPropagation: function() {},

  confirmEndChat: function() {
    if (this.data.timer) {
      clearInterval(this.data.timer);
    }

    wx.cloud.callFunction({
      name: 'handlePrivateChat',
      data: {
        chatId: this.data.chatId,
        action: 'end'
      }
    }).then(() => {
      wx.navigateBack();
    }).catch(() => {
      wx.navigateBack();
    });
  },

  formatTime: function(timestamp) {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }
});
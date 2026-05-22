App({
  globalData: {
    env: "",
    userSession: null,
    currentLibrary: null,
    messages: [],
    helpMessages: []
  },
  
  onLaunch: function () {
    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
    }
  },
  
  setUserSession: function(session) {
    this.globalData.userSession = session;
  },
  
  setCurrentLibrary: function(library) {
    this.globalData.currentLibrary = library;
  },
  
  clearSession: function() {
    this.globalData.userSession = null;
    this.globalData.currentLibrary = null;
    this.globalData.messages = [];
    this.globalData.helpMessages = [];
  }
});
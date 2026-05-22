const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    hasLocation: false,
    loading: false,
    currentLocation: null,
    libraries: []
  },

  onLoad: function() {
    this.loadLibraries();
  },

  getLocation: function() {
    const that = this;
    wx.getLocation({
      type: 'gcj02',
      success: function(res) {
        that.setData({
          hasLocation: true,
          currentLocation: {
            latitude: res.latitude,
            longitude: res.longitude
          }
        });
        that.loadLibraries();
      },
      fail: function(err) {
        wx.showToast({
          title: '获取位置失败',
          icon: 'none'
        });
      }
    });
  },

  loadLibraries: function() {
    const that = this;
    this.setData({ loading: true });

    db.collection('libraries').where({
      status: 'active'
    }).get().then(res => {
      const libraries = res.data.map(library => {
        const distance = that.calculateDistance(
          that.data.currentLocation?.latitude || library.location.latitude,
          that.data.currentLocation?.longitude || library.location.longitude,
          library.location.latitude,
          library.location.longitude
        );
        return {
          ...library,
          distance: Math.round(distance)
        };
      });

      libraries.sort((a, b) => a.distance - b.distance);
      that.setData({
        libraries: libraries,
        loading: false
      });
    }).catch(err => {
      that.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    });
  },

  calculateDistance: function(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

  selectLibrary: function(e) {
    const library = e.currentTarget.dataset.library;
    
    if (this.data.currentLocation) {
      const distance = this.calculateDistance(
        this.data.currentLocation.latitude,
        this.data.currentLocation.longitude,
        library.location.latitude,
        library.location.longitude
      );

      if (distance > library.range) {
        wx.showToast({
          title: `距离超过${library.range}米`,
          icon: 'none'
        });
        return;
      }
    }

    app.setCurrentLibrary(library);
    wx.navigateTo({
      url: '/pages/identity/identity'
    });
  },

  showAllLibraries: function() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  }
});
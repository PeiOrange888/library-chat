const cloud = require('wx-server-sdk');
cloud.init();
const db = cloud.database();

exports.main = async (event, context) => {
  const { libraryId, tag, nickname, isHelp } = event;
  
  try {
    const sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    await db.collection('chat_sessions').add({
      data: {
        _id: sessionId,
        libraryId: libraryId,
        tag: tag,
        nickname: nickname,
        isHelp: isHelp || false,
        enterTime: Date.now(),
        status: 'active'
      }
    });
    
    return {
      success: true,
      data: {
        sessionId: sessionId,
        nickname: nickname,
        tag: tag,
        isHelp: isHelp || false
      }
    };
  } catch (err) {
    console.error('Login error:', err);
    return {
      success: false,
      message: '登录失败'
    };
  }
};
const cloud = require('wx-server-sdk');
cloud.init();
const db = cloud.database();

exports.main = async (event, context) => {
  const { sessionId, libraryId, content, type, nickname } = event;
  
  try {
    const session = await db.collection('chat_sessions').doc(sessionId).get();
    if (!session.data || session.data.status !== 'active') {
      return { success: false, message: '会话已失效' };
    }

    await db.collection('messages').add({
      data: {
        sessionId: sessionId,
        libraryId: libraryId,
        content: content,
        type: type || 'normal',
        nickname: nickname,
        timestamp: Date.now()
      }
    });

    return { success: true };
  } catch (err) {
    console.error('Send message error:', err);
    return { success: false, message: '发送失败' };
  }
};
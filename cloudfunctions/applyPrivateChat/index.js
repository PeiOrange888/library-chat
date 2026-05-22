const cloud = require('wx-server-sdk');
cloud.init();
const db = cloud.database();

exports.main = async (event, context) => {
  const { sessionId, targetSessionId, libraryId } = event;
  
  try {
    if (sessionId === targetSessionId) {
      return { success: false, message: '不能和自己私聊' };
    }

    const existingChat = await db.collection('private_chats').where({
      libraryId: libraryId,
      $or: [
        { 'userA.sessionId': sessionId, 'userB.sessionId': targetSessionId },
        { 'userA.sessionId': targetSessionId, 'userB.sessionId': sessionId }
      ],
      status: 'active'
    }).get();

    if (existingChat.data.length > 0) {
      return { success: false, message: '已经在私聊中' };
    }

    const userA = await db.collection('chat_sessions').doc(sessionId).get();
    const userB = await db.collection('chat_sessions').doc(targetSessionId).get();

    const applyId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    await db.collection('private_chats').add({
      data: {
        _id: applyId,
        libraryId: libraryId,
        userA: {
          sessionId: sessionId,
          nickname: userA.data.nickname
        },
        userB: {
          sessionId: targetSessionId,
          nickname: userB.data.nickname
        },
        status: 'pending',
        createdAt: Date.now()
      }
    });

    return { success: true, data: { applyId: applyId } };
  } catch (err) {
    console.error('Apply private chat error:', err);
    return { success: false, message: '申请失败' };
  }
};
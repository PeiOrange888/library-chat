const cloud = require('wx-server-sdk');
cloud.init();
const db = cloud.database();

exports.main = async (event, context) => {
  const { sessionId, messageId, reason } = event;
  
  try {
    const report = await db.collection('pending_reports').add({
      data: {
        sessionId: sessionId,
        messageId: messageId,
        reason: reason || '违规内容',
        createdAt: Date.now()
      }
    });

    const reportCount = await db.collection('pending_reports').where({
      messageId: messageId
    }).count();

    if (reportCount.total >= 3) {
      await db.collection('messages').doc(messageId).update({
        data: {
          isReported: true
        }
      });
    }

    return { success: true };
  } catch (err) {
    console.error('Report error:', err);
    return { success: false, message: '举报失败' };
  }
};
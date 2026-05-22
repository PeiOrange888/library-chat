const cloud = require('wx-server-sdk');
cloud.init();
const db = cloud.database();

exports.main = async (event, context) => {
  const { chatId, action, sessionId } = event;
  
  try {
    if (action === 'accept') {
      await db.collection('private_chats').doc(chatId).update({
        data: {
          status: 'active',
          startTime: Date.now(),
          expireTime: Date.now() + 30 * 60 * 1000,
          isExtended: false
        }
      });
      return { success: true };
    }

    if (action === 'reject') {
      await db.collection('private_chats').doc(chatId).update({
        data: {
          status: 'rejected'
        }
      });
      return { success: true };
    }

    if (action === 'extend') {
      const chat = await db.collection('private_chats').doc(chatId).get();
      if (chat.data.isExtended) {
        return { success: false, message: '已经延长过一次' };
      }
      await db.collection('private_chats').doc(chatId).update({
        data: {
          expireTime: Date.now() + 30 * 60 * 1000,
          isExtended: true
        }
      });
      return { success: true };
    }

    if (action === 'end') {
      await db.collection('private_chats').doc(chatId).update({
        data: {
          status: 'ended',
          endedAt: Date.now()
        }
      });
      await db.collection('private_messages').where({
        chatId: chatId
      }).remove();
      return { success: true };
    }

    return { success: false, message: '无效操作' };
  } catch (err) {
    console.error('Handle private chat error:', err);
    return { success: false, message: '操作失败' };
  }
};
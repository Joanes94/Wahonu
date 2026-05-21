const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const { uploadProduct } = require('../config/cloudinary');

router.post('/conversations',                                    protect, ctrl.getOrCreateConversation);
router.get('/conversations',                                     protect, ctrl.getConversations);
router.get('/unread-count',                                      protect, ctrl.getUnreadCount);
router.get('/conversations/:conversationId/messages',            protect, ctrl.getMessages);
router.post('/conversations/:conversationId/messages',           protect, ...uploadProduct.single('image'), ctrl.sendMessage);

module.exports = router;

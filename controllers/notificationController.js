const Notification = require('../models/Notification');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/apiResponse');

exports.getNotifications = catchAsync(async (req, res) => {
  const notifications = await Notification.find({}).sort({ createdAt: -1 }).limit(50);
  return new ApiResponse(true, 'Notifications fetched successfully', notifications).send(res);
});

exports.markAsRead = catchAsync(async (req, res) => {
  const notification = await Notification.findByIdAndUpdate(
    req.params.id,
    { isRead: true },
    { new: true }
  );
  if (!notification) {
    return new ApiResponse(false, 'Notification not found', null, 404).send(res);
  }
  return new ApiResponse(true, 'Notification marked as read', notification).send(res);
});

exports.markAllAsRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ isRead: false }, { isRead: true });
  return new ApiResponse(true, 'All notifications marked as read', null).send(res);
});

exports.deleteNotification = catchAsync(async (req, res) => {
  const notification = await Notification.findByIdAndDelete(req.params.id);
  if (!notification) {
    return new ApiResponse(false, 'Notification not found', null, 404).send(res);
  }
  return new ApiResponse(true, 'Notification deleted successfully', null).send(res);
});

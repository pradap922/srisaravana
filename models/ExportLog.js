const mongoose = require('mongoose');

const exportLogSchema = new mongoose.Schema({
  type: { type: String, required: true },
  exportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  exportedByName: { type: String },
  status: { type: String, default: 'Success' },
}, { timestamps: true });

module.exports = mongoose.model('ExportLog', exportLogSchema);

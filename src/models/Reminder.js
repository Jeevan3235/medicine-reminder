const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  userPhone: { type: String, required: true },     // e.g. "whatsapp:+919876543210"
  medicine:  { type: String, required: true },
  time:      { type: String, required: true },     // 24h format "08:00"
  frequency: { type: String, default: 'daily' },   // "daily" | "twice" | custom
  active:    { type: Boolean, default: true },
  language:  { type: String, default: 'en' },
  retryCount:{ type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Reminder', reminderSchema);
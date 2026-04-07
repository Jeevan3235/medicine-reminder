const Reminder = require('../models/Reminder');
const { sendWhatsApp } = require('./twilioService');
const { scheduleReminder, cancelReminder } = require('../jobs/scheduler');

async function setReminder({ userPhone, medicine, time, frequency, language }) {
  // Save to DB
  const reminder = await Reminder.create({
    userPhone,
    medicine,
    time,
    frequency,
    language
  });

  // Immediately schedule the cron job — no need to wait for next minute scan
  scheduleReminder(reminder);

  return reminder;
}

async function listReminders(userPhone) {
  return Reminder.find({ userPhone, active: true }).sort('time');
}

async function deleteReminder(userPhone, medicine) {
  const reminder = await Reminder.findOneAndUpdate(
    { userPhone, medicine: new RegExp(medicine, 'i'), active: true },
    { active: false },
    { new: true }
  );

  // Cancel the live cron job immediately
  if (reminder) {
    cancelReminder(reminder._id);
  }

  return reminder;
}

module.exports = { setReminder, listReminders, deleteReminder };
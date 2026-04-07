const cron = require('node-cron');
const { sendWhatsApp, makeCall } = require('../services/twilioService');

const activeJobs = new Map();
const pendingReminders = new Map();

function scheduleReminder(reminder, options = {}) {
  const silent = options.silent || false;

  const [hour, minute] = reminder.time.split(':');
  const cronExpression = `${minute} ${hour} * * *`;

  const id = reminder._id
    ? reminder._id.toString()
    : `${reminder.medicine}-${reminder.time}-${reminder.userPhone}`;

  if (activeJobs.has(id)) {
    activeJobs.get(id).stop();
  }

  const job = cron.schedule(
    cronExpression,
    async () => {
      if (!silent) console.log(`🔔 Reminder for ${reminder.medicine}`);

      await sendWhatsApp(
        reminder.userPhone,
        `💊 Time to take your *${reminder.medicine}*!\nReply *TAKEN* after taking it.`
      );

      pendingReminders.set(reminder.userPhone, reminder.medicine);

      let attempts = 0;

      const interval = setInterval(async () => {
        if (!pendingReminders.has(reminder.userPhone) || attempts >= 3) {
          clearInterval(interval);
          return;
        }

        attempts++;

        let message = `⚠️ Reminder ${attempts}: You missed your *${reminder.medicine}*.\nReply TAKEN.`;

        if (attempts === 3) {
          message += `\n\n🚨 URGENT! Calling you now...`;

          await sendWhatsApp(reminder.userPhone, message);

          await makeCall(reminder.userPhone); // 📞 CALL
          return;
        }

        await sendWhatsApp(reminder.userPhone, message);
      }, 5 * 60 * 1000); // 5 minutes
    },
    {
      timezone: process.env.TIMEZONE || 'Asia/Kolkata'
    }
  );

  activeJobs.set(id, job);

  if (!silent) console.log(`✅ Scheduled ${reminder.medicine} at ${reminder.time}`);
}

function cancelReminder(reminderId) {
  const id = reminderId.toString();
  if (activeJobs.has(id)) {
    activeJobs.get(id).stop();
    activeJobs.delete(id);
  }
}

async function loadAllReminders(options = {}) {
  const Reminder = require('../models/Reminder');
  const reminders = await Reminder.find({ active: true });
  reminders.forEach(reminder => scheduleReminder(reminder, options));
}

module.exports = {
  scheduleReminder,
  cancelReminder,
  loadAllReminders,
  pendingReminders
};
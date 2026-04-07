const express = require('express');
const router = express.Router();
const MessagingResponse = require('twilio').twiml.MessagingResponse;

const { scheduleReminder, cancelReminder, pendingReminders } = require('../jobs/scheduler');
const Reminder = require('../models/Reminder');

router.post('/', async (req, res) => {
    const incomingMsg = req.body.Body.toLowerCase().trim();
    const from = req.body.From;

    console.log("📩 Incoming:", incomingMsg);

    const twiml = new MessagingResponse();

    // ✅ TAKEN
    if (incomingMsg === "taken") {
        pendingReminders.delete(from);
        twiml.message("✅ Great! Stay healthy 💪");
        res.set('Content-Type', 'text/xml');
        return res.send(twiml.toString());
    }

    // ✅ LIST
    if (incomingMsg === "list") {
        const reminders = await Reminder.find({ userPhone: from });

        if (reminders.length === 0) {
            twiml.message("📭 No reminders found.");
        } else {
            let msg = "📅 Your reminders:\n";
            reminders.forEach((r, i) => {
                msg += `${i + 1}. ${r.medicine} - ${r.time}\n`;
            });
            twiml.message(msg);
        }

        res.set('Content-Type', 'text/xml');
        return res.send(twiml.toString());
    }

    // ✅ CANCEL
    if (incomingMsg.startsWith("cancel")) {
        const med = incomingMsg.replace("cancel", "").trim();

        const reminder = await Reminder.findOne({
            userPhone: from,
            medicine: med
        });

        if (!reminder) {
            twiml.message("❌ Reminder not found.");
        } else {
            cancelReminder(reminder._id);
            await Reminder.deleteOne({ _id: reminder._id });
            twiml.message(`🗑️ Cancelled ${med}`);
        }

        res.set('Content-Type', 'text/xml');
        return res.send(twiml.toString());
    }

    // ✅ CREATE REMINDER

    const medicineMatch = incomingMsg.match(/take (.+?) at/);
    const medicine = medicineMatch ? medicineMatch[1] : "medicine";

    const timeMatch = incomingMsg.match(/at (\d{1,2})(?::(\d{2}))?\s?(am|pm)/);

    let time24 = null;

    if (timeMatch) {
        let hour = parseInt(timeMatch[1]);
        let minute = timeMatch[2] ? timeMatch[2] : "00";
        let period = timeMatch[3];

        if (period === 'pm' && hour !== 12) hour += 12;
        if (period === 'am' && hour === 12) hour = 0;

        time24 = `${hour.toString().padStart(2, '0')}:${minute}`;
    }

    if (!time24) {
        twiml.message("❌ Use: take dolo at 7 PM or 7:05 PM");
        res.set('Content-Type', 'text/xml');
        return res.send(twiml.toString());
    }

    const newReminder = new Reminder({
        medicine,
        time: time24,
        userPhone: from
    });

    await newReminder.save();
    scheduleReminder(newReminder);

    twiml.message(`✅ Reminder set for ${medicine} at ${time24}`);

    res.set('Content-Type', 'text/xml');
    res.send(twiml.toString());
});

module.exports = router;
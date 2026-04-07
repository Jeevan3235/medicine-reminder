require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db');
const webhookRouter = require('./routes/webhook');
const { loadAllReminders } = require('./jobs/scheduler');
const { makeCall } = require('./services/twilioService'); // for testing

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Fixed voice route
app.all('/voice', (req, res) => {
  res.type('text/xml');
  res.send(`
    <Response>
      <Say voice="alice">
        This is your medicine reminder. Please take your medicine immediately.
      </Say>
    </Response>
  `);
});

// Optional test call route
app.get('/test-call', async (req, res) => {
  await makeCall('whatsapp:+919676599325'); // your number
  res.send('📞 Calling...');
});

// Webhook routes
app.use('/webhook', webhookRouter);

const PORT = process.env.PORT || 3000;

(async () => {
  await connectDB();

  // Load all reminders silently (no console logs)
  await loadAllReminders({ silent: true });

  // Start server silently
  app.listen(PORT);
})();
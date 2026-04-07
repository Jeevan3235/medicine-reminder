require('dotenv').config();
const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ✅ WhatsApp message
async function sendWhatsApp(to, body) {
  try {
    const msg = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to,
      body
    });
    console.log('Message sent:', msg.sid);
    return { success: true };
  } catch (err) {
    console.error('Twilio send error:', err.message);
    return { success: false };
  }
}

// ✅ 📞 CALL FEATURE
async function makeCall(to) {
  try {
    await client.calls.create({
      url: `${process.env.BASE_URL}/voice`,
      to: to.replace('whatsapp:', ''),
      from: process.env.TWILIO_PHONE_NUMBER
    });
    console.log("📞 Calling user...");
  } catch (err) {
    console.error("Call failed:", err.message);
  }
}

module.exports = { sendWhatsApp, makeCall };
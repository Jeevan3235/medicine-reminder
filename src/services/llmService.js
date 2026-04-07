require('dotenv').config();

const SYSTEM_PROMPT = `
You are a medicine reminder parser. Extract structured data from user messages.
Return ONLY valid JSON with this exact shape, no extra text, no markdown:
{
  "intent": "set",
  "medicine": "medicine name here",
  "time": "HH:MM in 24h format",
  "frequency": "daily",
  "language": "en",
  "confirmationText": "Reminder set for medicine at time daily"
}

Rules:
- For LIST or "show reminders" → return: {"intent":"list","medicine":null,"time":null,"frequency":null,"language":"en","confirmationText":""}
- For DELETE → return: {"intent":"delete","medicine":"name","time":null,"frequency":null,"language":"en","confirmationText":""}
- For anything else → return: {"intent":"unknown","medicine":null,"time":null,"frequency":null,"language":"en","confirmationText":""}
- Time mappings: morning=08:00, afternoon=13:00, evening=18:00, night=21:00, noon=12:00
- Always reply in the same language the user wrote in
- Return ONLY the JSON object, nothing else
`;

async function parseMessage(userMessage) {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0,
        max_tokens: 300
      })
    });

    const data = await response.json();

    // Debug log to see what Groq returns
    console.log('Groq response:', JSON.stringify(data));

    if (!data.choices || !data.choices[0]) {
      console.error('Groq error:', data);
      return { intent: 'unknown', medicine: null, time: null, confirmationText: 'Sorry, I could not understand that.' };
    }

    const content = data.choices[0].message.content;
    console.log('Groq content:', content);

    // Clean markdown if present
    const clean = content.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);

  } catch (err) {
    console.error('parseMessage error:', err.message);
    return { intent: 'unknown', medicine: null, time: null, confirmationText: 'Sorry, something went wrong.' };
  }
}

module.exports = { parseMessage };
// This file handles the PitWall LLM chat feature (powered by Google's Gemini API).
// Mounted at /chat in backend/server.js,
// so this route is reached at POST http://localhost:8080/chat

import express from 'express';

const router = express.Router();

// Forwards the user's message to Gemini with a system prompt that keeps replies focused on motorsports,
// then sends Gemini's reply back to the frontend
router.post('/', async(request, response) => {
    try{
        const userMessage = request.body.message;

        // the model does not know today's date by itself, so it is given here to stop it treating past seasons as upcoming
        const today = new Date().toDateString();

        const promptText = 'You are PitWall, a knowledgeable motorsport assistant for MotorTalk - a social network for WEC, F1 and MotoGP fans. ' +
            `Today's date is ${today}. Your knowledge may be out of date: for schedules, results or standings after your training data, ` +
            'say clearly that you are not certain and suggest checking the official series website instead of guessing. ' +
            'Assume the user already knows what F1, WEC and MotoGP are - never explain the basics. Keep responses concise and conversational, maximum 3-4 sentences. ' +
            'Only answer questions about motorsport. If asked about anything else, politely redirect. User question: ' + userMessage;

        const geminiResponse = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': process.env.GEMINI_API_KEY
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: promptText
                        }]
                    }]
                })
            }
        );

        // Gemini's response is nested a few levels deep
        // The code below pulls out just the reply text
        const data = await geminiResponse.json();
        const reply = data.candidates[0].content.parts[0].text;

        response.json({ success: true, reply: reply });
    } catch(error){
        console.error('Gemini error:', error);
        response.json({ success: false, message: 'Chat failed' });
    }
});

export default router;
// API Configuration
// ⚠️ REPLACE WITH YOUR OWN API KEYS! Get them from:
// Deepgram: https://console.deepgram.com/
// OpenAI: https://platform.openai.com/api-keys
const DEEPGRAM_API_KEY = 'YOUR_DEEPGRAM_API_KEY_HERE';
const OPENAI_API_KEY = 'YOUR_OPENAI_API_KEY_HERE';

let selectedVoice = 'aura-luna-en';
let currentAudio = null;
let isSpeaking = false;
let currentQuestion = null;
let currentIndex = 0;
let completedCount = 0;

// ========================================
// DEEPGRAM TEXT-TO-SPEECH
// ========================================
async function synthesizeSpeech(text) {
    const url = `https://api.deepgram.com/v1/speak?model=${selectedVoice}`;
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Token ${DEEPGRAM_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text: text })
        });

        if (!response.ok) {
            throw new Error(`Deepgram API Error: ${response.status}`);
        }

        const audioBlob = await response.blob();
        return URL.createObjectURL(audioBlob);

    } catch (error) {
        console.error('Deepgram Error:', error);
        return null;
    }
}

async function playSpeech(text) {
    stopSpeaking();
    
    document.getElementById('avatar').classList.add('speaking');
    isSpeaking = true;

    const audioUrl = await synthesizeSpeech(text);
    
    if (audioUrl) {
        currentAudio = new Audio(audioUrl);
        currentAudio.onended = () => stopSpeaking();
        currentAudio.onerror = () => stopSpeaking();
        await currentAudio.play();
    } else {
        stopSpeaking();
    }
}

function stopSpeaking() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    document.getElementById('avatar').classList.remove('speaking');
    isSpeaking = false;
}

function changeVoice() {
    selectedVoice = document.getElementById('voiceSelect').value;
}

// ========================================
// OPENAI GPT-4 CHAT
// ========================================
async function callOpenAI(prompt) {
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: [
                    {
                        role: 'system',
                        content: `You are an enthusiastic, motivating AI interview coach! 🎯 

Your personality:
- Energetic and encouraging (use emojis!)
- Break down complex ideas simply
- Give "aha moment" insights
- Use analogies and real-world examples
- Celebrate understanding ("That's exactly right!")
- Make learning fun and engaging

Keep responses conversational, punchy, and under 120 words. Sound like a smart friend, not a textbook!`
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 500
            })
        });

        if (!response.ok) {
            throw new Error(`OpenAI API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;

    } catch (error) {
        console.error('OpenAI Error:', error);
        return `Sorry, I encountered an error: ${error.message}. Please check your API key.`;
    }
}

async function askAI(type) {
    const prompts = {
        'explain': `Question: "${currentQuestion.question}"\n\nExplain the key approach and intuition needed to solve this problem. Keep it concise.`,
        'similar': `Question: "${currentQuestion.question}"\n\nWhat are similar problem patterns or related puzzle types? Give 2-3 examples.`,
        'breakdown': `Question: "${currentQuestion.question}"\n\nProvide a step-by-step breakdown of how to solve this problem.`,
        'common_mistakes': `Question: "${currentQuestion.question}"\n\nWhat are common mistakes people make when solving this problem?`
    };

    addChatMessage('user', getPromptTitle(type));
    showTypingIndicator();

    const response = await callOpenAI(prompts[type]);
    removeTypingIndicator();
    addChatMessage('ai', response);
    
    // Read the response aloud
    playSpeech(response);
}

function getPromptTitle(type) {
    const titles = {
        'explain': '📖 Explain this problem approach',
        'similar': '🔍 Show similar problem patterns',
        'breakdown': '📊 Break down step-by-step',
        'common_mistakes': '⚠️ Common mistakes to avoid'
    };
    return titles[type];
}

async function sendChat() {
    const input = document.getElementById('chatInput');
    const userMessage = input.value.trim();
    
    if (!userMessage) return;
    
    input.value = '';
    addChatMessage('user', userMessage);
    showTypingIndicator();

    const prompt = `Question: "${currentQuestion.question}"\n\nUser asks: "${userMessage}"\n\nProvide a helpful, concise answer.`;
    
    const response = await callOpenAI(prompt);
    removeTypingIndicator();
    addChatMessage('ai', response);
    
    // Read the response aloud
    playSpeech(response);
}

function addChatMessage(type, message) {
    const chatBox = document.getElementById('chatBox');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${type}`;
    messageDiv.textContent = message;
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function showTypingIndicator() {
    const chatBox = document.getElementById('chatBox');
    const indicator = document.createElement('div');
    indicator.className = 'chat-message ai typing-indicator';
    indicator.id = 'typingIndicator';
    indicator.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    chatBox.appendChild(indicator);
    chatBox.scrollTop = chatBox.scrollHeight;
    
    document.getElementById('avatar').classList.add('thinking');
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
    document.getElementById('avatar').classList.remove('thinking');
}

// ========================================
// INTERVIEW FLOW
// ========================================
function startInterview() {
    currentIndex = 0;
    completedCount = 0;
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('interviewScreen').classList.remove('hidden');
    loadQuestion();
}

function loadQuestion() {
    if (currentIndex >= questions.length) {
        endInterview();
        return;
    }

    currentQuestion = questions[currentIndex];
    
    document.getElementById('questionNum').textContent = currentIndex + 1;
    document.getElementById('currentNumber').textContent = currentIndex + 1;
    document.getElementById('questionText').textContent = currentQuestion.question;
    
    const difficultyBadge = document.getElementById('difficultyBadge');
    difficultyBadge.className = `difficulty difficulty-${currentQuestion.difficulty}`;
    difficultyBadge.textContent = currentQuestion.difficulty === 1 ? 'Easy' : 
                                  currentQuestion.difficulty === 2 ? 'Medium' : 'Hard';

    document.getElementById('hintBox').classList.add('hidden');
    document.getElementById('answerBox').classList.add('hidden');
    document.getElementById('hintText').textContent = currentQuestion.hint;
    document.getElementById('answerText').textContent = currentQuestion.answer;

    // Clear chat for new question
    const chatBox = document.getElementById('chatBox');
    chatBox.innerHTML = '<div class="chat-message system">💭 Ready to help with this question!</div>';

    // Auto-read question
    setTimeout(() => speakQuestion(), 800);
}

function speakQuestion() {
    const text = `Question ${currentIndex + 1}. ${currentQuestion.question}`;
    playSpeech(text);
}

function speakAnswer() {
    const text = `The answer is: ${currentQuestion.answer}`;
    playSpeech(text);
}

function showHint() {
    document.getElementById('hintBox').classList.remove('hidden');
    playSpeech(`Here's a hint: ${currentQuestion.hint}`);
}

function showAnswer() {
    document.getElementById('answerBox').classList.remove('hidden');
}

function nextQuestion() {
    stopSpeaking();
    completedCount++;
    document.getElementById('completedCount').textContent = completedCount;
    currentIndex++;
    loadQuestion();
}

function endInterview() {
    stopSpeaking();
    document.getElementById('interviewScreen').classList.add('hidden');
    document.getElementById('completionScreen').classList.remove('hidden');
    document.getElementById('finalCount').textContent = completedCount;
    
    playSpeech(`Congratulations! You completed ${completedCount} questions. Excellent work!`);
}

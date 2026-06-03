// API keys: app_local.js (dev) or Settings → saved on device (deployed PWA)
function loadAppConfig() {
    const cfg = {};
    try {
        const stored = localStorage.getItem('puzzleCoach_keys');
        if (stored) Object.assign(cfg, JSON.parse(stored));
    } catch (_) { /* ignore */ }
    if (window.APP_CONFIG) Object.assign(cfg, window.APP_CONFIG);
    return cfg;
}

let appConfig = loadAppConfig();

function refreshAppConfig() {
    appConfig = loadAppConfig();
}

function getDeepgramKey() {
    return (appConfig.DEEPGRAM_API_KEY || '').trim();
}

function getOpenAIKey() {
    return (appConfig.OPENAI_API_KEY || '').trim();
}

function hasOpenAIKey() {
    const k = getOpenAIKey();
    return k.length > 10 && !k.includes('YOUR_');
}

function hasDeepgramKey() {
    const k = getDeepgramKey();
    return k.length > 10 && !k.includes('YOUR_');
}

const DIFFICULTY_LABELS = {
    1: 'Easy',
    2: 'Medium',
    3: 'Hard',
    4: 'Deadly',
    5: 'Deadly'
};

const CATEGORY_LABELS = {
    probability: 'Probability',
    strategy: 'Strategy',
    discrete: 'Discrete',
    logic: 'Logic',
    geometry: 'Geometry',
    general: 'General'
};

let selectedVoice = 'aura-luna-en';
let currentAudio = null;
let isSpeaking = false;
let currentQuestion = null;
let currentIndex = 0;
let completedCount = 0;
let activeQueue = [];
let sessionFilters = { difficulty: 'all', category: 'all', mode: 'ordered' };
let pendingAttachment = null;
let isListening = false;
let mediaRecorder = null;
let recordChunks = [];
let speechRecognition = null;

// Merge question banks
const allQuestionsRaw = typeof brainstellarAll !== 'undefined'
    ? [...questions, ...brainstellarAll]
    : [...questions];

function inferCategory(q) {
    if (q.category) return q.category;
    const text = `${q.question} ${q.hint || ''}`.toLowerCase();
    if (/probability|chance|coin|dice|random|expected|percent|bayes|monty|birthday|geometric/.test(text)) return 'probability';
    if (/prisoner|pirate|game|vote|split|duel|nim|strategy|payoff/.test(text)) return 'strategy';
    if (/domino|tile|graph|binary|modulo|divisor|perfect square|prisoner.*hat/.test(text)) return 'discrete';
    if (/angle|cube|square|circle|triangle|geometry|diagonal|radius/.test(text)) return 'geometry';
    if (/guard|truth|lie|logic|photo|father|witch|switch/.test(text)) return 'logic';
    return 'general';
}

function enrichQuestion(q) {
    return {
        ...q,
        category: inferCategory(q),
        tier: q.difficulty <= 1 ? 1 : q.difficulty <= 2 ? 2 : q.difficulty <= 3 ? 3 : 4
    };
}

const allQuestions = allQuestionsRaw.map(enrichQuestion);

// ========================================
// TEXT-TO-SPEECH (Deepgram + browser fallback)
// ========================================
async function synthesizeSpeech(text) {
    if (!hasDeepgramKey()) {
        return null;
    }

    const url = `https://api.deepgram.com/v1/speak?model=${selectedVoice}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Token ${getDeepgramKey()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text })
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

function speakWithBrowser(text) {
    return new Promise((resolve) => {
        if (!window.speechSynthesis) {
            resolve();
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();
        window.speechSynthesis.speak(utterance);
    });
}

async function playSpeech(text) {
    stopSpeaking();

    const avatar = document.getElementById('avatar');
    if (avatar) avatar.classList.add('speaking');
    isSpeaking = true;

    const audioUrl = await synthesizeSpeech(text);

    if (audioUrl) {
        currentAudio = new Audio(audioUrl);
        currentAudio.onended = () => stopSpeaking();
        currentAudio.onerror = () => stopSpeaking();
        try {
            await currentAudio.play();
        } catch {
            await speakWithBrowser(text);
            stopSpeaking();
        }
    } else {
        await speakWithBrowser(text);
        stopSpeaking();
    }
}

function stopSpeaking() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
    const avatar = document.getElementById('avatar');
    if (avatar) avatar.classList.remove('speaking');
    isSpeaking = false;
}

function changeVoice() {
    selectedVoice = document.getElementById('voiceSelect').value;
    const labels = {
        'aura-luna-en': 'Luna - Warm & Friendly',
        'aura-asteria-en': 'Asteria - Professional',
        'aura-stella-en': 'Stella - Energetic'
    };
    const labelEl = document.getElementById('voiceLabel');
    if (labelEl) {
        labelEl.textContent = labels[selectedVoice] || 'AI Voice Coach';
    }
}

// ========================================
// DEEPGRAM SPEECH-TO-TEXT (voice questions)
// ========================================
async function transcribeWithDeepgram(audioBlob) {
    if (!hasDeepgramKey()) {
        return null;
    }
    const url = 'https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&punctuate=true';
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Token ${getDeepgramKey()}`,
                'Content-Type': audioBlob.type || 'audio/webm'
            },
            body: audioBlob
        });
        if (!response.ok) {
            throw new Error(`Deepgram STT: ${response.status}`);
        }
        const data = await response.json();
        return data.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() || '';
    } catch (err) {
        console.error('Deepgram STT:', err);
        return null;
    }
}

function startBrowserDictation() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert('Voice not supported in this browser. Try Chrome, or add Deepgram key in Settings.');
        return;
    }
    speechRecognition = new SpeechRecognition();
    speechRecognition.lang = 'en-US';
    speechRecognition.interimResults = true;
    speechRecognition.continuous = false;

    const input = document.getElementById('chatInput');
    const voiceBtn = document.getElementById('voiceInputBtn');
    isListening = true;
    if (voiceBtn) voiceBtn.classList.add('listening');

    speechRecognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
        }
        if (input) input.value = transcript;
    };
    speechRecognition.onend = () => stopVoiceUI();
    speechRecognition.onerror = () => stopVoiceUI();
    speechRecognition.start();
}

async function startDeepgramRecording() {
    if (!navigator.mediaDevices?.getUserMedia) {
        startBrowserDictation();
        return;
    }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordChunks = [];
        mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) recordChunks.push(e.data);
        };
        mediaRecorder.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop());
            const blob = new Blob(recordChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
            const input = document.getElementById('chatInput');
            if (input) input.placeholder = 'Transcribing with Deepgram...';
            let text = await transcribeWithDeepgram(blob);
            if (!text) {
                startBrowserDictation();
                return;
            }
            if (input) {
                input.value = text;
                input.placeholder = 'Type, paste screenshot (Ctrl+V), or tap mic...';
            }
            stopVoiceUI();
        };
        mediaRecorder.start();
        isListening = true;
        const voiceBtn = document.getElementById('voiceInputBtn');
        if (voiceBtn) voiceBtn.classList.add('listening');
    } catch (err) {
        console.error(err);
        startBrowserDictation();
    }
}

function stopVoiceUI() {
    isListening = false;
    const voiceBtn = document.getElementById('voiceInputBtn');
    if (voiceBtn) voiceBtn.classList.remove('listening');
    const input = document.getElementById('chatInput');
    if (input) input.placeholder = 'Type, paste screenshot (Ctrl+V), or tap mic to ask when stuck...';
}

function toggleVoiceInput() {
    if (isListening) {
        if (speechRecognition) {
            speechRecognition.stop();
            speechRecognition = null;
        }
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
        }
        stopVoiceUI();
        return;
    }

    if (hasDeepgramKey()) {
        startDeepgramRecording();
    } else {
        startBrowserDictation();
    }
}

// ========================================
// OPENAI GPT-4 CHAT (+ vision for screenshots)
// ========================================
async function callOpenAI({ prompt, detailed = false, imageDataUrl = null }) {
    if (!hasOpenAIKey()) {
        return 'Add your OpenAI key: tap ⚙️ Settings (top right) and save keys on this device.';
    }

    const systemQuick = `You are a quant interview coach. Be clear and concise (under 120 words). Focus on intuition.`;
    const systemDetailed = `You are an expert quant interview coach. The student is STUCK and needs a thorough explanation.
Structure your answer with:
1) Restate the puzzle in simple words
2) Key insight / trick
3) Step-by-step reasoning (numbered)
4) Final answer check
5) One similar interview pattern
Use plain language. Up to 400 words. Be encouraging but precise.`;

    let userContent;
    if (imageDataUrl) {
        userContent = [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageDataUrl, detail: 'high' } }
        ];
    } else {
        userContent = prompt;
    }

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${getOpenAIKey()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: [
                    { role: 'system', content: detailed ? systemDetailed : systemQuick },
                    { role: 'user', content: userContent }
                ],
                temperature: 0.7,
                max_tokens: detailed ? 1200 : 500
            })
        });

        if (!response.ok) {
            throw new Error(`OpenAI API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error('OpenAI Error:', error);
        return `Sorry, I encountered an error: ${error.message}. Check ⚙️ Settings and your API key.`;
    }
}

async function askAI(type) {
    const prompts = {
        deep_explain: `Question: "${currentQuestion.question}"\nHint: "${currentQuestion.hint}"\n\nThe student is stuck. Give a full detailed teaching explanation.`,
        explain: `Question: "${currentQuestion.question}"\n\nExplain the key approach and intuition. Keep it concise.`,
        similar: `Question: "${currentQuestion.question}"\n\nGive 2-3 similar puzzle patterns from quant interviews.`,
        breakdown: `Question: "${currentQuestion.question}"\n\nStep-by-step solution breakdown.`,
        common_mistakes: `Question: "${currentQuestion.question}"\n\nCommon mistakes candidates make.`
    };

    const detailed = type === 'deep_explain';
    addChatMessage('user', getPromptTitle(type));
    showTypingIndicator();

    const response = await callOpenAI({ prompt: prompts[type], detailed });
    removeTypingIndicator();
    addChatMessage('ai', response);
    if (!detailed) {
        playSpeech(response);
    } else {
        playSpeech('Here is a detailed explanation. Check the chat panel.');
    }
}

function getPromptTitle(type) {
    const titles = {
        deep_explain: '🎓 Explain in detail (OpenAI)',
        explain: '📖 Quick approach',
        similar: '🔍 Similar patterns',
        breakdown: '📊 Step-by-step',
        common_mistakes: '⚠️ Common mistakes'
    };
    return titles[type];
}

function setAttachment(dataUrl, mime) {
    pendingAttachment = { dataUrl, mime };
    const preview = document.getElementById('attachmentPreview');
    const img = document.getElementById('attachmentImg');
    if (preview && img) {
        img.src = dataUrl;
        preview.classList.remove('hidden');
    }
}

function clearAttachment() {
    pendingAttachment = null;
    const preview = document.getElementById('attachmentPreview');
    if (preview) preview.classList.add('hidden');
}

async function pasteFromClipboard() {
    try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
            const imageType = item.types.find((t) => t.startsWith('image/'));
            if (imageType) {
                const blob = await item.getType(imageType);
                const reader = new FileReader();
                reader.onload = () => setAttachment(reader.result, imageType);
                reader.readAsDataURL(blob);
                return;
            }
        }
        const text = await navigator.clipboard.readText();
        const input = document.getElementById('chatInput');
        if (text && input) {
            input.value = (input.value ? input.value + '\n' : '') + text;
        } else {
            alert('Clipboard has no image. Copy a screenshot first (Win+Shift+S), then tap Paste.');
        }
    } catch (err) {
        alert('Paste failed — use Ctrl+V in the text box, or allow clipboard permission.');
        console.error(err);
    }
}

function handleComposerPaste(event) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
        if (item.type.startsWith('image/')) {
            event.preventDefault();
            const file = item.getAsFile();
            const reader = new FileReader();
            reader.onload = () => setAttachment(reader.result, item.type);
            reader.readAsDataURL(file);
            return;
        }
    }
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
    }
}

async function sendChat() {
    const input = document.getElementById('chatInput');
    const userMessage = input.value.trim();
    const hasImage = !!pendingAttachment;

    if (!userMessage && !hasImage) return;

    const displayMsg = userMessage || '(Screenshot — explain my work)';
    addChatMessage('user', displayMsg, { imageUrl: pendingAttachment?.dataUrl });

    input.value = '';
    const imageDataUrl = pendingAttachment?.dataUrl;
    clearAttachment();

    showTypingIndicator();

    let prompt = `Interview puzzle: "${currentQuestion.question}"\nHint: "${currentQuestion.hint}"\n`;
    if (userMessage) {
        prompt += `Student asks: "${userMessage}"\n`;
    }
    if (imageDataUrl) {
        prompt += `The student pasted a screenshot of their notes/work. Read the image and explain what they did right or wrong, then guide them toward the solution without only giving the final answer.`;
    } else {
        prompt += 'Give a helpful answer.';
    }

    const detailed = userMessage.length > 80 || hasImage;
    const response = await callOpenAI({ prompt, detailed, imageDataUrl });
    removeTypingIndicator();
    addChatMessage('ai', response);
    playSpeech(detailed ? 'Detailed answer is in the chat. I can read a summary if you tap quick explain.' : response);
}

function addChatMessage(type, message, options = {}) {
    const chatBox = document.getElementById('chatBox');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${type}`;

    if (options.imageUrl) {
        const img = document.createElement('img');
        img.className = 'chat-attachment';
        img.src = options.imageUrl;
        img.alt = 'Attached screenshot';
        messageDiv.appendChild(img);
    }

    const textEl = document.createElement('div');
    textEl.className = 'chat-text';
    textEl.textContent = message;
    messageDiv.appendChild(textEl);

    if (type === 'ai' && message) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'chat-copy-btn';
        copyBtn.textContent = '📋 Copy';
        copyBtn.onclick = () => {
            copyText(message);
            copyBtn.textContent = '✓ Copied';
            setTimeout(() => { copyBtn.textContent = '📋 Copy'; }, 1500);
        };
        messageDiv.appendChild(copyBtn);
    }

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
// FILTERS & SESSION
// ========================================
function getFilterValues() {
    const diffEl = document.getElementById('filterDifficulty');
    const catEl = document.getElementById('filterCategory');
    const modeEl = document.getElementById('filterMode');
    const sourceEl = document.getElementById('filterSource');
    return {
        difficulty: diffEl ? diffEl.value : 'all',
        category: catEl ? catEl.value : 'all',
        mode: modeEl ? modeEl.value : 'ordered',
        source: sourceEl ? sourceEl.value : 'all'
    };
}

function buildQueue(filters) {
    let queue = allQuestions.filter((q) => {
        const tier = q.tier;
        const diffOk =
            filters.difficulty === 'all' ||
            (filters.difficulty === 'easy' && tier === 1) ||
            (filters.difficulty === 'medium' && tier === 2) ||
            (filters.difficulty === 'hard' && tier === 3) ||
            (filters.difficulty === 'deadly' && tier === 4);
        const catOk = filters.category === 'all' || q.category === filters.category;
        const sourceOk =
            filters.source === 'all' ||
            (filters.source === 'brainstellar' && q.source === 'brainstellar') ||
            (filters.source === 'classics' && q.source !== 'brainstellar');
        return diffOk && catOk && sourceOk;
    });

    if (filters.mode === 'mix') {
        queue = shuffleArray([...queue]);
    }

    return queue;
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function updateQuestionCountBadge() {
    const el = document.getElementById('totalQuestionBadge');
    if (el) el.textContent = `${allQuestions.length} Questions`;

    const bsCount = allQuestions.filter((q) => q.source === 'brainstellar').length;
    const classicsCount = allQuestions.length - bsCount;
    const sourceEl = document.getElementById('filterSource');
    if (sourceEl) {
        const opts = sourceEl.options;
        if (opts[0]) opts[0].textContent = `All (${allQuestions.length})`;
        if (opts[1]) opts[1].textContent = `Brainstellar only (${bsCount})`;
        if (opts[2]) opts[2].textContent = `Classics only (${classicsCount})`;
    }

    const filtered = document.getElementById('filteredCountLabel');
    if (filtered) {
        const f = getFilterValues();
        const n = buildQueue(f).length;
        filtered.textContent = `${n} puzzles match your filters`;
    }
}

function saveProgress() {
    try {
        localStorage.setItem('puzzleCoach_progress', JSON.stringify({
            completedCount,
            currentIndex,
            filters: sessionFilters
        }));
    } catch (_) { /* ignore */ }
}

// ========================================
// INTERVIEW FLOW
// ========================================
function startInterview() {
    sessionFilters = getFilterValues();
    activeQueue = buildQueue(sessionFilters);

    if (activeQueue.length === 0) {
        alert('No puzzles match these filters. Try Easy/Medium or category "All".');
        return;
    }

    currentIndex = 0;
    completedCount = 0;
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('interviewScreen').classList.remove('hidden');
    document.getElementById('totalInSession').textContent = activeQueue.length;
    loadQuestion();
}

function loadQuestion() {
    if (currentIndex >= activeQueue.length) {
        endInterview();
        return;
    }

    currentQuestion = activeQueue[currentIndex];

    document.getElementById('questionNum').textContent = currentIndex + 1;
    document.getElementById('currentNumber').textContent = currentIndex + 1;
    document.getElementById('questionText').textContent = currentQuestion.question;

    const difficultyBadge = document.getElementById('difficultyBadge');
    const tier = currentQuestion.tier;
    difficultyBadge.className = `difficulty difficulty-${Math.min(tier, 4)}`;
    difficultyBadge.textContent = DIFFICULTY_LABELS[currentQuestion.difficulty] || DIFFICULTY_LABELS[tier];

    const categoryBadge = document.getElementById('categoryBadge');
    if (categoryBadge) {
        categoryBadge.textContent = CATEGORY_LABELS[currentQuestion.category] || 'General';
        categoryBadge.className = `category-tag category-${currentQuestion.category}`;
    }

    const sourceBadge = document.getElementById('sourceBadge');
    if (sourceBadge) {
        if (currentQuestion.source === 'brainstellar') {
            sourceBadge.textContent = 'Brainstellar';
            sourceBadge.className = 'category-tag source-brainstellar';
            sourceBadge.title = currentQuestion.url || '';
            sourceBadge.style.display = 'inline-block';
        } else {
            sourceBadge.textContent = 'Classic';
            sourceBadge.className = 'category-tag source-classic';
            sourceBadge.style.display = 'inline-block';
        }
    }

    document.getElementById('hintBox').classList.add('hidden');
    document.getElementById('answerBox').classList.add('hidden');
    document.getElementById('hintText').textContent = currentQuestion.hint;
    document.getElementById('answerText').textContent = currentQuestion.answer;

    const chatBox = document.getElementById('chatBox');
    chatBox.innerHTML = '<div class="chat-message system">💭 Stuck? Tap 🎤 to ask by voice, paste a screenshot (Ctrl+V), or use Explain in detail.</div>';
    clearAttachment();
    const chatInput = document.getElementById('chatInput');
    if (chatInput) chatInput.value = '';

    setTimeout(() => speakQuestion(), 800);
    saveProgress();
}

function speakQuestion() {
    playSpeech(`Question ${currentIndex + 1}. ${currentQuestion.question}`);
}

function speakAnswer() {
    playSpeech(`The answer is: ${currentQuestion.answer}`);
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
    saveProgress();
}

function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const swUrl = new URL('sw.js', window.location.href).href;
    const scope = new URL('./', window.location.href).href;
    navigator.serviceWorker.register(swUrl, { scope }).catch((err) => {
        console.warn('Service worker registration failed:', err);
    });
}

function openSettings() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    refreshAppConfig();
    document.getElementById('settingsOpenAI').value = getOpenAIKey();
    document.getElementById('settingsDeepgram').value = getDeepgramKey();
    modal.classList.remove('hidden');
}

function closeSettings() {
    document.getElementById('settingsModal')?.classList.add('hidden');
}

function saveSettings() {
    const openai = document.getElementById('settingsOpenAI').value.trim();
    const deepgram = document.getElementById('settingsDeepgram').value.trim();
    localStorage.setItem('puzzleCoach_keys', JSON.stringify({
        OPENAI_API_KEY: openai,
        DEEPGRAM_API_KEY: deepgram
    }));
    refreshAppConfig();
    closeSettings();
    alert('API keys saved on this device. They stay in your browser only.');
}

function initApp() {
    refreshAppConfig();
    if (!hasOpenAIKey()) {
        setTimeout(openSettings, 600);
    }
    updateQuestionCountBadge();
    ['filterDifficulty', 'filterCategory', 'filterMode', 'filterSource'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', updateQuestionCountBadge);
    });

    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.addEventListener('paste', handleComposerPaste);
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendChat();
            }
        });
    }

    registerServiceWorker();
}

document.addEventListener('DOMContentLoaded', initApp);

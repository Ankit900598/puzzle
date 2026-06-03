# 🎯 AI Interview Coach

**Voice-Powered AI Interview Preparation for Quant Puzzles**

Practice interview questions with an intelligent AI coach that speaks to you naturally and provides personalized help!

![AI Interview Coach](https://img.shields.io/badge/AI-Powered-blue) ![Voice](https://img.shields.io/badge/Voice-Deepgram-green) ![OpenAI](https://img.shields.io/badge/AI-GPT--4-purple)

---

## ✨ Features

### 🎙️ **Natural Voice AI**
- **12 Professional Voices** powered by Deepgram AI
- Auto-reads questions aloud
- Reads hints and answers on demand
- Choose from male/female voices with different tones

### 🤖 **Intelligent AI Assistant**
- Powered by **OpenAI GPT-4**
- Get problem-solving approaches explained
- Step-by-step breakdowns
- Similar problem patterns
- Common mistakes to avoid
- **Live chat** - ask anything!

### 📚 **188 Quant Puzzles**
- 89 classic interview questions + **99 puzzles from [Brainstellar](https://brainstellar.com/)** (full site catalog)
- Duplicates vs your original bank are removed automatically (2 skipped: **Half Time**, **Expected Breakup Length**)
- Filter **Brainstellar only** / **Classics only** on the home screen
- Filter by **Easy / Medium / Hard / Deadly**
- Topics: Probability, Strategy, Discrete, Logic, Geometry, General
- **Mixed mode** for random practice sessions
- Complete solutions with hints
- Progress saved in browser

### 💬 **Interactive Chat**
- **Deepgram** reads questions & answers aloud; **STT** for voice questions when you're stuck
- **OpenAI** for quick help or **Explain in detail** (full step-by-step)
- **Paste screenshot** (Ctrl+V or 📋) — GPT-4o vision reads your work
- **Copy** any AI reply; type or speak in the chat box

---

## 🚀 Quick Start

### Option 1: Open Locally
1. Download or clone this repository
2. Copy `app_local.example.js` → `app_local.js` and add your OpenAI key
3. Open `index.html` in your browser (or use a local server)
4. Choose difficulty + topic filters, then **Start Interview**

### 📱 Install on your phone (PWA)
1. Open the site in **Chrome (Android)** or **Safari (iPhone)**
2. **Android:** Menu → *Install app* / *Add to Home screen*
3. **iPhone:** Share → *Add to Home Screen*
4. Opens full-screen like a native app; puzzle content works offline

### Option 2: Run with Local Server
```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx http-server

# Then open: http://localhost:8000
```

---

## 🎮 How to Use

1. **Choose Your Voice**
   - Select from 12 AI voices in the dropdown
   - Each voice has a unique personality

2. **Start the Interview**
   - Click "Start Interview"
   - The AI will read the first question aloud

3. **Get Help When Stuck**
   - Click helper buttons for:
     - Problem approach explanations
     - Step-by-step breakdowns
     - Similar patterns
     - Common mistakes
   - Or type your own question in the chat!

4. **Navigate Questions**
   - "Next Question" to proceed
   - "Show Hint" for a clue
   - "Show Answer" to reveal the solution
   - "Read Answer" to hear it aloud

---

## 🔑 API Keys Setup

Create **`app_local.js`** (gitignored) from the example file:

```bash
cp app_local.example.js app_local.js
```

```javascript
window.APP_CONFIG = {
    OPENAI_API_KEY: 'sk-...',      // required for AI coach
    DEEPGRAM_API_KEY: ''           // optional — leave empty to use free phone/browser TTS
};
```

### Voice options
| Provider | Best for | Notes |
|----------|----------|-------|
| **Browser TTS** (default if no Deepgram) | Mobile, zero cost | Built-in; quality varies by device |
| **Deepgram Aura** | Premium natural voice | 12 voices; needs API key |
| **OpenAI TTS** | Alternative premium voice | Can swap in later if you prefer one vendor |

> ⚠️ **Never commit `app_local.js` or paste keys in GitHub issues.** Rotate keys if exposed.

---

## 🎨 Technologies Used

- **HTML5** - Structure
- **CSS3** - Styling with gradients and animations
- **Vanilla JavaScript** - No frameworks needed
- **Deepgram API** - Text-to-Speech
 - **OpenAI GPT-4o** - Latest and most intelligent model

---

## 📂 Project Structure

```
ai-interview-coach/
├── index.html              # UI + PWA meta
├── app.js                  # Logic, filters, APIs
├── app_local.js            # Your keys (gitignored)
├── app_local.example.js    # Template
├── questions.js            # Core puzzle bank
├── brainstellar-all.js     # Full Brainstellar import (run scripts/scrape_brainstellar.py to refresh)
├── scripts/scrape_brainstellar.py
├── manifest.json           # PWA install
├── sw.js                   # Offline cache
├── icons/                  # App icons
└── README.md
```

Puzzle inspiration also aligned with [Brainstellar](https://brainstellar.com/) albums (Easy, Medium, Hard, Probability, Strategy, etc.).

---

## 🤝 Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Ideas for Contributions:
- Add more questions
- Support for different interview categories (coding, system design, behavioral)
- Save progress locally
- Performance analytics
- Multiple language support

---

## 📝 License

MIT License - feel free to use this project for personal or commercial purposes!

---

## 🙏 Acknowledgments

- **Deepgram** for amazing voice AI
- **OpenAI** for GPT-4 intelligence
- Interview questions sourced from classic quant puzzle collections

---

## 📧 Contact

**Created by:** Ankit  
**GitHub:** [@Ankit900598](https://github.com/Ankit900598)

---

## 🎯 Sample Questions

1. Clock angle problems
2. Logic puzzles (snail climbing, lily pads)
3. Probability (Monty Hall, birthday paradox)
4. Optimization (water jug puzzles)
5. Game theory
6. And many more!

---

## 💡 Tips for Interview Prep

✅ **Try to solve before getting hints**  
✅ **Understand the approach, not just the answer**  
✅ **Use the AI to explore similar patterns**  
✅ **Practice explaining your thought process aloud**  
✅ **Time yourself on harder questions**

---

**Good luck with your interview preparation! 🚀**

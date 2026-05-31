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

### 📚 **89 Quant Puzzles**
- Classic interview questions
- Difficulty levels: Easy, Medium, Hard
- Complete solutions with explanations
- Progress tracking

### 💬 **Interactive Chat**
- Ask the AI coach any question
- Get instant explanations
- AI responses are read aloud automatically
- Chat history for each question

---

## 🚀 Quick Start

### Option 1: Open Locally
1. Download or clone this repository
2. Open `index.html` in your browser
3. Click "Start Interview"
4. That's it! No installation needed.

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

The app requires two API keys:

### 1. Deepgram (Text-to-Speech)
- Sign up at [deepgram.com](https://deepgram.com)
- Get your API key from the console
- Add to `app.js`: `const DEEPGRAM_API_KEY = 'your-key';`

### 2. OpenAI (AI Chat)
- Sign up at [platform.openai.com](https://platform.openai.com)
- Generate an API key
- Add to `app.js`: `const OPENAI_API_KEY = 'your-key';`

> ⚠️ **Important:** Never commit your API keys to public repositories! Use environment variables in production.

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
├── index.html          # Main HTML file
├── app.js              # Application logic & API calls
├── questions.js        # Question database
└── README.md           # This file
```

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

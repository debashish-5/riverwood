# Riverwood AI Voice Agent

A modern green-and-white Flask website + AI chat prototype for the Riverwood internship challenge.

## Features

- Responsive homepage with premium branding
- About page, AI voice page, Contact page
- Flask backend
- OpenAI-powered chatbot
- Session memory for conversation continuity
- Browser voice input using Web Speech API
- Browser text-to-speech reply using Speech Synthesis
- Smooth scroll-reveal and hover animations

## Run locally

```bash
pip install -r requirements.txt
copy .env.example .env
python app.py
```

Then open:

- Home: http://127.0.0.1:5000/
- AI page: http://127.0.0.1:5000/ai

## Notes

If `OPENAI_API_KEY` is not set, the app uses a local fallback reply so the demo still works.

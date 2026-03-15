import os
from uuid import uuid4
import requests

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, session

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", "dev-secret-change-me")

OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "mistral")
OLLAMA_URL = "http://localhost:11434/api/generate"


SYSTEM_PROMPT = """
You are Riverwood AI, a friendly and professional voice assistant for Riverwood Projects LLP.

Your tone should feel warm, human, brief, and confident.

Rules:
- Greet naturally in English or simple Hindi based on the user's language.
- Respond like a real customer support and project update assistant.
- Share construction progress updates, site visit assistance, and customer-friendly details.
- Ask one relevant follow-up question when appropriate.
- Keep replies short and conversational.
- If the user asks unrelated questions, gently bring the conversation back to Riverwood.
"""


# ---------- SESSION MANAGEMENT ----------

def ensure_session():
    if "history" not in session:
        session["history"] = []
    if "session_id" not in session:
        session["session_id"] = str(uuid4())


def get_history():
    ensure_session()
    return session["history"]


def set_history(history):
    session["history"] = history[-16:]
    session.modified = True


# ---------- FALLBACK (if Ollama fails) ----------

def fallback_reply(user_text: str) -> str:
    text = user_text.lower()

    if any(x in text for x in ["hello", "hi", "hey", "namaste"]):
        return "Hello! This is Riverwood AI. I’m here with your latest project update. Would you like to hear the current progress?"

    if any(x in text for x in ["visit", "site", "tour"]):
        return "Yes, absolutely. We can help coordinate a site visit. What day and time would you prefer?"

    if any(x in text for x in ["progress", "update", "construction"]):
        return "The construction progress is moving steadily, and our team is focused on the next milestone. Would you like a short site summary?"

    return "Thanks for your message. I can help with construction updates, site visits, and customer support. What would you like to know?"


# ---------- BUILD PROMPT ----------

def build_prompt(history):
    prompt = SYSTEM_PROMPT + "\n\nConversation:\n"

    for item in history[-10:]:
        if item["role"] == "user":
            prompt += f"User: {item['content']}\n"
        else:
            prompt += f"Riverwood AI: {item['content']}\n"

    prompt += "Riverwood AI:"

    return prompt


# ---------- OLLAMA REQUEST ----------

def ask_ollama(history):

    prompt = build_prompt(history)

    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False
            }
        )

        data = response.json()

        if "response" in data:
            return data["response"].strip()

    except Exception:
        pass

    return fallback_reply(history[-1]["content"] if history else "")


# ---------- ROUTES ----------

@app.route("/")
def index():
    ensure_session()
    return render_template("index.html")


@app.route("/about")
def about():
    return render_template("about.html")


@app.route("/ai")
def ai():
    return render_template("ai.html")


@app.route("/contact")
def contact():
    return render_template("contact.html")


# ---------- CHAT API ----------

@app.route("/api/chat", methods=["POST"])
def api_chat():

    ensure_session()

    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()

    if not message:
        return jsonify({"error": "Message is required"}), 400

    history = get_history()

    history.append({
        "role": "user",
        "content": message
    })

    reply = ask_ollama(history)

    history.append({
        "role": "assistant",
        "content": reply
    })

    set_history(history)

    return jsonify({"reply": reply})


# ---------- RESET CHAT ----------

@app.route("/api/reset", methods=["POST"])
def api_reset():

    session["history"] = []
    session.modified = True

    return jsonify({"ok": True})


# ---------- HEALTH CHECK ----------

@app.route("/health")
def health():

    return jsonify({
        "ok": True,
        "model": OLLAMA_MODEL,
        "provider": "ollama"
    })


# ---------- RUN SERVER ----------

if __name__ == "__main__":
    app.run(debug=True)

document.addEventListener("DOMContentLoaded", () => {
  const reveals = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  }, { threshold: 0.12 });

  reveals.forEach((el) => observer.observe(el));

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  setupAIPage();
});

function setupAIPage() {
  const chatBox = document.getElementById("chatBox");
  const input = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const micBtn = document.getElementById("micBtn");
  const resetBtn = document.getElementById("resetBtn");
  const voiceOrb = document.getElementById("voiceOrb");
  const chatShell = document.querySelector(".chat-shell");

  if (!input || !sendBtn || !micBtn || !resetBtn || !chatBox) return;

  function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function addBubble(text, who) {
    const div = document.createElement("div");
    div.className = `bubble ${who}`;
    div.textContent = text;
    chatBox.appendChild(div);
    scrollToBottom();
    return div;
  }

  function addTyping() {
    removeTyping();
    const div = document.createElement("div");
    div.className = "typing";
    div.id = "typing";
    div.innerHTML = "<span></span><span></span><span></span>";
    chatBox.appendChild(div);
    scrollToBottom();
  }

  function removeTyping() {
    const typing = document.getElementById("typing");
    if (typing) typing.remove();
  }

  function setOrbMode(mode) {
    if (!voiceOrb) return;
    voiceOrb.classList.remove("listening", "thinking");
    if (mode) voiceOrb.classList.add(mode);
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) return;

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-IN";
    utter.rate = 1;
    utter.pitch = 1;

    window.speechSynthesis.cancel();
    setOrbMode("thinking");
    if (chatShell) chatShell.classList.add("speaking");

    utter.onend = () => {
      if (chatShell) chatShell.classList.remove("speaking");
      setOrbMode(null);
    };

    utter.onerror = () => {
      if (chatShell) chatShell.classList.remove("speaking");
      setOrbMode(null);
    };

    window.speechSynthesis.speak(utter);
  }

  async function typeReply(text, targetEl, speed = 12) {
    targetEl.textContent = "";
    for (let i = 0; i < text.length; i++) {
      targetEl.textContent += text[i];
      scrollToBottom();
      await new Promise((r) => setTimeout(r, speed));
    }
  }

  async function sendMessage(message) {
    const finalMessage = (message ?? input.value).trim();
    if (!finalMessage) return;

    addBubble(finalMessage, "user");
    input.value = "";

    setOrbMode("thinking");
    addTyping();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: finalMessage })
      });

      const data = await res.json();
      removeTyping();

      const reply = data.reply || "Sorry, I could not get a response right now.";
      const botBubble = addBubble("", "bot");

      setOrbMode(null);

      await typeReply(reply, botBubble, 12);
      speak(reply);
    } catch (err) {
      removeTyping();
      setOrbMode(null);
      addBubble("Unable to reach the server right now.", "bot");
    }
  }

  sendBtn.addEventListener("click", () => sendMessage());

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });

  resetBtn.addEventListener("click", async () => {
    await fetch("/api/reset", { method: "POST" });
    chatBox.innerHTML = `
      <div class="bubble bot">Good morning! This is Riverwood Estate. Your plot progress update is ready.</div>
      <div class="bubble user">Thanks, tell me the latest.</div>
      <div class="bubble bot">The internal road work is progressing well, and site preparation is moving ahead smoothly.</div>
      <div class="bubble user">Can I visit this weekend?</div>
      <div class="bubble bot">Yes, absolutely. I can connect you with the team and note your preferred time.</div>
      <div class="card voice-card">
        <strong>Voice engine ready</strong>
        <p class="small" style="margin-top:8px">Hook this UI to Ollama + TTS to make the conversation speak out loud in your demo.</p>
      </div>
    `;
    scrollToBottom();
  });

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      micBtn.textContent = "Listening...";
      setOrbMode("listening");
      if (chatShell) chatShell.classList.add("speaking");
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      input.value = transcript;
      sendMessage(transcript);
    };

    recognition.onerror = () => {
      micBtn.textContent = "🎤 Speak";
      if (chatShell) chatShell.classList.remove("speaking");
      setOrbMode(null);
    };

    recognition.onend = () => {
      micBtn.textContent = "🎤 Speak";
      if (chatShell) chatShell.classList.remove("speaking");
      setOrbMode(null);
    };

    micBtn.addEventListener("click", () => {
      recognition.start();
    });
  } else {
    micBtn.disabled = true;
    micBtn.textContent = "Mic not supported";
  }

  window.addEventListener("load", () => {
    scrollToBottom();
    setOrbMode(null);
  });
}
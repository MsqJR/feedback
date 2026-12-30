/**
 * Configure ONE of the two free backends below:
 *
 * Option A (Web3Forms):
 *   1. Go to https://web3forms.com/ and enter your personal email.
 *   2. Paste the access key they email you into `web3formsKey`.
 *
 * Option B (Formspree):
 *   1. Create a form at https://formspree.io/
 *   2. Paste your endpoint URL (e.g. "https://formspree.io/f/abcdefgh") into `formspreeEndpoint`.
 */
const SURVEY_CONFIG = {
  web3formsKey: "693479c3-d4d8-4769-a35f-75a4fecc896f",
  formspreeEndpoint: "",
};

const HIRE_OPTIONS = [
  { value: "Hell yes", label: "Hell yes 🔥" },
  { value: "Yes", label: "Yes 👍" },
  { value: "Maybe", label: "Maybe 🤔" },
  { value: "Probably not", label: "Probably not 😬" },
];

const STEPS = [
  {
    id: "would_hire",
    stepNumber: 1,
    type: "choice",
    tag: "Question 1 of 4",
    question: "Would you hire me or work with me again?",
    sub: "Pick whichever feels most honest—no sugarcoating.",
    placeholder: "Pick one of the options above...",
  },
  {
    id: "why",
    stepNumber: 1,
    type: "text",
    optional: true,
    tag: "Follow-up · Optional",
    question: "Mind sharing why?",
    sub: "What stood out—good or bad—that makes you say that?",
    placeholder: "Type your honest take... (or hit Skip)",
  },
  {
    id: "strength",
    stepNumber: 2,
    type: "text",
    optional: true,
    tag: "Question 2 of 4 · Optional",
    question: "What’s one strength I should definitely keep leaning into?",
    sub: "Something I did well that you’d tell me never to lose in my next role.",
    placeholder: "e.g., problem solving, communication, ownership...",
  },
  {
    id: "blind_spot",
    stepNumber: 3,
    type: "text",
    optional: true,
    tag: "Question 3 of 4 · Optional",
    question: "What’s one blind spot or habit I should work on?",
    sub: "The constructive advice you might not have had the chance to share day-to-day.",
    placeholder: "Be brutally honest—I genuinely appreciate it...",
  },
  {
    id: "topics",
    stepNumber: 4,
    type: "text",
    optional: true,
    tag: "Question 4 of 4 · Optional",
    question: "What topics, tools, or skills should I look more into next?",
    sub: "Technical depth, frameworks, concepts, or books worth investing time in.",
    placeholder: "Topics, technologies, or skills to level up...",
  },
];

// DOM references
const chatScroll = document.getElementById("chat-scroll");
const messagesEl = document.getElementById("messages");
const stepPill = document.getElementById("step-pill");
const progressFill = document.getElementById("progress-fill");
const restartBtn = document.getElementById("restart-btn");
const quickRepliesEl = document.getElementById("quick-replies");
const composerForm = document.getElementById("composer-form");
const composerInput = document.getElementById("composer-input");
const composerHint = document.getElementById("composer-hint");
const skipBtn = document.getElementById("skip-btn");
const sendBtn = document.getElementById("send-btn");
const botcheckEl = document.getElementById("botcheck");

// Peeker puppet references
const peeker = document.getElementById("peeker");
const peekerBtn = document.getElementById("peeker-btn");
const peekerBubble = document.getElementById("peeker-bubble");
const peekerBubbleText = document.getElementById("peeker-bubble-text");
const peekerWaveHand = peekerBubble?.querySelector(".wave-hand");

const PEEKER_GREETINGS = [
  { text: "Hi!", emoji: "👋" },
  { text: "Be brutally honest!", emoji: "😄" },
  { text: "100% anonymous", emoji: "🔒" },
  { text: "Glad we worked together!", emoji: "🙌" },
];

let state = {
  stepIndex: 0,
  phase: "asking", // asking | confirm | submitting | done
  answers: {
    would_hire: "",
    why: "",
    strength: "",
    blind_spot: "",
    topics: "",
  },
};

let greetingIndex = 0;
let waveTimer = null;
let bubbleTimer = null;
let runId = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatScroll.scrollTop = chatScroll.scrollHeight;
  });
}

function autoResizeInput() {
  composerInput.style.height = "auto";
  composerInput.style.height = `${Math.min(composerInput.scrollHeight, 140)}px`;
}

function triggerPeekerWave(message, emoji = "👋", keepBubbleOpen = false) {
  if (!peeker || !peekerBubble || !peekerBubbleText) return;

  peeker.classList.remove("is-tucked");
  peeker.classList.add("is-visible");

  if (message) peekerBubbleText.textContent = message;
  if (peekerWaveHand) peekerWaveHand.textContent = emoji;

  peeker.classList.remove("is-waving");
  void peeker.offsetWidth;
  peeker.classList.add("is-waving");
  peekerBubble.classList.add("is-open");

  clearTimeout(waveTimer);
  waveTimer = setTimeout(() => {
    peeker.classList.remove("is-waving");
  }, 1900);

  clearTimeout(bubbleTimer);
  if (!keepBubbleOpen) {
    bubbleTimer = setTimeout(() => {
      peekerBubble.classList.remove("is-open");
    }, 4200);
  }
}

function updateProgress() {
  if (state.phase === "done") {
    stepPill.textContent = "Done ✓";
    progressFill.style.width = "100%";
    return;
  }
  if (state.phase === "confirm" || state.phase === "submitting") {
    stepPill.textContent = "Ready";
    progressFill.style.width = "92%";
    return;
  }
  const step = STEPS[state.stepIndex];
  const qNum = step ? step.stepNumber : 4;
  stepPill.textContent = `${qNum} / 4`;
  const pct = Math.min(100, Math.round((state.stepIndex / STEPS.length) * 85));
  progressFill.style.width = `${Math.max(8, pct)}%`;
}

function createAssistantRow(contentBuilder, extraClass = "") {
  const row = document.createElement("div");
  row.className = `msg-row is-assistant ${extraClass}`.trim();

  const avatar = document.createElement("img");
  avatar.src = "avatar.jpg";
  avatar.alt = "";
  avatar.className = "msg-avatar";
  avatar.width = 30;
  avatar.height = 30;

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";
  contentBuilder(bubble);

  row.append(avatar, bubble);
  messagesEl.appendChild(row);
  scrollToBottom();
  return row;
}

function appendUserMessage(text, isSkipped = false) {
  const row = document.createElement("div");
  row.className = "msg-row is-user";

  const bubble = document.createElement("div");
  bubble.className = `msg-bubble${isSkipped ? " is-skipped" : ""}`;
  bubble.textContent = text;

  row.appendChild(bubble);
  messagesEl.appendChild(row);
  scrollToBottom();
}

async function showTypingThen(myRunId, delayMs, builder, extraClass = "") {
  const typingRow = createAssistantRow((bubble) => {
    bubble.innerHTML =
      '<div class="typing-dots" aria-label="Typing"><span></span><span></span><span></span></div>';
  });

  await sleep(delayMs);
  if (myRunId !== runId) return;
  typingRow.remove();
  createAssistantRow(builder, extraClass);
}

function setComposerState({
  enabled = false,
  placeholder = "",
  showSkip = false,
  hint = "Anonymous",
  loading = false,
}) {
  composerInput.disabled = !enabled;
  composerInput.placeholder = placeholder;
  composerForm.classList.toggle("is-disabled", !enabled);
  skipBtn.hidden = !showSkip;
  composerHint.textContent = hint;
  sendBtn.classList.toggle("is-loading", loading);
  sendBtn.disabled =
    loading || !enabled || composerInput.value.trim().length === 0;

  if (enabled && window.innerWidth > 640) {
    composerInput.focus();
  }
}

function renderQuickReplies(buttons) {
  quickRepliesEl.innerHTML = "";
  if (!buttons || buttons.length === 0) {
    quickRepliesEl.hidden = true;
    return;
  }

  for (const btnCfg of buttons) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `quick-chip${btnCfg.primary ? " is-primary" : ""}`;
    btn.textContent = btnCfg.label;
    btn.addEventListener("click", btnCfg.onClick);
    quickRepliesEl.appendChild(btn);
  }
  quickRepliesEl.hidden = false;
  scrollToBottom();
}

async function askCurrentStep(myRunId) {
  updateProgress();
  renderQuickReplies([]);
  setComposerState({
    enabled: false,
    placeholder: "Typing...",
    showSkip: false,
    hint: "Anonymous",
  });

  const step = STEPS[state.stepIndex];
  if (!step) {
    await showConfirmStep(myRunId);
    return;
  }

  await showTypingThen(myRunId, 420, (bubble) => {
    const tag = document.createElement("span");
    tag.className = "msg-tag";
    tag.textContent = step.tag;

    const q = document.createElement("span");
    q.className = "msg-q";
    q.textContent = step.question;

    const sub = document.createElement("span");
    sub.className = "msg-sub";
    sub.textContent = step.sub;

    bubble.append(tag, q, sub);
  });

  if (myRunId !== runId) return;

  if (step.type === "choice") {
    setComposerState({
      enabled: false,
      placeholder: step.placeholder,
      showSkip: false,
      hint: "Tap an option above",
    });
    renderQuickReplies(
      HIRE_OPTIONS.map((opt) => ({
        label: opt.label,
        onClick: () => handleChoiceAnswer(opt),
      }))
    );
  } else {
    composerInput.value = "";
    autoResizeInput();
    setComposerState({
      enabled: true,
      placeholder: step.placeholder,
      showSkip: Boolean(step.optional),
      hint: "Enter to send · Anonymous",
    });
  }
}

async function handleChoiceAnswer(opt) {
  const myRunId = runId;
  state.answers.would_hire = opt.value;
  renderQuickReplies([]);
  appendUserMessage(opt.label);

  // Brief natural acknowledgment before asking "Why?"
  const ackMap = {
    "Hell yes": "That honestly makes my day!",
    Yes: "Really appreciate that!",
    Maybe: "Fair enough—appreciate the honesty!",
    "Probably not": "Respect for keeping it real—that's the most useful feedback.",
  };

  state.stepIndex += 1;
  const nextStep = STEPS[state.stepIndex];
  updateProgress();

  await showTypingThen(myRunId, 420, (bubble) => {
    const tag = document.createElement("span");
    tag.className = "msg-tag";
    tag.textContent = nextStep.tag;

    const q = document.createElement("span");
    q.className = "msg-q";
    q.textContent = `${ackMap[opt.value] || "Got it!"} ${nextStep.question}`;

    const sub = document.createElement("span");
    sub.className = "msg-sub";
    sub.textContent = nextStep.sub;

    bubble.append(tag, q, sub);
  });

  if (myRunId !== runId) return;

  composerInput.value = "";
  autoResizeInput();
  setComposerState({
    enabled: true,
    placeholder: nextStep.placeholder,
    showSkip: true,
    hint: "Enter to send · Anonymous",
  });
}

async function handleTextAnswer(rawText, skipped = false) {
  if (state.phase !== "asking") return;
  const step = STEPS[state.stepIndex];
  if (!step || step.type !== "text") return;

  const cleaned = skipped ? "" : rawText.trim();
  if (!skipped && !cleaned) return;

  state.answers[step.id] = cleaned;
  composerInput.value = "";
  autoResizeInput();
  appendUserMessage(skipped ? "Skipped" : cleaned, skipped);

  state.stepIndex += 1;
  await askCurrentStep(runId);
}

async function showConfirmStep(myRunId) {
  state.phase = "confirm";
  updateProgress();
  setComposerState({
    enabled: false,
    placeholder: "Tap Send anonymous feedback above...",
    showSkip: false,
    hint: "Ready to send",
  });

  await showTypingThen(myRunId, 450, (bubble) => {
    const q = document.createElement("span");
    q.className = "msg-q";
    q.textContent = "All set! Here’s what I’ll send anonymously:";

    const list = document.createElement("div");
    list.className = "summary-list";

    const rows = [
      ["Would you hire me again?", state.answers.would_hire],
      ["Why?", state.answers.why || "—"],
      ["Strength to keep", state.answers.strength || "—"],
      ["Blind spot / habit", state.answers.blind_spot || "—"],
      ["Topics to look into", state.answers.topics || "—"],
    ];

    for (const [label, val] of rows) {
      const item = document.createElement("div");
      item.className = "summary-item";
      const k = document.createElement("span");
      k.className = "summary-k";
      k.textContent = label;
      const v = document.createElement("span");
      v.className = "summary-v";
      v.textContent = val;
      item.append(k, v);
      list.appendChild(item);
    }

    bubble.append(q, list);
  });

  if (myRunId !== runId) return;

  renderQuickReplies([
    {
      label: "Send anonymously ↑",
      primary: true,
      onClick: () => submitSurvey(),
    },
    {
      label: "Start over",
      onClick: () => startConversation(),
    },
  ]);
}

async function submitToWeb3Forms(answers) {
  const response = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      access_key: SURVEY_CONFIG.web3formsKey,
      subject: `Exit Feedback Survey: ${answers.would_hire}`,
      from_name: "Anonymous Exit Survey",
      botcheck: Boolean(botcheckEl?.checked),
      "1. Would you hire me / work with me again?": answers.would_hire,
      "1b. Why?": answers.why || "(not answered)",
      "2. One strength to keep leaning into":
        answers.strength || "(not answered)",
      "3. One blind spot or habit to work on":
        answers.blind_spot || "(not answered)",
      "4. Topics, tools, or skills to look into next":
        answers.topics || "(not answered)",
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Could not submit your response.");
  }
}

async function submitToFormspree(answers) {
  const response = await fetch(SURVEY_CONFIG.formspreeEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      _subject: `Exit Feedback Survey: ${answers.would_hire}`,
      would_hire_again: answers.would_hire,
      why: answers.why || "(not answered)",
      strength: answers.strength || "(not answered)",
      blind_spot: answers.blind_spot || "(not answered)",
      topics_to_explore: answers.topics || "(not answered)",
    }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const detail = data.errors?.map((e) => e.message).join(", ");
    throw new Error(detail || "Could not submit your response.");
  }
}

async function submitSurvey() {
  if (state.phase === "submitting") return;
  const myRunId = runId;
  state.phase = "submitting";
  updateProgress();
  renderQuickReplies([]);
  setComposerState({
    enabled: false,
    placeholder: "Sending anonymously...",
    showSkip: false,
    hint: "Sending...",
    loading: true,
  });

  if (botcheckEl?.checked) {
    finishSuccess(myRunId);
    return;
  }

  const hasFormspree = Boolean(SURVEY_CONFIG.formspreeEndpoint.trim());
  const hasWeb3Forms =
    Boolean(SURVEY_CONFIG.web3formsKey.trim()) &&
    SURVEY_CONFIG.web3formsKey !== "YOUR_WEB3FORMS_ACCESS_KEY";

  try {
    if (!hasFormspree && !hasWeb3Forms) {
      throw new Error(
        "No form backend configured yet. Add your Web3Forms key or Formspree URL in app.js."
      );
    }
    if (hasFormspree) {
      await submitToFormspree(state.answers);
    } else {
      await submitToWeb3Forms(state.answers);
    }
    if (myRunId !== runId) return;
    finishSuccess(myRunId);
  } catch (err) {
    if (myRunId !== runId) return;
    state.phase = "confirm";
    setComposerState({
      enabled: false,
      placeholder: "Something went wrong—try again above.",
      showSkip: false,
      hint: "Send failed",
    });
    createAssistantRow((bubble) => {
      bubble.textContent =
        err.message || "Something went wrong while sending. Please try again.";
    }, "is-error");
    renderQuickReplies([
      {
        label: "Try sending again ↑",
        primary: true,
        onClick: () => submitSurvey(),
      },
      {
        label: "Start over",
        onClick: () => startConversation(),
      },
    ]);
  }
}

function finishSuccess(myRunId) {
  if (myRunId !== runId) return;
  state.phase = "done";
  updateProgress();
  setComposerState({
    enabled: false,
    placeholder: "Feedback sent—thank you!",
    showSkip: false,
    hint: "Sent anonymously ✓",
  });

  createAssistantRow((bubble) => {
    const q = document.createElement("span");
    q.className = "msg-q";
    q.textContent = "Sent! Thank you so much for taking the time 🙌";

    const sub = document.createElement("span");
    sub.className = "msg-sub";
    sub.textContent =
      "Your answers were delivered completely anonymously. It was genuinely great working together!";

    bubble.append(q, sub);
  });

  triggerPeekerWave("Thank you!!", "🙌", true);

  renderQuickReplies([
    {
      label: "Submit another response",
      onClick: () => startConversation(),
    },
  ]);
}

async function startConversation() {
  runId += 1;
  const myRunId = runId;
  state = {
    stepIndex: 0,
    phase: "asking",
    answers: {
      would_hire: "",
      why: "",
      strength: "",
      blind_spot: "",
      topics: "",
    },
  };

  messagesEl.innerHTML = "";
  composerInput.value = "";
  autoResizeInput();
  renderQuickReplies([]);
  updateProgress();

  setComposerState({
    enabled: false,
    placeholder: "Starting chat...",
    showSkip: false,
    hint: "Anonymous",
  });

  await showTypingThen(myRunId, 360, (bubble) => {
    bubble.textContent =
      "Hey! As I wrap up here and head into my next chapter, candid feedback from the people I worked with means the world. No name or email is collected—promise.";
  });

  if (myRunId !== runId) return;
  await askCurrentStep(myRunId);
}

// Composer interactions
composerInput.addEventListener("input", () => {
  autoResizeInput();
  sendBtn.disabled =
    composerInput.disabled || composerInput.value.trim().length === 0;
});

composerInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && window.innerWidth > 640) {
    event.preventDefault();
    if (!sendBtn.disabled) {
      handleTextAnswer(composerInput.value, false);
    }
  }
});

composerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!sendBtn.disabled) {
    handleTextAnswer(composerInput.value, false);
  }
});

skipBtn.addEventListener("click", () => {
  handleTextAnswer("", true);
});

restartBtn.addEventListener("click", () => {
  startConversation();
  triggerPeekerWave("Fresh start!", "👋");
});

// Peeker puppet interactions
if (peeker && peekerBtn) {
  setTimeout(() => {
    triggerPeekerWave("Hi!", "👋");
  }, 500);

  peekerBtn.addEventListener("click", () => {
    greetingIndex = (greetingIndex + 1) % PEEKER_GREETINGS.length;
    const { text, emoji } = PEEKER_GREETINGS[greetingIndex];
    triggerPeekerWave(text, emoji);
  });

  // Gently tuck puppet aside while typing on mobile so it never crowds the chat
  composerInput.addEventListener("focus", () => {
    if (window.innerWidth <= 960) {
      peeker.classList.add("is-tucked");
    }
  });

  composerInput.addEventListener("blur", () => {
    setTimeout(() => {
      if (document.activeElement !== composerInput) {
        peeker.classList.remove("is-tucked");
      }
    }, 150);
  });
}

// Boot the chat
startConversation();

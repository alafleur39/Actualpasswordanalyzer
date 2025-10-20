const selectors = {
  form: document.querySelector("#password-form"),
  input: document.querySelector("#password-input"),
  submit: document.querySelector("#analyzeBtn"),
  feedback: document.querySelector('[data-role="feedback"]'),
  resultsCard: document.querySelector('[data-role="results"]'),
  status: document.querySelector('[data-role="valid-status"]'),
  statusText: document.querySelector('[data-role="valid-text"]'),
  scoreValue: document.querySelector('[data-role="score-value"]'),
  scoreBar: document.querySelector('[data-role="score-bar"]'),
};

const API_ENDPOINT = "/analyze";
const SCORE_MAX = 40; // reasonable ceiling for visualization

const ui = {
  setLoading(isLoading) {
    if (!selectors.submit) return;
    selectors.submit.disabled = isLoading;
    selectors.submit.textContent = isLoading ? "Analyzing…" : "Analyze password";
    this.showFeedback(isLoading ? "info" : null, isLoading ? "Working on your password…" : "");
  },

  showFeedback(type, message) {
    if (!selectors.feedback) return;
    const el = selectors.feedback;
    if (!type || !message) {
      el.dataset.visible = "false";
      el.textContent = "";
      el.className = "feedback";
      return;
    }

    el.textContent = message;
    el.dataset.visible = "true";
    el.className = `feedback feedback--${type}`;
  },

  showResults({ valid, score }) {
    if (!selectors.resultsCard) return;
    selectors.resultsCard.classList.remove("is-hidden");
    selectors.status.dataset.valid = String(Boolean(valid));
    selectors.status.querySelector("span").textContent = valid ? "✅" : "❌";
    selectors.statusText.textContent = valid
      ? "Your password meets the baseline policy."
      : "This password needs more work before it passes our policy.";

    selectors.scoreValue.textContent = String(score);
    const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
    const percentage = Math.min(100, Math.round((safeScore / SCORE_MAX) * 100));
    selectors.scoreBar.style.width = `${percentage}%`;
    selectors.scoreBar.dataset.strength = mapScoreToStrength(safeScore);

    this.showFeedback(valid ? "success" : "error", valid
      ? "Nice! Your password is valid. Consider boosting the score even further."
      : "Password is invalid. Adjust the highlighted issues and try again.");
  },
};

function validatePasswordLocal(password) {
  if (!password || !password.trim()) {
    return { ok: false, message: "Please enter a password before analyzing." };
  }

  if (password.length < 10) {
    return {
      ok: false,
      message: "Password should be at least 10 characters long.",
    };
  }

  if (/\s/.test(password)) {
    return {
      ok: false,
      message: "Spaces are not allowed. Please remove any whitespace.",
    };
  }

  return { ok: true };
}

async function analyzePassword(password) {
  const response = await fetch(API_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage = payload?.error || "The analyzer could not process your request.";
    throw new Error(errorMessage);
  }

  return payload;
}

function handleFormSubmit(event) {
  event.preventDefault();
  const password = selectors.input.value;
  const validation = validatePasswordLocal(password);

  if (!validation.ok) {
    ui.showFeedback("error", validation.message);
    selectors.resultsCard.classList.add("is-hidden");
    return;
  }

  ui.setLoading(true);

  analyzePassword(password)
    .then((result) => {
      if (!result || typeof result.valid === "undefined") {
        throw new Error("Unexpected analyzer response. Please try again.");
      }
      ui.showResults(result);
    })
    .catch((error) => {
      console.error("Password analysis failed:", error);
      ui.showFeedback("error", error.message);
      selectors.resultsCard.classList.add("is-hidden");
    })
    .finally(() => {
      ui.setLoading(false);
    });
}

function initialize() {
  if (!selectors.form) return;
  selectors.form.addEventListener("submit", handleFormSubmit);
  selectors.input.addEventListener("input", () => {
    ui.showFeedback(null, "");
  });
}

initialize();

function mapScoreToStrength(score) {
  if (score <= 5) return "weak";
  if (score <= 15) return "medium";
  return "strong";
}

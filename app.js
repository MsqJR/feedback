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

const form = document.getElementById("survey-form");
const formSection = document.getElementById("form-section");
const thankYouSection = document.getElementById("thank-you-section");
const statusBanner = document.getElementById("form-status");
const submitBtn = document.getElementById("submit-btn");
const btnText = submitBtn.querySelector(".btn-text");
const resetBtn = document.getElementById("reset-btn");

function showError(message) {
  statusBanner.textContent = message;
  statusBanner.hidden = false;
}

function clearError() {
  statusBanner.textContent = "";
  statusBanner.hidden = true;
}

function setLoading(loading) {
  submitBtn.disabled = loading;
  submitBtn.classList.toggle("is-loading", loading);
  btnText.textContent = loading ? "Sending..." : "Send anonymous feedback";
}

function getSelectedRadio(name) {
  const checked = form.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : "";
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
      botcheck: answers.botcheck,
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

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();

  const wouldHire = getSelectedRadio("would_hire");
  if (!wouldHire) {
    showError("Please choose an option for question 1 before submitting.");
    const firstRadio = form.querySelector('input[name="would_hire"]');
    if (firstRadio) firstRadio.focus();
    return;
  }

  const answers = {
    botcheck: form.querySelector("#botcheck").checked,
    would_hire: wouldHire,
    why: form.querySelector("#why").value.trim(),
    strength: form.querySelector("#strength").value.trim(),
    blind_spot: form.querySelector("#blind_spot").value.trim(),
    topics: form.querySelector("#topics").value.trim(),
  };

  // Silently ignore bot submissions
  if (answers.botcheck) {
    formSection.hidden = true;
    thankYouSection.hidden = false;
    return;
  }

  const hasFormspree = Boolean(SURVEY_CONFIG.formspreeEndpoint.trim());
  const hasWeb3Forms =
    Boolean(SURVEY_CONFIG.web3formsKey.trim()) &&
    SURVEY_CONFIG.web3formsKey !== "YOUR_WEB3FORMS_ACCESS_KEY";

  if (!hasFormspree && !hasWeb3Forms) {
    showError(
      "This survey is not connected to a form backend yet. Add your Web3Forms key or Formspree URL in app.js."
    );
    return;
  }

  setLoading(true);
  try {
    if (hasFormspree) {
      await submitToFormspree(answers);
    } else {
      await submitToWeb3Forms(answers);
    }
    form.reset();
    formSection.hidden = true;
    thankYouSection.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    showError(
      err.message || "Something went wrong while sending. Please try again."
    );
  } finally {
    setLoading(false);
  }
});

resetBtn.addEventListener("click", () => {
  clearError();
  thankYouSection.hidden = true;
  formSection.hidden = false;
});

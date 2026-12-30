# Anonymous Exit Feedback Survey

A clean, static, 100% anonymous 4-question performance & exit feedback survey hosted on GitHub Pages.

## Questions

1. Would you hire me or work with me again? (+ optional "Why?")
2. What's one strength I should definitely keep leaning into?
3. What's one blind spot or habit I should work on?
4. What topics, tools, or skills should I look more into next?

## Setup (connect responses to your personal email)

Edit `SURVEY_CONFIG` at the top of `app.js` with **either**:

- **Web3Forms (recommended, free, no account needed):**
  1. Visit https://web3forms.com/ and enter your personal email.
  2. Paste the access key into `web3formsKey` in `app.js`.

- **Formspree (free tier):**
  1. Create a form at https://formspree.io/.
  2. Paste the form URL (e.g. `https://formspree.io/f/xxxxxxxx`) into `formspreeEndpoint` in `app.js`.

## Publish to GitHub Pages (`MsqJR`)

```bash
gh auth login   # sign in as MsqJR
gh repo create MsqJR/feedback --public --source=. --remote=origin --push
gh api -X POST repos/MsqJR/feedback/pages -f build_type=legacy -f source[branch]=main -f source[path]=/
```

Your live survey will be at: `https://msqjr.github.io/feedback/`

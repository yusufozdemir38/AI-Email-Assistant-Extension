# 📧 AI Email Assistant — Chrome Extension

A Chrome Extension that connects to your Gmail account, scans incoming emails with AI, and helps you manage your inbox smarter — no terminal, no backend, no extra setup.

## Features

- **Automatic inbox scan** — fetches your last 20 emails on open
- **Bulk AI triage** — all 20 emails ranked by importance in a single API call (High / Medium / Low)
- **Detailed analysis** — category, sentiment, summary, and recommended action per email
- **AI reply drafts** — one-click reply suggestions you can edit before sending
- **Zero backend** — everything runs inside the extension (Gmail API + Gemini API directly)

## How It Looks

| Inbox with priority badges | Email detail + AI analysis |
|---|---|
| 🔴 High • 🟡 Medium • 🟢 Low | Category / Sentiment / Summary / Action |

## Tech Stack

| Layer | Technology |
|---|---|
| Platform | Chrome Extension (Manifest V3) |
| Mail | Gmail API + Chrome Identity OAuth2 |
| AI | Google Gemini API (gemini-2.0-flash-lite) |
| Storage | Chrome Local Storage |

## Setup

### 1. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click **Create API key**
3. Copy the key — you'll enter it in the extension on first launch

**Free tier limits (as of 2026):**
| Model | Requests/day | Notes |
|---|---|---|
| gemini-2.0-flash-lite | ~1500 RPD | Recommended for this extension |
| gemini-2.5-flash | 20 RPD | Hits limit quickly |
| gemini-1.5-flash | 1500 RPD | Alternative option |

> The extension uses **1 API call per inbox scan** (bulk triage) + 1 call per detailed analysis + 1 call per reply draft. Daily usage stays well within free tier limits.

### 2. Get a Google Cloud OAuth2 Client ID (Chrome Extension type)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. **APIs & Services → Library** → search "Gmail API" → **Enable**
4. **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
5. Application type: **Chrome Extension** ← important, not Desktop app
6. **Application ID**: paste your extension ID (you get this after loading the extension in Chrome — see step 4 below)
7. Copy the generated Client ID

> ⚠️ You need to add yourself as a test user under **APIs & Services → OAuth consent screen → Audience → Test users** while the app is in testing mode.

### 3. Configure the Extension

Open `manifest.json` and replace the placeholder:

```json
"oauth2": {
  "client_id": "YOUR_CHROME_EXTENSION_CLIENT_ID.apps.googleusercontent.com",
  ...
}
```

### 4. Load into Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked** → select the `gmail-ai-extension/` folder
4. Copy the **Extension ID** shown on the card (e.g. `ljbbecfpef...`)
5. Go back to Google Cloud → your OAuth Client ID → paste the Extension ID into **Application ID** → save
6. Reload the extension in `chrome://extensions`

### 5. First Launch

1. Open [Gmail](https://mail.google.com)
2. Click the extension icon in the Chrome toolbar
3. Enter your Gemini API key → **Save**
4. Allow Gmail access when prompted
5. Your inbox loads with AI priority badges instantly ✅

## Project Structure

```
gmail-ai-extension/
│
├── manifest.json      # Extension config, OAuth2 scopes, permissions
├── background.js      # Service worker: Gmail API + Gemini API calls
├── content.js         # Injects sidebar into Gmail page
├── popup.html         # Extension UI
├── popup.css          # Styling
├── popup.js           # UI logic
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## API & Privacy

- **Gmail data** is fetched directly from Google's API using your own OAuth credentials — no third-party server involved
- **Email content** is sent to Google's Gemini API for analysis — subject to [Google's API Terms](https://ai.google.dev/terms)
- **Nothing is stored remotely** — analyses are cached in Chrome's local storage on your own machine
- API keys are stored locally in `chrome.storage.local` and never leave your browser

## Roadmap

- [ ] Auto-scan on Gmail open (no button needed)
- [ ] Send reply directly from extension
- [ ] Daily digest notification
- [ ] Multi-account support

---

Author: [Yusuf Özdemir](https://github.com/yusufozdemir38)

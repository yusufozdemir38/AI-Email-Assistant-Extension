// background.js — Service Worker
// Gmail API ve Gemini API çağrıları burada yapılıyor
// Popup ve content script bu dosyaya mesaj göndererek veri alıyor

// ─── Gmail OAuth Token ─────────────────────────────────────────────────────

async function getAuthToken() {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(chrome.runtime.lastError?.message || "Token alınamadı");
      } else {
        resolve(token);
      }
    });
  });
}

// ─── Gmail API ─────────────────────────────────────────────────────────────

async function fetchEmails(maxResults = 20) {
  const token = await getAuthToken();

  const listResp = await fetch(
    `https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&labelIds=INBOX`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const listData = await listResp.json();
  const messages = listData.messages || [];

  const emails = await Promise.all(
    messages.map(async (msg) => {
      const detail = await fetch(
        `https://www.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return detail.json();
    })
  );

  return emails.map((msg) => {
    const headers = msg.payload?.headers || [];
    const get = (name) =>
      headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";

    const body = extractBody(msg.payload);

    return {
      id: msg.id,
      sender: get("From"),
      subject: get("Subject"),
      date: get("Date"),
      body: body.slice(0, 4000),
      snippet: msg.snippet || "",
    };
  });
}

function extractBody(payload) {
  if (!payload) return "";
  if (payload.body?.data) {
    return atob(payload.body.data.replace(/-/g, "+").replace(/_/g, "/"));
  }
  const parts = payload.parts || [];
  for (const part of parts) {
    if (part.mimeType === "text/plain" && part.body?.data) {
      return atob(part.body.data.replace(/-/g, "+").replace(/_/g, "/"));
    }
  }
  for (const part of parts) {
    if (part.parts) {
      const result = extractBody(part);
      if (result) return result;
    }
  }
  return "";
}

// ─── Gemini API ────────────────────────────────────────────────────────────

async function callGemini(prompt) {
  const { geminiKey } = await chrome.storage.local.get("geminiKey");
  if (!geminiKey) throw new Error("Gemini API key girilmemiş");

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${geminiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4 },
      }),
    }
  );
  const data = await resp.json();
  if (data.error) throw new Error(data.error.message);
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function analyzeEmail(email) {
  const prompt = `Aşağıdaki e-postayı analiz et ve SADECE şu JSON formatında cevap ver (başka hiçbir şey yazma):
{
  "category": "İş" veya "Üniversite" veya "Spam" veya "Finans" veya "Kişisel" veya "Career",
  "importance": "High" veya "Medium" veya "Low",
  "sentiment": "Positive" veya "Neutral" veya "Negative",
  "summary": "Türkçe 1-2 cümle özet",
  "action": "Önerilen aksiyon kısa"
}

Gönderen: ${email.sender}
Konu: ${email.subject}
İçerik: ${email.body || email.snippet}`;

  const raw = await callGemini(prompt);
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return { category: "Kişisel", importance: "Medium", sentiment: "Neutral", summary: raw.slice(0, 200), action: "" };
  }
}

async function generateReply(email) {
  const prompt = `Aşağıdaki e-postaya uygun, kısa ve profesyonel bir cevap taslağı yaz. Mailin dilinde cevap ver. Sadece mail metnini yaz, açıklama ekleme.

Gönderen: ${email.sender}
Konu: ${email.subject}
İçerik: ${email.body || email.snippet}`;

  return callGemini(prompt);
}

// ─── Mesaj dinleyici ───────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  (async () => {
    try {
      if (req.type === "FETCH_EMAILS") {
        const emails = await fetchEmails(req.count || 20);
        sendResponse({ ok: true, data: emails });

      } else if (req.type === "ANALYZE_EMAIL") {
        const result = await analyzeEmail(req.email);
        sendResponse({ ok: true, data: result });

      } else if (req.type === "GENERATE_REPLY") {
        const reply = await generateReply(req.email);
        sendResponse({ ok: true, data: reply });

      } else if (req.type === "SAVE_KEY") {
        await chrome.storage.local.set({ geminiKey: req.key });
        sendResponse({ ok: true });
      }
    } catch (e) {
      sendResponse({ ok: false, error: e.message });
    }
  })();
  return true; // async response
});

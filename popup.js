// popup.js — Extension UI mantığı

let allEmails = [];
let currentFilter = "all";
let currentEmail = null;

// ─── Yardımcılar ───────────────────────────────────────────────────────────

function send(msg) {
  return new Promise((res) => chrome.runtime.sendMessage(msg, res));
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => {
    s.classList.remove("active");
    s.classList.add("hidden");
  });
  const el = document.getElementById(id);
  el.classList.remove("hidden");
  el.classList.add("active");
}

function setLoading(show, text = "Yükleniyor...") {
  const el = document.getElementById("loading");
  const textEl = document.getElementById("loading-text");
  el.classList.toggle("hidden", !show);
  textEl.textContent = text;
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    }
    return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });
  } catch {
    return dateStr.slice(0, 10);
  }
}

function senderName(sender) {
  const match = sender.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : sender.split("@")[0];
}

function importanceBadgeClass(imp) {
  return { High: "high", Medium: "medium", Low: "low" }[imp] || "";
}

function sentimentBadgeClass(s) {
  return { Positive: "positive", Negative: "negative", Neutral: "neutral" }[s] || "";
}

// ─── Başlangıç: API key kontrolü ───────────────────────────────────────────

async function init() {
  const { geminiKey } = await chrome.storage.local.get("geminiKey");
  if (!geminiKey) {
    showScreen("setup-screen");
  } else {
    showScreen("main-screen");
    loadEmails();
  }
}

// ─── Setup ─────────────────────────────────────────────────────────────────

document.getElementById("save-key-btn").addEventListener("click", async () => {
  const key = document.getElementById("key-input").value.trim();
  if (!key) return alert("API key boş olamaz.");
  const resp = await send({ type: "SAVE_KEY", key });
  if (resp?.ok) {
    showScreen("main-screen");
    loadEmails();
  }
});

// ─── Mail listesi yükleme ──────────────────────────────────────────────────

async function loadEmails() {
  setLoading(true, "Gmail'den mailler çekiliyor...");
  document.getElementById("email-list").innerHTML = "";
  document.getElementById("summary-banner").classList.add("hidden");

  const resp = await send({ type: "FETCH_EMAILS", count: 20 });

  setLoading(false);

  if (!resp?.ok) {
    document.getElementById("email-list").innerHTML = `
      <div class="empty-state">
        <div class="emoji">⚠️</div>
        <p>${resp?.error || "Bağlantı hatası"}</p>
      </div>`;
    return;
  }

  // Kayıtlı analizleri yükle
  const { analyses = {} } = await chrome.storage.local.get("analyses");
  allEmails = resp.data.map((e) => ({ ...e, analysis: analyses[e.id] || null }));

  updateBanner();
  renderList();
}

function updateBanner() {
  const high = allEmails.filter((e) => e.analysis?.importance === "High").length;
  const unanalyzed = allEmails.filter((e) => !e.analysis).length;
  document.getElementById("b-high").textContent = high;
  document.getElementById("b-total").textContent = allEmails.length;
  document.getElementById("b-unread").textContent = unanalyzed;
  document.getElementById("summary-banner").classList.remove("hidden");
}

function filteredEmails() {
  if (currentFilter === "all") return allEmails;
  return allEmails.filter((e) => e.analysis?.importance === currentFilter);
}

function renderList() {
  const list = document.getElementById("email-list");
  const emails = filteredEmails();

  if (!emails.length) {
    list.innerHTML = `<div class="empty-state"><div class="emoji">📭</div><p>Mail bulunamadı.</p></div>`;
    return;
  }

  list.innerHTML = emails.map((email) => {
    const imp = email.analysis?.importance || "none";
    const date = formatDate(email.date);
    return `
      <div class="email-card" data-id="${email.id}">
        <div class="importance-dot imp-${imp}"></div>
        <div class="email-card-top">
          <span class="email-sender">${senderName(email.sender)}</span>
          <span class="email-date">${date}</span>
        </div>
        <div class="email-subject">${email.subject || "(Konu yok)"}</div>
        <div class="email-snippet">${email.analysis?.summary || email.snippet || ""}</div>
      </div>
    `;
  }).join("");

  list.querySelectorAll(".email-card").forEach((card) => {
    card.addEventListener("click", () => {
      const email = allEmails.find((e) => e.id === card.dataset.id);
      if (email) openDetail(email);
    });
  });
}

// ─── Filtre butonları ──────────────────────────────────────────────────────

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderList();
  });
});

document.getElementById("refresh-btn").addEventListener("click", loadEmails);

document.getElementById("settings-btn").addEventListener("click", () => {
  chrome.storage.local.remove("geminiKey");
  showScreen("setup-screen");
});

// ─── Mail detay ────────────────────────────────────────────────────────────

async function openDetail(email) {
  currentEmail = email;
  showScreen("detail-screen");

  document.getElementById("detail-subject").textContent = email.subject || "(Konu yok)";
  document.getElementById("detail-sender").textContent = email.sender;
  document.getElementById("detail-date").textContent = email.date || "";
  document.getElementById("detail-body").textContent = email.body || email.snippet || "(İçerik yok)";

  // Cevap alanını sıfırla
  document.getElementById("reply-box").classList.add("hidden");
  document.getElementById("reply-actions").classList.add("hidden");
  document.getElementById("reply-box").value = "";

  // Mevcut analiz varsa göster
  if (email.analysis) {
    showAnalysis(email.analysis);
  } else {
    document.getElementById("analysis-box").classList.add("hidden");
    document.getElementById("analyze-btn-wrap").classList.remove("hidden");
  }
}

function showAnalysis(analysis) {
  document.getElementById("analyze-btn-wrap").classList.add("hidden");
  const box = document.getElementById("analysis-box");
  box.classList.remove("hidden");

  const catBadge = document.getElementById("a-category");
  catBadge.textContent = analysis.category || "-";
  catBadge.className = "badge";

  const impBadge = document.getElementById("a-importance");
  impBadge.textContent = analysis.importance || "-";
  impBadge.className = `badge ${importanceBadgeClass(analysis.importance)}`;

  const sentBadge = document.getElementById("a-sentiment");
  sentBadge.textContent = analysis.sentiment || "-";
  sentBadge.className = `badge ${sentimentBadgeClass(analysis.sentiment)}`;

  document.getElementById("a-summary").textContent = analysis.summary || "";
  document.getElementById("a-action").textContent = analysis.action || "";
}

// ─── Analiz butonu ─────────────────────────────────────────────────────────

document.getElementById("analyze-btn").addEventListener("click", async () => {
  const btn = document.getElementById("analyze-btn");
  btn.disabled = true;
  btn.textContent = "⏳ Analiz ediliyor...";

  const resp = await send({ type: "ANALYZE_EMAIL", email: currentEmail });

  btn.disabled = false;
  btn.textContent = "🤖 Analiz Et";

  if (!resp?.ok) {
    alert("Analiz hatası: " + (resp?.error || "Bilinmiyor"));
    return;
  }

  // Analizi kaydet
  const { analyses = {} } = await chrome.storage.local.get("analyses");
  analyses[currentEmail.id] = resp.data;
  await chrome.storage.local.set({ analyses });

  // Güncelle
  const emailInList = allEmails.find((e) => e.id === currentEmail.id);
  if (emailInList) emailInList.analysis = resp.data;
  currentEmail.analysis = resp.data;

  showAnalysis(resp.data);
  updateBanner();
});

// ─── Generate Reply ────────────────────────────────────────────────────────

document.getElementById("gen-reply-btn").addEventListener("click", async () => {
  const btn = document.getElementById("gen-reply-btn");
  btn.disabled = true;
  btn.textContent = "⏳ Oluşturuluyor...";

  const resp = await send({ type: "GENERATE_REPLY", email: currentEmail });

  btn.disabled = false;
  btn.textContent = "✉️ Generate Reply";

  if (!resp?.ok) {
    alert("Cevap üretme hatası: " + (resp?.error || "Bilinmiyor"));
    return;
  }

  const box = document.getElementById("reply-box");
  box.value = resp.data;
  box.classList.remove("hidden");
  document.getElementById("reply-actions").classList.remove("hidden");
});

document.getElementById("copy-reply-btn").addEventListener("click", () => {
  const text = document.getElementById("reply-box").value;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById("copy-reply-btn");
    btn.textContent = "✅ Kopyalandı";
    setTimeout(() => { btn.textContent = "📋 Kopyala"; }, 2000);
  });
});

// ─── Geri butonu ───────────────────────────────────────────────────────────

document.getElementById("back-btn").addEventListener("click", () => {
  showScreen("main-screen");
  renderList();
});

// ─── Başlat ────────────────────────────────────────────────────────────────

init();

// content.js
// Gmail sayfasına sidebar HTML'i enjekte eder ve extension icon'una tıklayınca açar/kapatır.

let sidebarInjected = false;

function injectSidebar() {
  if (sidebarInjected) return;
  sidebarInjected = true;

  const sidebar = document.createElement("div");
  sidebar.id = "ai-email-sidebar";
  sidebar.innerHTML = `
    <div id="ai-sidebar-header">
      <span>📧 AI Email Assistant</span>
      <button id="ai-sidebar-close">✕</button>
    </div>
    <div id="ai-sidebar-body">
      <iframe src="${chrome.runtime.getURL("popup.html")}" id="ai-sidebar-frame"></iframe>
    </div>
  `;

  const style = document.createElement("style");
  style.textContent = `
    #ai-email-sidebar {
      position: fixed;
      top: 0;
      right: 0;
      width: 400px;
      height: 100vh;
      background: #ffffff;
      box-shadow: -4px 0 24px rgba(0,0,0,0.15);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      font-family: 'Google Sans', sans-serif;
      transition: transform 0.3s ease;
    }
    #ai-email-sidebar.hidden {
      transform: translateX(100%);
    }
    #ai-sidebar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 16px;
      background: #1a73e8;
      color: white;
      font-weight: 600;
      font-size: 14px;
    }
    #ai-sidebar-close {
      background: none;
      border: none;
      color: white;
      font-size: 18px;
      cursor: pointer;
      line-height: 1;
    }
    #ai-sidebar-body {
      flex: 1;
      overflow: hidden;
    }
    #ai-sidebar-frame {
      width: 100%;
      height: 100%;
      border: none;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(sidebar);

  document.getElementById("ai-sidebar-close").addEventListener("click", () => {
    sidebar.classList.toggle("hidden");
  });
}

// Extension'dan mesaj gelince sidebar'ı aç/kapat
chrome.runtime.onMessage.addListener((req) => {
  if (req.type === "TOGGLE_SIDEBAR") {
    if (!sidebarInjected) injectSidebar();
    const sidebar = document.getElementById("ai-email-sidebar");
    if (sidebar) sidebar.classList.toggle("hidden");
  }
});

// Gmail açılınca otomatik enjekte et (kapalı başlar, icon'a tıklayınca açılır)
window.addEventListener("load", () => {
  if (window.location.hostname === "mail.google.com") {
    setTimeout(injectSidebar, 2000);
  }
});

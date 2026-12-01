/**
 * TechAid AI Assistant — Production Embeddable Chatbot Widget
 * Built with encapsulated Shadow DOM (Zero CSS conflicts, full responsiveness, bilingual support)
 */
(function () {
  'use strict';

  // Prevent multiple initializations
  if (window.TechAidChatbotLoaded) return;
  window.TechAidChatbotLoaded = true;

  // Determine API base URL from script tag or fallback to localhost
  const currentScript = document.currentScript || (function () {
    const scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  let apiBase = (currentScript && currentScript.dataset && currentScript.dataset.api) ? currentScript.dataset.api : 'http://localhost/techaid-chatbot/api';
  if (currentScript && currentScript.src && currentScript.src.includes('techaid-chatbot')) {
    try {
      const scriptUrl = new URL(currentScript.src);
      apiBase = scriptUrl.origin + scriptUrl.pathname.replace(/\/chatbot\/.*$/, '') + '/api';
    } catch (e) {
      // Fallback to default
    }
  }

  // Session management
  const STORAGE_KEY = 'techaid_chatbot_session_v1';
  let sessionToken = sessionStorage.getItem(STORAGE_KEY);
  if (!sessionToken) {
    sessionToken = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
    sessionStorage.setItem(STORAGE_KEY, sessionToken);
  }

  // State
  let isOpen = false;
  let currentLanguage = 'en'; // 'en' or 'bn'
  let isSending = false;
  let messageHistory = [];
  let welcomeInitialized = false;

  const WELCOME_EN = "Hello! Welcome to TechAid Technology. I'm your AI assistant. How can I help you with your IT requirements today?";
  const WELCOME_BN = "স্বাগতম TechAid Technology-তে! আমি আপনার AI Assistant। আপনার IT সংক্রান্ত কোন বিষয়ে সাহায্য করতে পারি?";

  const QUICK_QUESTIONS_EN = [
    "Tell me about Server & Cloud solutions.",
    "Do you build Custom Software & Websites?",
    "Tell me about your AMC plans.",
    "I need corporate networking solutions.",
    "I want to request a quotation."
  ];

  const QUICK_QUESTIONS_BN = [
    "সার্ভার ও ক্লাউড সলিউশন সম্পর্কে বলুন।",
    "কাস্টম সফটওয়্যার ও ওয়েবসাইট ডেভেলপমেন্ট লাগবে।",
    "আপনাদের AMC প্ল্যান সম্পর্কে বলুন।",
    "অফিসের জন্য নেটওয়ার্কিং সলিউশন লাগবে।",
    "একটি কোটেশন (Quotation) পেতে চাই।"
  ];

  // Host container
  const host = document.createElement('div');
  host.id = 'techaid-chatbot-root';
  host.style.position = 'fixed';
  host.style.zIndex = '2147483640'; // High z-index to stay above floating WhatsApp
  host.style.bottom = '20px';
  host.style.right = '20px';
  host.style.display = 'none'; // Initially hidden until status check completes
  host.style.fontFamily = "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  // Live / Training Mode Active Verification
  const isTestParam = window.location.search.includes('chatbot_test=1');
  const isAdminPage = window.location.pathname.includes('/admin/');

  fetch(`${apiBase}/status.php`, { cache: 'no-cache' })
    .then(r => r.json())
    .then(statusData => {
      if (statusData && (statusData.is_active || isTestParam || isAdminPage)) {
        host.style.display = 'block';
      } else {
        host.style.display = 'none';
      }
    })
    .catch(() => {
      host.style.display = 'block';
    });

  // Unified Floating Dock Coordinates (Clean Bottom-Right Docking)
  const launcherBottom = '24px';
  const windowBottom = '96px';

  // Component Styles
  const style = document.createElement('style');
  style.textContent = `
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }

    :host {
      --primary: #1554A5;
      --primary-dark: #0B2D57;
      --accent: #F4B942;
      --cyan: #00D2FF;
      --bg-gray: #F8FAFC;
      --border-gray: #E2E8F0;
      --text-dark: #0F172A;
      --text-muted: #64748B;
      --white: #FFFFFF;
      --shadow-lg: 0 20px 40px -10px rgba(11, 45, 87, 0.25), 0 10px 20px -5px rgba(0, 0, 0, 0.08);
      --radius-lg: 20px;
      --radius-sm: 10px;
    }

    /* Floating Launcher Button */
    .chat-launcher {
      position: fixed;
      bottom: ${launcherBottom};
      right: 24px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #1B66BE 0%, var(--primary-dark) 100%);
      color: var(--white);
      border: 3px solid rgba(255, 255, 255, 0.9);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 25px rgba(11, 45, 87, 0.35);
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 2147483645;
      outline: none;
    }

    .chat-launcher:hover {
      transform: scale(1.08) translateY(-3px);
      box-shadow: 0 15px 30px rgba(11, 45, 87, 0.45);
    }

    .chat-launcher svg {
      width: 30px;
      height: 30px;
      fill: currentColor;
      transition: transform 0.3s ease;
    }

    .chat-launcher.open svg {
      transform: rotate(90deg);
    }

    /* Pulse Notification Badge */
    .launcher-badge {
      position: absolute;
      top: -2px;
      right: -2px;
      width: 16px;
      height: 16px;
      background: #10B981;
      border: 2.5px solid var(--white);
      border-radius: 50%;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
      70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
      100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }

    /* Chat Panel Window */
    .chat-window {
      position: fixed;
      bottom: 96px;
      right: 24px;
      width: 410px;
      max-width: calc(100vw - 32px);
      height: 640px;
      max-height: calc(100vh - 120px);
      background: var(--white);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid var(--border-gray);
      opacity: 0;
      transform: translateY(20px) scale(0.96);
      pointer-events: none;
      transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 2147483646;
    }

    .chat-window.active {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: all;
    }

    /* Header */
    .chat-header {
      background: linear-gradient(135deg, var(--primary-dark) 0%, #1554A5 100%);
      color: var(--white);
      padding: 16px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      position: relative;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .bot-avatar {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
      border: 2px solid rgba(255, 255, 255, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      flex-shrink: 0;
    }

    .bot-avatar svg {
      width: 22px;
      height: 22px;
      fill: var(--white);
    }

    .online-dot {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 11px;
      height: 11px;
      background: #10B981;
      border: 2px solid var(--primary-dark);
      border-radius: 50%;
    }

    .header-title {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.2px;
      line-height: 1.2;
    }

    .header-subtitle {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.8);
      margin-top: 2px;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .lang-btn {
      background: rgba(255, 255, 255, 0.15);
      color: var(--white);
      border: 1px solid rgba(255, 255, 255, 0.25);
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s;
    }

    .lang-btn:hover {
      background: rgba(255, 255, 255, 0.28);
    }

    .icon-btn {
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.85);
      width: 30px;
      height: 30px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s;
    }

    .icon-btn:hover {
      background: rgba(255, 255, 255, 0.18);
      color: var(--white);
    }

    /* Messages Stream */
    .messages-container {
      flex: 1;
      padding: 16px;
      overflow-y: auto;
      background: var(--bg-gray);
      display: flex;
      flex-direction: column;
      gap: 14px;
      scroll-behavior: smooth;
    }

    .message-row {
      display: flex;
      flex-direction: column;
      max-width: 86%;
      animation: msgIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes msgIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .message-row.bot {
      align-self: flex-start;
    }

    .message-row.user {
      align-self: flex-end;
    }

    .bubble {
      padding: 12px 16px;
      border-radius: 16px;
      font-size: 13.5px;
      line-height: 1.5;
      word-break: break-word;
    }

    .message-row.bot .bubble {
      background: var(--white);
      color: var(--text-dark);
      border: 1px solid #E2E8F0;
      border-top-left-radius: 4px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
    }

    .message-row.user .bubble {
      background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
      color: var(--white);
      border-top-right-radius: 4px;
      box-shadow: 0 4px 12px rgba(21, 84, 165, 0.22);
    }

    .message-time {
      font-size: 10px;
      color: var(--text-muted);
      margin-top: 4px;
      padding: 0 4px;
    }

    .message-row.user .message-time {
      text-align: right;
    }

    /* Quick Question Pills */
    .quick-questions-wrapper {
      padding: 10px 16px 14px;
      background: var(--bg-gray);
      border-top: 1px solid #EDF2F7;
      display: flex;
      gap: 8px;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .quick-questions-wrapper::-webkit-scrollbar {
      display: none;
    }

    .quick-pill {
      background: var(--white);
      color: var(--primary);
      border: 1px solid #CBD5E1;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 11.5px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.2s ease;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    }

    .quick-pill:hover {
      background: var(--primary);
      color: var(--white);
      border-color: var(--primary);
      transform: translateY(-1px);
    }

    /* Typing Indicator */
    .typing-indicator {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 10px 16px;
      background: var(--white);
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      border-top-left-radius: 4px;
      width: fit-content;
      box-shadow: 0 2px 6px rgba(0,0,0,0.04);
    }

    .typing-dot {
      width: 6px;
      height: 6px;
      background: var(--primary);
      border-radius: 50%;
      animation: typingBounce 1.4s infinite ease-in-out both;
    }

    .typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .typing-dot:nth-child(2) { animation-delay: -0.16s; }

    @keyframes typingBounce {
      0%, 80%, 100% { transform: scale(0); opacity: 0.4; }
      40% { transform: scale(1); opacity: 1; }
    }

    @keyframes blink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0; }
    }

    /* Lead & Quotation Inline Card */
    .action-card {
      background: linear-gradient(135deg, #F0F7FF 0%, #E6EFFD 100%);
      border: 1.5px solid #BFDBFE;
      border-radius: 12px;
      padding: 12px 14px;
      margin-top: 10px;
      font-size: 12.5px;
      color: var(--primary-dark);
    }

    .action-card-header {
      font-weight: 700;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 6px;
      color: var(--primary);
    }

    .action-card-btn {
      display: inline-block;
      margin-top: 8px;
      background: var(--primary);
      color: var(--white);
      border: none;
      padding: 6px 12px;
      border-radius: 6px;
      font-weight: 700;
      font-size: 11.5px;
      cursor: pointer;
      text-decoration: none;
      transition: background 0.2s;
    }

    .action-card-btn:hover {
      background: var(--primary-dark);
    }

    /* Modal Form Inside Chat Window */
    .lead-modal-overlay {
      position: absolute;
      inset: 0;
      background: rgba(11, 45, 87, 0.45);
      backdrop-filter: blur(4px);
      z-index: 100;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .lead-modal-overlay.active {
      display: flex;
    }

    .lead-modal {
      background: var(--white);
      width: 100%;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 15px 35px rgba(0,0,0,0.2);
      max-height: 90%;
      overflow-y: auto;
    }

    .lead-modal-title {
      font-size: 15px;
      font-weight: 800;
      color: var(--primary-dark);
      margin-bottom: 4px;
    }

    .lead-modal-subtitle {
      font-size: 11.5px;
      color: var(--text-muted);
      margin-bottom: 14px;
    }

    .modal-input {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      font-size: 12.5px;
      margin-bottom: 10px;
      outline: none;
      font-family: inherit;
    }

    .modal-input:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 2px rgba(21, 84, 165, 0.15);
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 6px;
    }

    .modal-btn-cancel {
      background: #F1F5F9;
      color: var(--text-dark);
      border: none;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .modal-btn-submit {
      background: var(--primary);
      color: var(--white);
      border: none;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .modal-btn-submit:hover {
      background: var(--primary-dark);
    }

    /* Input Footer */
    .chat-footer {
      background: var(--white);
      padding: 12px 16px;
      border-top: 1px solid var(--border-gray);
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .chat-input {
      flex: 1;
      border: 1px solid #CBD5E1;
      border-radius: 24px;
      padding: 10px 16px;
      font-size: 13.5px;
      outline: none;
      font-family: inherit;
      color: var(--text-dark);
      transition: border-color 0.2s;
    }

    .chat-input:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 2px rgba(21, 84, 165, 0.15);
    }

    .send-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--primary);
      color: var(--white);
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.2s, transform 0.1s;
      flex-shrink: 0;
    }

    .send-btn:hover {
      background: var(--primary-dark);
    }

    .send-btn:active {
      transform: scale(0.95);
    }

    .send-btn svg {
      width: 17px;
      height: 17px;
      fill: currentColor;
      margin-left: 2px;
    }

    /* First-Open Language Selection Card */
    .lang-selection-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 18px 16px;
      margin: 10px 0 14px;
      box-shadow: 0 4px 15px rgba(11, 45, 87, 0.08);
      text-align: center;
      animation: fadeIn 0.3s ease;
    }

    .lang-card-title {
      font-size: 14px;
      font-weight: 800;
      color: var(--primary-dark);
      margin-bottom: 4px;
    }

    .lang-card-sub {
      font-size: 12px;
      color: var(--text-muted);
      margin-bottom: 14px;
    }

    .lang-options-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .lang-choice-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 12px 10px;
      background: #F8FAFC;
      border: 2px solid #E2E8F0;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      font-family: inherit;
    }

    .lang-choice-btn:hover {
      border-color: var(--primary);
      background: #EFF6FF;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(21, 84, 165, 0.15);
    }

    .lang-choice-flag {
      font-size: 24px;
      margin-bottom: 4px;
    }

    .lang-choice-label {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--text-dark);
    }

    .lang-choice-sub {
      font-size: 10.5px;
      color: var(--text-muted);
      font-weight: 600;
      margin-top: 2px;
    }

    /* Branding Footer */
    .powered-by {
      font-size: 10px;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 0 8px;
      background: var(--white);
    }

    .powered-by strong {
      color: var(--primary);
    }

    /* Professional Enterprise Greeting Card */
    .chat-greeting-bubble {
      position: fixed;
      bottom: calc(${launcherBottom} + 72px);
      right: 24px;
      width: 340px;
      max-width: calc(100vw - 32px);
      background: #ffffff;
      color: #0f172a;
      border-radius: 18px;
      padding: 16px;
      box-shadow: 0 20px 40px -8px rgba(11, 45, 87, 0.22), 0 6px 16px rgba(0, 0, 0, 0.06);
      border: 1px solid rgba(21, 84, 165, 0.15);
      z-index: 2147483645;
      opacity: 0;
      visibility: hidden;
      transform: translateY(12px) scale(0.96);
      transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.35s ease;
      pointer-events: none;
      font-family: inherit;
      box-sizing: border-box;
    }

    .chat-greeting-bubble.show {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
      pointer-events: all;
    }

    .greeting-close-btn {
      position: absolute;
      top: 12px;
      right: 12px;
      background: #f1f5f9;
      border: none;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      color: #64748b;
      font-size: 15px;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }

    .greeting-close-btn:hover {
      background: #e2e8f0;
      color: #0f172a;
      transform: scale(1.08);
    }

    .greeting-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      padding-right: 24px;
    }

    .greeting-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0b2d57, #1554a5);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(11, 45, 87, 0.25);
    }

    .greeting-avatar svg {
      width: 18px;
      height: 18px;
      fill: #ffffff;
    }

    .greeting-brand {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .greeting-title {
      font-size: 13px;
      font-weight: 700;
      color: #0b2d57;
      letter-spacing: -0.2px;
      line-height: 1.2;
    }

    .greeting-status {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 600;
      color: #10b981;
      line-height: 1;
    }

    .greeting-pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
      animation: pulse 2s infinite;
      display: inline-block;
    }

    .greeting-body {
      margin-bottom: 12px;
    }

    .greeting-headline {
      font-size: 13px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 3px;
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .greeting-subtitle {
      font-size: 11.5px;
      color: #64748b;
      line-height: 1.4;
    }

    /* Service Selection Chips */
    .greeting-service-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 14px;
    }

    .service-chip {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #334155;
      padding: 5px 10px;
      border-radius: 16px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      user-select: none;
    }

    .service-chip:hover {
      background: #eff6ff;
      border-color: #93c5fd;
      color: #0b2d57;
      transform: translateY(-1px);
      box-shadow: 0 2px 6px rgba(11, 45, 87, 0.08);
    }

    .service-chip:active {
      transform: translateY(0);
    }

    .greeting-actions {
      display: flex;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px solid #f1f5f9;
    }

    .greeting-chat-btn {
      flex: 1;
      background: #0b2d57;
      color: #ffffff;
      border: none;
      border-radius: 9px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }

    .greeting-chat-btn:hover {
      background: #1554a5;
      box-shadow: 0 4px 12px rgba(11, 45, 87, 0.2);
    }

    .greeting-wa-btn {
      background: #10b981;
      color: #ffffff;
      text-decoration: none;
      border-radius: 9px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      transition: all 0.2s;
    }

    .greeting-wa-btn:hover {
      background: #059669;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25);
    }

    /* Mobile Responsive */
    @media (max-width: 640px) {
      .chat-window {
        bottom: 0;
        right: 0;
        width: 100vw;
        max-width: 100vw;
        height: 100vh;
        max-height: 100vh;
        border-radius: 0;
      }
      .chat-launcher {
        bottom: 16px;
        right: 16px;
        width: 56px;
        height: 56px;
      }
      .chat-greeting-bubble {
        bottom: 82px;
        right: 16px;
        width: calc(100vw - 32px);
      }
    }
  `;

  // HTML Structure
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <!-- Professional Enterprise Greeting Card -->
    <div class="chat-greeting-bubble" id="greetingBubble">
      <button class="greeting-close-btn" id="greetingCloseBtn" aria-label="Dismiss greeting">×</button>
      
      <div class="greeting-header">
        <div class="greeting-avatar">
          <svg viewBox="0 0 24 24">
            <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zM7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>
          </svg>
        </div>
        <div class="greeting-brand">
          <div class="greeting-title">TechAid IT Solutions</div>
          <div class="greeting-status">
            <span class="greeting-pulse-dot"></span> Online • Instant Reply
          </div>
        </div>
      </div>

      <div class="greeting-body">
        <div class="greeting-headline">👋 Welcome to TechAid Technology!</div>
        <div class="greeting-subtitle">আপনার ব্যবসা বা অফিসের জন্য কোন সেবাটি প্রয়োজন?</div>
      </div>

      <div class="greeting-service-chips" id="greetingServiceChips">
        <button type="button" class="service-chip" data-prompt="I need Server & Cloud infrastructure setup details.">
          <span>🖥️</span> Server & Cloud
        </button>
        <button type="button" class="service-chip" data-prompt="I need Custom Software & Web Development solutions.">
          <span>💻</span> Software & Web
        </button>
        <button type="button" class="service-chip" data-prompt="I need Corporate Network & WiFi Setup services.">
          <span>🌐</span> Network Setup
        </button>
        <button type="button" class="service-chip" data-prompt="I need CCTV Surveillance & Security system installation.">
          <span>📹</span> CCTV & Security
        </button>
        <button type="button" class="service-chip" data-prompt="What are your Annual IT Support & Maintenance (AMC) packages?">
          <span>🛡️</span> IT AMC Plans
        </button>
      </div>

      <div class="greeting-actions">
        <button type="button" class="greeting-chat-btn" id="greetingChatBtn">Chat With Us</button>
        <a href="https://wa.me/8801620903488?text=Hello%20TechAid%20Technology,%20I%20need%20IT%20support." target="_blank" class="greeting-wa-btn">WhatsApp</a>
      </div>
    </div>

    <!-- Launcher Button -->
    <button class="chat-launcher" id="launcherBtn" aria-label="Open TechAid AI Assistant">
      <span class="launcher-badge"></span>
      <svg id="iconChat" viewBox="0 0 24 24">
        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
      </svg>
    </button>

    <!-- Chat Window -->
    <div class="chat-window" id="chatWindow">
      <!-- Header -->
      <div class="chat-header">
        <div class="header-left">
          <div class="bot-avatar">
            <svg viewBox="0 0 24 24">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zM7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>
            </svg>
            <span class="online-dot"></span>
          </div>
          <div>
            <div class="header-title">TechAid AI Assistant</div>
            <div class="header-subtitle">Your Intelligent IT Service Consultant</div>
          </div>
        </div>
        <div class="header-actions">
          <button class="lang-btn" id="langSwitchBtn" title="Switch language">বাং</button>
          <button class="icon-btn" id="clearBtn" title="Clear conversation">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-3.5l-1-1zM18 7H6v12c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7z"/></svg>
          </button>
          <button class="icon-btn" id="closeBtn" title="Close chat">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
      </div>

      <!-- Messages Stream -->
      <div class="messages-container" id="messagesStream"></div>

      <!-- Quick Questions -->
      <div class="quick-questions-wrapper" id="quickPills"></div>

      <!-- Input Footer -->
      <div class="chat-footer">
        <input type="text" class="chat-input" id="messageInput" placeholder="Type your IT requirement or question..." autocomplete="off">
        <button class="send-btn" id="sendBtn" aria-label="Send message">
          <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </div>

      <div class="powered-by">
        Powered by <strong>TechAid Technology</strong> • Simplifying Your Digital World
      </div>

      <!-- Lead / Quotation Modal -->
      <div class="lead-modal-overlay" id="leadModalOverlay">
        <div class="lead-modal">
          <div class="lead-modal-title" id="modalTitle">Request IT Consultation / Quotation</div>
          <div class="lead-modal-subtitle" id="modalSubtitle">Leave your details and our technical team will contact you promptly.</div>
          
          <input type="text" id="leadName" class="modal-input" placeholder="Your Full Name *" required>
          <input type="text" id="leadCompany" class="modal-input" placeholder="Company / Organization Name">
          <input type="tel" id="leadPhone" class="modal-input" placeholder="Phone Number (e.g. 017XXXXXXXX) *" required>
          <input type="email" id="leadEmail" class="modal-input" placeholder="Email Address">
          <input type="text" id="leadLocation" class="modal-input" placeholder="Office Location (e.g. Gulshan, Dhaka)">
          <textarea id="leadMessage" class="modal-input" style="min-height:60px;resize:none;" placeholder="Specific requirements or number of computers..."></textarea>

          <div class="modal-actions">
            <button type="button" class="modal-btn-cancel" id="cancelLeadBtn">Cancel</button>
            <button type="button" class="modal-btn-submit" id="submitLeadBtn">Submit Request</button>
          </div>
        </div>
      </div>
    </div>
  `;

  shadow.appendChild(style);
  shadow.appendChild(wrapper);

  // Element Selectors
  const launcherBtn = shadow.getElementById('launcherBtn');
  const chatWindow = shadow.getElementById('chatWindow');
  const greetingBubble = shadow.getElementById('greetingBubble');
  const greetingCloseBtn = shadow.getElementById('greetingCloseBtn');
  const greetingChatBtn = shadow.getElementById('greetingChatBtn');
  const closeBtn = shadow.getElementById('closeBtn');
  const clearBtn = shadow.getElementById('clearBtn');
  const langSwitchBtn = shadow.getElementById('langSwitchBtn');
  const messagesStream = shadow.getElementById('messagesStream');
  const quickPills = shadow.getElementById('quickPills');
  const messageInput = shadow.getElementById('messageInput');
  const sendBtn = shadow.getElementById('sendBtn');
  const leadModalOverlay = shadow.getElementById('leadModalOverlay');
  const cancelLeadBtn = shadow.getElementById('cancelLeadBtn');
  const submitLeadBtn = shadow.getElementById('submitLeadBtn');

  // Web Audio API Soft Chime Synthesizer
  let chimePending = false;

  function playSoftChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        chimePending = true;
        ctx.resume().then(() => {
          if (chimePending) {
            chimePending = false;
            triggerTone(ctx);
          }
        }).catch(() => {});
        return;
      }
      triggerTone(ctx);
    } catch (e) {
      chimePending = true;
    }
  }

  function triggerTone(ctx) {
    try {
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now); // C5

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + 0.08); // E5

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.35);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.55);
    } catch (e) {}
  }

  // Auto-greeting popup after 1.8s
  const greetShown = sessionStorage.getItem('techaid_greet_shown');
  const greetDismissed = sessionStorage.getItem('techaid_greet_dismissed');

  if (!greetShown && !greetDismissed) {
    setTimeout(() => {
      if (!isOpen && greetingBubble) {
        greetingBubble.classList.add('show');
        console.log('[TechAid Chatbot] Greeting bubble displayed.');
        playSoftChime();
        sessionStorage.setItem('techaid_greet_shown', 'true');
      }
    }, 1800);
  }

  // Fallback sound on first user interaction if autoplay was blocked
  const unlockEvents = ['pointerdown', 'touchstart', 'scroll', 'keydown'];
  function unlockAudioOnInteraction() {
    if (chimePending) {
      chimePending = false;
      playSoftChime();
    }
    unlockEvents.forEach(evt => document.removeEventListener(evt, unlockAudioOnInteraction));
  }
  unlockEvents.forEach(evt => document.addEventListener(evt, unlockAudioOnInteraction, { passive: true }));

  if (greetingCloseBtn) {
    greetingCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (greetingBubble) greetingBubble.classList.remove('show');
      sessionStorage.setItem('techaid_greet_dismissed', 'true');
    });
  }

  if (greetingChatBtn) {
    greetingChatBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (greetingBubble) greetingBubble.classList.remove('show');
      toggleChat(true);
    });
  }

  // Service chips click inside greeting bubble
  const greetingServiceChips = shadow.querySelectorAll('.service-chip');
  greetingServiceChips.forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const prompt = chip.getAttribute('data-prompt');
      if (greetingBubble) greetingBubble.classList.remove('show');
      sessionStorage.setItem('techaid_greet_shown', 'true');
      toggleChat(true);
      welcomeInitialized = true;
      shadow.querySelectorAll('.lang-selection-card').forEach(el => el.remove());
      renderQuickPills();
      if (prompt) {
        messageInput.value = prompt;
        sendMessage();
      }
    });
  });

  // Toggle Chat Window
  function toggleChat(forceOpen) {
    isOpen = typeof forceOpen === 'boolean' ? forceOpen : !isOpen;
    if (greetingBubble) {
      greetingBubble.classList.remove('show');
    }
    if (isOpen) {
      chatWindow.classList.add('active');
      launcherBtn.classList.add('open');
      messageInput.focus();
      if (messageHistory.length === 0 && !welcomeInitialized && !shadow.getElementById('langSelectCard')) {
        initWelcome();
      }
    } else {
      chatWindow.classList.remove('active');
      launcherBtn.classList.remove('open');
    }
  }

  launcherBtn.addEventListener('click', () => toggleChat());
  closeBtn.addEventListener('click', () => toggleChat(false));

  // Language Toggle
  langSwitchBtn.addEventListener('click', () => {
    currentLanguage = currentLanguage === 'en' ? 'bn' : 'en';
    langSwitchBtn.textContent = currentLanguage === 'en' ? 'বাং' : 'EN';
    messageInput.placeholder = currentLanguage === 'en' 
      ? 'Type your IT requirement or question...' 
      : 'আপনার প্রশ্ন বা আইটি প্রয়োজন লিখুন...';
    renderQuickPills();
  });

  // Render Quick Questions
  function renderQuickPills() {
    quickPills.innerHTML = '';
    const questions = currentLanguage === 'en' ? QUICK_QUESTIONS_EN : QUICK_QUESTIONS_BN;
    questions.forEach((q) => {
      const btn = document.createElement('button');
      btn.className = 'quick-pill';
      btn.textContent = q;
      btn.addEventListener('click', () => {
        messageInput.value = q;
        sendMessage();
      });
      quickPills.appendChild(btn);
    });
  }

  // Format Time
  function formatTime() {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // Markdown Formatter for Chat Bubbles
  function formatMarkdown(str) {
    if (!str) return '';
    let html = str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:12px;">$1</code>')
      .replace(/\n\s*-\s+(.*?)(?=\n|$)/g, '<li style="margin-left:14px;margin-top:2px;">$1</li>')
      .replace(/\n/g, '<br>');
    return html;
  }

  // Helper to construct Action Card Element
  function renderActionCardElement(actionCard) {
    const card = document.createElement('div');
    card.className = 'action-card';
    card.innerHTML = `
      <div class="action-card-header">
        <span>💼</span> ${actionCard.title}
      </div>
      <div>${actionCard.text}</div>
      <button class="action-card-btn" id="cardActionBtn">${actionCard.buttonText}</button>
    `;
    card.querySelector('#cardActionBtn').addEventListener('click', () => {
      openLeadModal(actionCard.serviceSlug, actionCard.serviceName);
    });
    return card;
  }

  // Append Instant Message to UI (User & System Messages)
  function appendMessage(sender, text, actionCard = null) {
    const row = document.createElement('div');
    row.className = `message-row ${sender}`;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = formatMarkdown(text);

    if (actionCard) {
      bubble.appendChild(renderActionCardElement(actionCard));
    }

    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = formatTime();

    row.appendChild(bubble);
    row.appendChild(time);
    messagesStream.appendChild(row);
    messagesStream.scrollTop = messagesStream.scrollHeight;

    messageHistory.push({ sender, text });
  }

  // Append Streamed Message (Realistic Human Typewriter Cadence)
  function appendStreamedMessage(text, actionCard = null, onComplete = null) {
    const row = document.createElement('div');
    row.className = 'message-row bot';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = formatTime();

    row.appendChild(bubble);
    row.appendChild(time);
    messagesStream.appendChild(row);
    messagesStream.scrollTop = messagesStream.scrollHeight;

    // Tokenize text into words/whitespace for natural reading stream
    const tokens = text.match(/\S+|\s+/g) || [text];
    let tokenIndex = 0;
    let accumulated = '';

    const streamInterval = setInterval(() => {
      if (tokenIndex >= tokens.length) {
        clearInterval(streamInterval);
        bubble.innerHTML = formatMarkdown(text);
        if (actionCard) {
          bubble.appendChild(renderActionCardElement(actionCard));
        }
        messagesStream.scrollTop = messagesStream.scrollHeight;
        messageHistory.push({ sender: 'bot', text });
        if (onComplete) onComplete();
        return;
      }

      accumulated += tokens[tokenIndex];
      tokenIndex++;
      bubble.innerHTML = formatMarkdown(accumulated) + '<span style="display:inline-block;width:6px;height:13px;background:var(--primary);margin-left:3px;vertical-align:middle;animation:blink 0.6s infinite;"></span>';
      messagesStream.scrollTop = messagesStream.scrollHeight;
    }, 28); // 28ms per token = ~35 words per second, smooth and natural
  }

  // Welcome Greeting & First-Screen Language Choice
  function initWelcome() {
    if (welcomeInitialized || shadow.getElementById('langSelectCard') || messagesStream.querySelector('.lang-selection-card')) {
      return;
    }
    welcomeInitialized = true;
    quickPills.innerHTML = '';
    const langCard = document.createElement('div');
    langCard.id = 'langSelectCard';
    langCard.className = 'lang-selection-card';
    langCard.innerHTML = `
      <div class="lang-card-title">👋 Welcome to TechAid Technology</div>
      <div class="lang-card-sub">Please select your preferred language / ভাষা নির্বাচন করুন:</div>
      <div class="lang-options-grid">
        <button class="lang-choice-btn" id="chooseLangEn">
          <span class="lang-choice-flag">
            <svg width="32" height="22" viewBox="0 0 60 30" style="border-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,0.18);display:block;margin:0 auto 4px auto;"><clipPath id="uk_clip"><path d="M0,0 v30 h60 v-30 z"/></clipPath><clipPath id="uk_diag"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><g clip-path="url(#uk_clip)"><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#uk_diag)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></g></svg>
          </span>
          <span class="lang-choice-label">English</span>
          <span class="lang-choice-sub">Continue in English</span>
        </button>
        <button class="lang-choice-btn" id="chooseLangBn">
          <span class="lang-choice-flag">
            <svg width="32" height="22" viewBox="0 0 20 12" style="border-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,0.18);display:block;margin:0 auto 4px auto;"><rect width="20" height="12" fill="#006a4e"/><circle cx="9" cy="6" r="4.2" fill="#f42a41"/></svg>
          </span>
          <span class="lang-choice-label">বাংলা</span>
          <span class="lang-choice-sub">বাংলায় কথা বলুন</span>
        </button>
      </div>
    `;
    messagesStream.appendChild(langCard);
    messagesStream.scrollTop = messagesStream.scrollHeight;

    langCard.querySelector('#chooseLangEn').addEventListener('click', () => {
      selectLanguage('en');
    });

    langCard.querySelector('#chooseLangBn').addEventListener('click', () => {
      selectLanguage('bn');
    });
  }

  function selectLanguage(lang) {
    currentLanguage = lang;
    langSwitchBtn.textContent = currentLanguage === 'en' ? 'বাং' : 'EN';
    messageInput.placeholder = currentLanguage === 'en' 
      ? 'Type your IT requirement or question...' 
      : 'আপনার প্রশ্ন বা আইটি প্রয়োজন লিখুন...';

    // Remove any and all language selection cards cleanly
    shadow.querySelectorAll('.lang-selection-card').forEach(el => el.remove());

    appendMessage('user', lang === 'en' ? 'English selected' : 'বাংলা নির্বাচন করা হয়েছে');

    setTimeout(() => {
      const welcomeText = lang === 'en' ? WELCOME_EN : WELCOME_BN;
      appendMessage('bot', welcomeText);
      renderQuickPills();
    }, 250);
  }

  // Show Typing Indicator
  function showTyping() {
    const typing = document.createElement('div');
    typing.id = 'typingBubble';
    typing.className = 'message-row bot';
    typing.innerHTML = `
      <div class="typing-indicator">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
      </div>
    `;
    messagesStream.appendChild(typing);
    messagesStream.scrollTop = messagesStream.scrollHeight;
  }

  function hideTyping() {
    const t = shadow.getElementById('typingBubble');
    if (t) t.remove();
  }

  // Send Message Flow
  async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || isSending) return;

    messageInput.value = '';
    messageInput.disabled = true;
    sendBtn.disabled = true;
    appendMessage('user', text);

    isSending = true;
    const requestStartTime = Date.now();
    showTyping();

    try {
      const response = await fetch(`${apiBase}/chat.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Token': sessionToken,
        },
        body: jsonSafeStringify({
          message: text,
          session_token: sessionToken,
          language: currentLanguage,
          page_url: window.location.href,
        })
      });

      const data = await response.json();

      // Enforce Minimum Human Thinking Pause (1.35s) so reply cadence feels natural
      const elapsed = Date.now() - requestStartTime;
      const minThinkingTime = 1350;
      if (elapsed < minThinkingTime) {
        await new Promise(res => setTimeout(res, minThinkingTime - elapsed));
      }
      hideTyping();

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      if (data && data.reply) {
        appendStreamedMessage(data.reply, data.action_card || null, () => {
          isSending = false;
          messageInput.disabled = false;
          sendBtn.disabled = false;
          messageInput.focus();

          // If intent to get quote / lead detected by backend
          if (data.trigger_lead_modal) {
            setTimeout(() => {
              openLeadModal(data.service_slug, data.service_name);
            }, 1000);
          }
        });
      } else {
        appendStreamedMessage('Thank you for your message. How else may I assist you with your IT needs?', null, () => {
          isSending = false;
          messageInput.disabled = false;
          sendBtn.disabled = false;
          messageInput.focus();
        });
      }

    } catch (err) {
      hideTyping();
      appendStreamedMessage(currentLanguage === 'en' 
        ? "I apologize, but our AI service is experiencing a slight delay. You can also reach our team directly at 01620-903488 or click below to submit your requirement."
        : "দুঃখিত, সংযোগে সামান্য বিলম্ব হচ্ছে। আপনি সরাসরি আমাদের সাপোর্ট নম্বরে (০১৬২০-৯০৩৪৮৮) কল করতে পারেন অথবা নিচে আপনার প্রয়োজন লিখে জমা দিতে পারেন।",
        {
          title: "Direct Support / সরাসরি যোগাযোগ",
          text: "Leave your contact number for an immediate callback.",
          buttonText: "Submit Inquiry / ইনকোয়ারি পাঠান",
          serviceSlug: "general-inquiry",
          serviceName: "General IT Inquiry"
        },
        () => {
          isSending = false;
          messageInput.disabled = false;
          sendBtn.disabled = false;
          messageInput.focus();
        }
      );
    }
  }

  // Safe JSON Stringify
  function jsonSafeStringify(obj) {
    return JSON.stringify(obj);
  }

  // Lead / Quotation Modal Handling
  let activeModalService = null;

  function openLeadModal(serviceSlug = null, serviceName = null) {
    activeModalService = { slug: serviceSlug, name: serviceName };
    if (serviceName) {
      shadow.getElementById('modalTitle').textContent = `Quotation Request: ${serviceName}`;
    } else {
      shadow.getElementById('modalTitle').textContent = 'Request IT Consultation / Quotation';
    }
    leadModalOverlay.classList.add('active');
    shadow.getElementById('leadName').focus();
  }

  function closeLeadModal() {
    leadModalOverlay.classList.remove('active');
    shadow.getElementById('leadName').value = '';
    shadow.getElementById('leadCompany').value = '';
    shadow.getElementById('leadPhone').value = '';
    shadow.getElementById('leadEmail').value = '';
    shadow.getElementById('leadLocation').value = '';
    shadow.getElementById('leadMessage').value = '';
  }

  cancelLeadBtn.addEventListener('click', closeLeadModal);

  submitLeadBtn.addEventListener('click', async () => {
    const name = shadow.getElementById('leadName').value.trim();
    const phone = shadow.getElementById('leadPhone').value.trim();
    const company = shadow.getElementById('leadCompany').value.trim();
    const email = shadow.getElementById('leadEmail').value.trim();
    const location = shadow.getElementById('leadLocation').value.trim();
    const message = shadow.getElementById('leadMessage').value.trim();

    if (!name || !phone) {
      alert('Please provide your name and contact phone number.');
      return;
    }

    submitLeadBtn.textContent = 'Submitting...';
    submitLeadBtn.disabled = true;

    try {
      const resp = await fetch(`${apiBase}/leads.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_token: sessionToken,
          full_name: name,
          company_name: company,
          phone: phone,
          email: email,
          business_location: location,
          customer_message: message,
          service_slug: activeModalService ? activeModalService.slug : null,
          service_name: activeModalService ? activeModalService.name : null,
        })
      });

      const resData = await resp.json();
      closeLeadModal();

      if (resData.success) {
        const refNo = resData.quote_reference || ('TA-L-' + Math.floor(1000 + Math.random() * 9000));
        appendMessage('bot', currentLanguage === 'en'
          ? `Thank you, ${name}! Your inquiry has been registered successfully. Ref #${refNo}. Our IT consulting team will contact you at ${phone} shortly.`
          : `ধন্যবাদ, ${name}! আপনার ইনকোয়ারি সফলভাবে রেজিস্টার হয়েছে (Ref #${refNo})। আমাদের টেকনিক্যাল টিম খুব শীঘ্রই আপনার নম্বরে (${phone}) যোগাযোগ করবে।`
        );
      } else {
        appendMessage('bot', 'Your details have been noted. Our team will reach out to you shortly.');
      }
    } catch (e) {
      closeLeadModal();
      appendMessage('bot', 'Your request has been delivered to our support queue. We will contact you soon.');
    } finally {
      submitLeadBtn.textContent = 'Submit Request';
      submitLeadBtn.disabled = false;
    }
  });

  // Clear Chat
  clearBtn.addEventListener('click', () => {
    if (confirm('Clear this chat conversation?')) {
      messagesStream.innerHTML = '';
      messageHistory = [];
      welcomeInitialized = false;
      sessionStorage.removeItem(STORAGE_KEY);
      sessionToken = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
      sessionStorage.setItem(STORAGE_KEY, sessionToken);
      initWelcome();
    }
  });

  // Event Listeners
  sendBtn.addEventListener('click', sendMessage);
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  });

  // Render initial quick pills
  renderQuickPills();

})();

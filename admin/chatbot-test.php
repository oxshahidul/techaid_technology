<?php

declare(strict_types=1);

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';

admin_require_auth();
$pdo = get_chatbot_db();
$s = [];
foreach ($pdo->query("SELECT setting_key, setting_value FROM chatbot_settings")->fetchAll() as $r) {
    $s[$r['setting_key']] = $r['setting_value'];
}
$isLive = ($s['is_active'] ?? '1') === '1';

admin_header('AI Chatbot Training & Simulator', 'chatbot-test');
?>
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:12px;">
  <div>
    <h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);">AI Chatbot Training & Testing Simulator</h2>
    <p style="font-size:13px;color:var(--text-muted);">Test conversations, verify Zero-API caching, and preview typing cadence before going live.</p>
  </div>
  <span style="font-size:12px;font-weight:700;padding:6px 12px;border-radius:6px;background:<?= $isLive ? '#D1FAE5;color:#065F46;' : '#FEF3C7;color:#92400E;' ?>">
    <?= $isLive ? '🟢 Public: LIVE' : '🔴 Public: HIDDEN (Training Mode)' ?>
  </span>
</div>

<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:24px;">
  <div class="card" style="display:flex;flex-direction:column;height:640px;padding:0;overflow:hidden;">
    <div style="background:var(--primary-dark);color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <h3 style="font-size:15px;font-weight:800;">TechAid AI Simulator</h3>
        <span style="font-size:11px;color:rgba(255,255,255,0.7);">Model: <?= e($s['active_model'] ?? 'gemini-3.5-flash-lite') ?></span>
      </div>
      <button type="button" id="btnClearTestChat" class="btn btn-secondary btn-sm">Reset</button>
    </div>
    <div id="simMessagesStream" style="flex:1;overflow-y:auto;padding:20px;background:#F8FAFC;display:flex;flex-direction:column;gap:12px;"></div>
    <div style="padding:12px 16px;background:#fff;border-top:1px solid var(--border);display:flex;gap:10px;">
      <input type="text" id="simInput" class="form-control" placeholder="Ask anything in English, বাংলা, or Banglish..." autocomplete="off">
      <button type="button" id="simSendBtn" class="btn btn-primary"><i class="fa-solid fa-paper-plane"></i></button>
    </div>
  </div>

  <div class="card" style="height:fit-content;">
    <h3 style="font-size:15px;font-weight:800;margin-bottom:14px;">Last Turn Diagnostic Telemetry</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:12.5px;">
      <div style="background:#F8FAFC;padding:10px;border-radius:8px;border:1px solid var(--border);">
        <span style="color:var(--text-muted);display:block;font-size:11px;">Inference Latency</span>
        <strong id="statLatency">-</strong>
      </div>
      <div style="background:#F8FAFC;padding:10px;border-radius:8px;border:1px solid var(--border);">
        <span style="color:var(--text-muted);display:block;font-size:11px;">Quota Protection / Source</span>
        <strong id="statSource">-</strong>
      </div>
      <div style="background:#F8FAFC;padding:10px;border-radius:8px;border:1px solid var(--border);">
        <span style="color:var(--text-muted);display:block;font-size:11px;">Detected Language</span>
        <strong id="statLang">-</strong>
      </div>
      <div style="background:#F8FAFC;padding:10px;border-radius:8px;border:1px solid var(--border);">
        <span style="color:var(--text-muted);display:block;font-size:11px;">Buying Intent</span>
        <strong id="statIntent">-</strong>
      </div>
    </div>
  </div>
</div>

<script>
let simSession = 'admin_training_' + Date.now();
const stream = document.getElementById('simMessagesStream');
const input = document.getElementById('simInput');
const sendBtn = document.getElementById('simSendBtn');

function appendSimMsg(sender, text) {
  const row = document.createElement('div');
  row.style.maxWidth = '85%';
  row.style.alignSelf = sender === 'user' ? 'flex-end' : 'flex-start';
  const bubble = document.createElement('div');
  bubble.style.padding = '10px 14px';
  bubble.style.borderRadius = '12px';
  bubble.style.fontSize = '13px';
  bubble.style.whiteSpace = 'pre-wrap';
  bubble.style.background = sender === 'user' ? 'var(--primary)' : '#fff';
  bubble.style.color = sender === 'user' ? '#fff' : '#0F172A';
  bubble.style.border = sender === 'user' ? 'none' : '1px solid #E2E8F0';
  bubble.textContent = text;
  row.appendChild(bubble);
  stream.appendChild(row);
  stream.scrollTop = stream.scrollHeight;
  return bubble;
}

async function sendSimMessage() {
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  appendSimMsg('user', text);
  const t0 = performance.now();
  sendBtn.disabled = true;
  input.disabled = true;
  try {
    const res = await fetch('http://localhost/techaid-chatbot/api/chat.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, session_token: simSession })
    });
    const data = await res.json();
    const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
    document.getElementById('statLatency').textContent = elapsed + ' s';
    document.getElementById('statSource').innerHTML = data.quota_saved
      ? '<span style="color:#059669;">🟢 Local Zero-API (Quota Saved)</span>'
      : '<span style="color:#2563EB;">🌐 Gemini Free Tier (API Call)</span>';
    document.getElementById('statLang').textContent = (data.language || 'en').toUpperCase();
    document.getElementById('statIntent').textContent = data.action_card ? 'Yes (Quote)' : 'Informational';
    appendSimMsg('bot', data.reply || 'No response.');
  } catch (e) {
    appendSimMsg('bot', 'Error: ' + e.message);
  } finally {
    sendBtn.disabled = false;
    input.disabled = false;
    input.focus();
  }
}

document.getElementById('btnClearTestChat').addEventListener('click', () => {
  stream.innerHTML = '';
  simSession = 'admin_training_' + Date.now();
});
sendBtn.addEventListener('click', sendSimMessage);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendSimMessage(); });
appendSimMsg('bot', 'Hello Admin! Ready to test TechAid AI Assistant.');
</script>
<?php admin_footer(); ?>

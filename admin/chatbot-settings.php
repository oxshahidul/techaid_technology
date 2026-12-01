<?php

declare(strict_types=1);

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';

admin_require_auth();
$pdo = get_chatbot_db();
$msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['toggle_live'])) {
        $newVal = $_POST['toggle_live'] === '1' ? '1' : '0';
        $stmt = $pdo->prepare("INSERT INTO chatbot_settings (setting_key, setting_value) VALUES ('is_active', :v) ON DUPLICATE KEY UPDATE setting_value = :v");
        $stmt->execute(['v' => $newVal]);
        $msg = $newVal === '1' ? 'Chatbot is now LIVE on the public website!' : 'Chatbot switched to Training Mode (Hidden from public).';
    } elseif (isset($_POST['save_settings'])) {
        $keys = ['active_model', 'ai_temperature', 'welcome_en', 'welcome_bn', 'company_hotline', 'company_email'];
        $stmt = $pdo->prepare("INSERT INTO chatbot_settings (setting_key, setting_value) VALUES (:k, :v) ON DUPLICATE KEY UPDATE setting_value = :v");
        foreach ($keys as $k) {
            if (isset($_POST[$k])) {
                $stmt->execute(['k' => $k, 'v' => trim((string) $_POST[$k])]);
            }
        }
        $msg = 'Chatbot settings saved successfully.';
    }
}

$s = [];
foreach ($pdo->query("SELECT setting_key, setting_value FROM chatbot_settings")->fetchAll() as $r) {
    $s[$r['setting_key']] = $r['setting_value'];
}
$isLive = ($s['is_active'] ?? '1') === '1';

admin_header('Chatbot Settings & Live Switch', 'chatbot-settings');
?>
<?php if ($msg): ?><div class="alert alert-success"><?= e($msg) ?></div><?php endif; ?>

<div class="card" style="margin-bottom:24px;border-left:5px solid <?= $isLive ? 'var(--success)' : 'var(--warning)' ?>;">
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
    <div>
      <h3 style="font-size:17px;font-weight:800;">Master Chatbot Live Status: <?= $isLive ? '🟢 LIVE ON WEBSITE' : '🔴 TRAINING MODE (Hidden)' ?></h3>
      <p style="font-size:13px;color:var(--text-muted);margin-top:4px;">Control whether public visitors can see and chat with the AI widget on your website.</p>
    </div>
    <form method="POST">
      <input type="hidden" name="toggle_live" value="<?= $isLive ? '0' : '1' ?>">
      <button type="submit" class="btn <?= $isLive ? 'btn-danger' : 'btn-primary' ?>">
        <?= $isLive ? 'Switch to Training Mode (Hide from Public)' : 'Go Live on Website' ?>
      </button>
    </form>
  </div>
</div>

<div class="card">
  <h3 style="font-size:16px;font-weight:800;margin-bottom:16px;">AI Model & Greeting Configuration</h3>
  <form method="POST" style="display:grid;gap:14px;">
    <input type="hidden" name="save_settings" value="1">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
      <div>
        <label style="font-size:12px;font-weight:700;display:block;margin-bottom:5px;">Active Gemini Model</label>
        <input type="text" name="active_model" class="form-control" value="<?= e($s['active_model'] ?? 'gemini-3.5-flash-lite') ?>">
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;display:block;margin-bottom:5px;">AI Temperature</label>
        <input type="text" name="ai_temperature" class="form-control" value="<?= e($s['ai_temperature'] ?? '0.4') ?>">
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
      <div>
        <label style="font-size:12px;font-weight:700;display:block;margin-bottom:5px;">Company Hotline</label>
        <input type="text" name="company_hotline" class="form-control" value="<?= e($s['company_hotline'] ?? '01620-903488') ?>">
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;display:block;margin-bottom:5px;">Company Email</label>
        <input type="text" name="company_email" class="form-control" value="<?= e($s['company_email'] ?? 'contact24.techaid@gmail.com') ?>">
      </div>
    </div>
    <div>
      <label style="font-size:12px;font-weight:700;display:block;margin-bottom:5px;">Welcome Greeting (English)</label>
      <textarea name="welcome_en" class="form-control" rows="2"><?= e($s['welcome_en'] ?? '') ?></textarea>
    </div>
    <div>
      <label style="font-size:12px;font-weight:700;display:block;margin-bottom:5px;">Welcome Greeting (Bangla)</label>
      <textarea name="welcome_bn" class="form-control" rows="2"><?= e($s['welcome_bn'] ?? '') ?></textarea>
    </div>
    <div><button type="submit" class="btn btn-primary">Save Settings</button></div>
  </form>
</div>
<?php admin_footer(); ?>

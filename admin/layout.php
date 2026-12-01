<?php

declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function e(mixed $val): string
{
    return htmlspecialchars((string) $val, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function admin_require_auth(): void
{
    if (empty($_SESSION['admin_logged_in'])) {
        header('Location: login.php');
        exit;
    }
}

function admin_header(string $title = 'Admin Dashboard', string $active = 'dashboard'): void
{
    $user = $_SESSION['admin_username'] ?? 'Admin';
    $nav = [
        'dashboard' => ['Dashboard', 'index.php', 'fa-gauge'],
        'chatbot-test' => ['Training Simulator', 'chatbot-test.php', 'fa-robot'],
        'chatbot-settings' => ['Chatbot Settings', 'chatbot-settings.php', 'fa-sliders'],
        'chatbot-knowledge' => ['Knowledge & FAQs', 'chatbot-knowledge.php', 'fa-brain'],
        'chatbot-leads' => ['Chatbot Leads', 'chatbot-leads.php', 'fa-user-check'],
        'chatbot-conversations' => ['Chat Sessions', 'chatbot-conversations.php', 'fa-comments'],
        'inquiries' => ['Inquiries', 'inquiries.php', 'fa-envelope'],
        'services' => ['Services', 'services.php', 'fa-server'],
        'pricing' => ['Pricing Plans', 'pricing.php', 'fa-tags'],
        'settings' => ['Site Settings', 'settings.php', 'fa-gear'],
    ];
    ?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($title) ?> — TechAid Technology Admin</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <style>
    :root {
      --primary: #1554A5;
      --primary-dark: #0B2D57;
      --accent: #00D2FF;
      --success: #10B981;
      --danger: #EF4444;
      --warning: #F59E0B;
      --bg: #F1F5F9;
      --card: #FFFFFF;
      --border: #E2E8F0;
      --text-main: #0F172A;
      --text-muted: #64748B;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text-main); display: flex; min-height: 100vh; }
    .sidebar { width: 250px; background: var(--primary-dark); color: #fff; display: flex; flex-direction: column; flex-shrink: 0; }
    .brand { padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.1); font-weight: 800; font-size: 17px; display: flex; align-items: center; gap: 10px; }
    .brand span { color: var(--accent); }
    .nav-list { list-style: none; padding: 14px 10px; flex: 1; }
    .nav-item a { display: flex; align-items: center; gap: 10px; padding: 10px 14px; color: rgba(255,255,255,0.78); text-decoration: none; border-radius: 8px; font-size: 13.5px; font-weight: 600; margin-bottom: 4px; transition: 0.2s; }
    .nav-item a:hover, .nav-item a.active { background: var(--primary); color: #fff; }
    .sidebar-footer { padding: 16px; border-top: 1px solid rgba(255,255,255,0.1); font-size: 12px; display: flex; justify-content: space-between; align-items: center; }
    .main-wrap { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .topbar { background: #fff; padding: 14px 28px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
    .content { padding: 28px; max-width: 1400px; width: 100%; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: 0 2px 6px rgba(15,23,42,0.03); }
    .btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; border: none; cursor: pointer; text-decoration: none; transition: 0.2s; }
    .btn-primary { background: var(--primary); color: #fff; }
    .btn-primary:hover { background: var(--primary-dark); }
    .btn-secondary { background: #E2E8F0; color: var(--text-main); }
    .btn-danger { background: var(--danger); color: #fff; }
    .btn-sm { padding: 6px 11px; font-size: 12px; }
    .form-control { width: 100%; padding: 9px 12px; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 13.5px; outline: none; }
    .form-control:focus { border-color: var(--primary); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--border); }
    th { background: #F8FAFC; font-weight: 700; color: var(--text-muted); font-size: 12px; text-transform: uppercase; }
    .alert { padding: 12px 16px; border-radius: 8px; margin-bottom: 18px; font-size: 13px; font-weight: 600; }
    .alert-success { background: #D1FAE5; color: #065F46; }
    .alert-danger { background: #FEE2E2; color: #991B1B; }
  </style>
</head>
<body>
  <aside class="sidebar">
    <div class="brand"><i class="fa-solid fa-microchip"></i> TechAid <span>Admin</span></div>
    <ul class="nav-list">
      <?php foreach ($nav as $key => [$label, $href, $icon]): ?>
        <li class="nav-item">
          <a href="<?= e($href) ?>" class="<?= $active === $key ? 'active' : '' ?>">
            <i class="fa-solid <?= e($icon) ?>" style="width:18px;text-align:center;"></i> <?= e($label) ?>
          </a>
        </li>
      <?php endforeach; ?>
    </ul>
    <div class="sidebar-footer">
      <span><i class="fa-solid fa-user-shield"></i> <?= e($user) ?></span>
      <a href="logout.php" style="color:#FCA5A5;text-decoration:none;font-weight:700;">Logout</a>
    </div>
  </aside>
  <div class="main-wrap">
    <header class="topbar">
      <div style="font-weight:700;color:var(--primary-dark);"><?= e($title) ?></div>
      <a href="../index.html" target="_blank" class="btn btn-secondary btn-sm"><i class="fa-solid fa-globe"></i> View Website</a>
    </header>
    <main class="content">
    <?php
}

function admin_footer(): void
{
    ?>
    </main>
  </div>
</body>
</html>
    <?php
}

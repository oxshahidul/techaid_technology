<?php
declare(strict_types=1);
require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';
admin_require_auth();
admin_header('Site Settings', 'settings');
?>
<h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);margin-bottom:18px;">Site Settings</h2>
<div class="card">
  <p style="font-size:14px;color:var(--text-muted);">Company: <strong>TechAid Technology</strong> — Simplifying Your Digital World.</p>
  <p style="font-size:14px;color:var(--text-muted);margin-top:8px;">Hotline: <strong>01620-903488</strong> | Email: <strong>contact24.techaid@gmail.com</strong></p>
  <div style="margin-top:16px;"><a href="chatbot-settings.php" class="btn btn-primary">Manage Chatbot Settings</a></div>
</div>
<?php admin_footer(); ?>

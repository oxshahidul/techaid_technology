<?php

declare(strict_types=1);

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';

admin_require_auth();

$cPdo = get_chatbot_db();
$sessionsCount = (int) $cPdo->query("SELECT COUNT(*) FROM chat_sessions")->fetchColumn();
$leadsCount = (int) $cPdo->query("SELECT COUNT(*) FROM customer_leads")->fetchColumn();
$servicesCount = (int) $cPdo->query("SELECT COUNT(*) FROM services WHERE is_active = 1")->fetchColumn();
$faqsCount = (int) $cPdo->query("SELECT COUNT(*) FROM service_faqs WHERE is_published = 1")->fetchColumn();

admin_header('Dashboard Overview', 'dashboard');
?>
<h2 style="font-size:22px;font-weight:800;color:var(--primary-dark);margin-bottom:20px;">TechAid Technology — Admin Dashboard</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-bottom:28px;">
  <div class="card">
    <div style="font-size:12px;color:var(--text-muted);font-weight:700;">CHAT SESSIONS</div>
    <div style="font-size:28px;font-weight:800;color:var(--primary);margin-top:6px;"><?= $sessionsCount ?></div>
  </div>
  <div class="card">
    <div style="font-size:12px;color:var(--text-muted);font-weight:700;">CAPTURED LEADS</div>
    <div style="font-size:28px;font-weight:800;color:var(--success);margin-top:6px;"><?= $leadsCount ?></div>
  </div>
  <div class="card">
    <div style="font-size:12px;color:var(--text-muted);font-weight:700;">ACTIVE SERVICES</div>
    <div style="font-size:28px;font-weight:800;color:var(--primary-dark);margin-top:6px;"><?= $servicesCount ?></div>
  </div>
  <div class="card">
    <div style="font-size:12px;color:var(--text-muted);font-weight:700;">PUBLISHED FAQS</div>
    <div style="font-size:28px;font-weight:800;color:var(--warning);margin-top:6px;"><?= $faqsCount ?></div>
  </div>
</div>

<div class="card">
  <h3 style="font-size:16px;font-weight:800;margin-bottom:12px;">Quick Actions</h3>
  <div style="display:flex;gap:12px;flex-wrap:wrap;">
    <a href="chatbot-test.php" class="btn btn-primary"><i class="fa-solid fa-robot"></i> Open Training Simulator</a>
    <a href="chatbot-settings.php" class="btn btn-secondary"><i class="fa-solid fa-sliders"></i> Master Live Switch</a>
    <a href="chatbot-leads.php" class="btn btn-secondary"><i class="fa-solid fa-user-check"></i> View Customer Leads</a>
    <a href="chatbot-knowledge.php" class="btn btn-secondary"><i class="fa-solid fa-brain"></i> Manage Knowledge & FAQs</a>
  </div>
</div>
<?php admin_footer(); ?>

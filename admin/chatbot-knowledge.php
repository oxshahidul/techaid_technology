<?php

declare(strict_types=1);

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';

admin_require_auth();
$pdo = get_chatbot_db();
$tab = $_GET['tab'] ?? 'faqs';

$services = $pdo->query("SELECT * FROM services ORDER BY sort_order ASC, id ASC")->fetchAll();
$faqs = $pdo->query("
    SELECT f.*, COALESCE(s.name_en, 'General IT') as service_name 
    FROM service_faqs f 
    LEFT JOIN services s ON s.id = f.service_id 
    ORDER BY f.id DESC
")->fetchAll();

admin_header('Chatbot Knowledge & FAQs', 'chatbot-knowledge');
?>
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
  <div>
    <h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);">AI Chatbot Knowledge & FAQs</h2>
    <p style="font-size:13px;color:var(--text-muted);">Manage company service definitions and FAQ entries retrieved by Google Gemini.</p>
  </div>
</div>

<div style="display:flex;gap:10px;margin-bottom:20px;">
  <a href="?tab=faqs" class="btn <?= $tab === 'faqs' ? 'btn-primary' : 'btn-secondary' ?>">Service FAQs (<?= count($faqs) ?>)</a>
  <a href="?tab=services" class="btn <?= $tab === 'services' ? 'btn-primary' : 'btn-secondary' ?>">7 Core Services (<?= count($services) ?>)</a>
</div>

<div class="card">
  <?php if ($tab === 'services'): ?>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Service Name (EN / BN)</th>
          <th>Short Description</th>
          <th>Pricing</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($services as $s): ?>
          <tr>
            <td><?= (int) $s['id'] ?></td>
            <td><strong><?= e($s['name_en']) ?></strong><br><small style="color:var(--text-muted);"><?= e($s['name_bn']) ?></small></td>
            <td><?= e($s['short_desc_en']) ?></td>
            <td><?= e($s['verified_pricing'] ?: 'Custom Quote') ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  <?php else: ?>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Service</th>
          <th>Question (EN)</th>
          <th>Answer (EN)</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($faqs as $f): ?>
          <tr>
            <td><?= (int) $f['id'] ?></td>
            <td><span style="background:#EFF6FF;color:var(--primary);padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;"><?= e($f['service_name']) ?></span></td>
            <td><strong><?= e($f['question_en']) ?></strong></td>
            <td><?= e($f['answer_en']) ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  <?php endif; ?>
</div>
<?php admin_footer(); ?>

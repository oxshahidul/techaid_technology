<?php

declare(strict_types=1);

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';

admin_require_auth();
$pdo = get_chatbot_db();

$leads = $pdo->query("SELECT * FROM customer_leads ORDER BY id DESC")->fetchAll();
admin_header('Chatbot Customer Leads', 'chatbot-leads');
?>
<h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);margin-bottom:18px;">Chatbot Customer Leads & Quotes (<?= count($leads) ?>)</h2>
<div class="card">
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Name</th>
        <th>Phone / Email</th>
        <th>Service</th>
        <th>Message</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <?php foreach ($leads as $l): ?>
        <tr>
          <td>#<?= (int) $l['id'] ?></td>
          <td><strong><?= e($l['full_name']) ?></strong></td>
          <td><?= e($l['phone']) ?><br><small><?= e($l['email'] ?? '') ?></small></td>
          <td><?= e($l['service_name']) ?></td>
          <td style="max-width:300px;"><?= e($l['customer_message']) ?></td>
          <td><span style="background:#D1FAE5;color:#065F46;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;"><?= e($l['status']) ?></span></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php admin_footer(); ?>

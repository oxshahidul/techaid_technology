<?php
declare(strict_types=1);
require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';
admin_require_auth();
$pdo = get_main_db();
$rows = [];
try { $rows = $pdo->query("SELECT * FROM inquiries ORDER BY id DESC LIMIT 100")->fetchAll(); } catch (Throwable) {}
admin_header('Website Inquiries', 'inquiries');
?>
<h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);margin-bottom:18px;">Website Inquiries (<?= count($rows) ?>)</h2>
<div class="card">
  <table>
    <thead><tr><th>ID</th><th>Name</th><th>Contact</th><th>Subject / Service</th><th>Message</th></tr></thead>
    <tbody>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td>#<?= (int) ($r['id'] ?? 0) ?></td>
          <td><strong><?= e($r['name'] ?? $r['full_name'] ?? '') ?></strong></td>
          <td><?= e($r['phone'] ?? '') ?><br><small><?= e($r['email'] ?? '') ?></small></td>
          <td><?= e($r['subject'] ?? $r['service'] ?? '') ?></td>
          <td><?= e($r['message'] ?? '') ?></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php admin_footer(); ?>

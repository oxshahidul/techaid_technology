<?php
declare(strict_types=1);
require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';
admin_require_auth();
$pdo = get_chatbot_db();
$services = $pdo->query("SELECT * FROM services ORDER BY sort_order ASC")->fetchAll();
admin_header('Services', 'services');
?>
<h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);margin-bottom:18px;">Core IT Services (<?= count($services) ?>)</h2>
<div class="card">
  <table>
    <thead><tr><th>#</th><th>Service</th><th>Description</th><th>Status</th></tr></thead>
    <tbody>
      <?php foreach ($services as $s): ?>
        <tr>
          <td><?= (int) $s['id'] ?></td>
          <td><strong><?= e($s['name_en']) ?></strong><br><small><?= e($s['name_bn']) ?></small></td>
          <td><?= e($s['short_desc_en']) ?></td>
          <td><?= !empty($s['is_active']) ? '🟢 Active' : 'Inactive' ?></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php admin_footer(); ?>

<?php
declare(strict_types=1);
require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';
admin_require_auth();
$pdo = get_main_db();
$plans = [];
try { $plans = $pdo->query("SELECT * FROM pricing_plans ORDER BY id ASC")->fetchAll(); } catch (Throwable) {}
admin_header('Pricing Plans', 'pricing');
?>
<h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);margin-bottom:18px;">Pricing Plans (<?= count($plans) ?>)</h2>
<div class="card">
  <table>
    <thead><tr><th>ID</th><th>Plan Name</th><th>Description</th></tr></thead>
    <tbody>
      <?php foreach ($plans as $p): ?>
        <tr>
          <td>#<?= (int) ($p['id'] ?? 0) ?></td>
          <td><strong><?= e($p['name'] ?? $p['title'] ?? '') ?></strong></td>
          <td><?= e($p['description'] ?? '') ?></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php admin_footer(); ?>

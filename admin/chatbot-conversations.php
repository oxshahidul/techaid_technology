<?php

declare(strict_types=1);

require_once __DIR__ . '/layout.php';
require_once __DIR__ . '/chatbot-db.php';

admin_require_auth();
$pdo = get_chatbot_db();
$msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['delete_session'])) {
        $sid = (int) $_POST['delete_session'];
        $pdo->prepare("DELETE FROM chat_messages WHERE session_id = :sid")->execute(['sid' => $sid]);
        $pdo->prepare("DELETE FROM chat_sessions WHERE id = :sid")->execute(['sid' => $sid]);
        $msg = "Session #{$sid} deleted.";
    } elseif (isset($_POST['clear_all_sessions'])) {
        $pdo->exec("DELETE FROM chat_messages");
        $pdo->exec("DELETE FROM chat_sessions");
        $msg = 'All chat sessions cleared.';
    }
}

$sessions = $pdo->query("SELECT * FROM chat_sessions ORDER BY id DESC LIMIT 100")->fetchAll();
admin_header('Chat Sessions', 'chatbot-conversations');
?>
<?php if ($msg): ?><div class="alert alert-success"><?= e($msg) ?></div><?php endif; ?>
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
  <h2 style="font-size:21px;font-weight:800;color:var(--primary-dark);">Chat Sessions (<?= count($sessions) ?>)</h2>
  <form method="POST" onsubmit="return confirm('Clear all chat sessions?');">
    <button type="submit" name="clear_all_sessions" value="1" class="btn btn-danger btn-sm">Clear All Test Sessions</button>
  </form>
</div>
<div class="card">
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Session Token</th>
        <th>Language</th>
        <th>Messages</th>
        <th>Lead?</th>
        <th>Created</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody>
      <?php foreach ($sessions as $s): ?>
        <tr>
          <td>#<?= (int) $s['id'] ?></td>
          <td><code><?= e(substr($s['session_token'], 0, 22)) ?>...</code></td>
          <td><?= e(strtoupper($s['detected_language'] ?? 'en')) ?></td>
          <td><?= (int) $s['total_messages'] ?></td>
          <td><?= !empty($s['is_lead_converted']) ? '✅ Yes' : 'No' ?></td>
          <td><?= e($s['created_at']) ?></td>
          <td>
            <form method="POST" style="display:inline;" onsubmit="return confirm('Delete this session?');">
              <button type="submit" name="delete_session" value="<?= (int) $s['id'] ?>" class="btn btn-danger btn-sm"><i class="fa-solid fa-trash"></i> Delete</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php admin_footer(); ?>

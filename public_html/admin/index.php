<?php
// Bold Overseas Private Leads CRM — Auth Shell & App Bootstrap (zero inline JS/CSS, strict CSP).
declare(strict_types=1);

require_once dirname(__DIR__) . '/api/crm_store.php';

header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Cache-Control: no-store, private');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none';");

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
$hostRaw = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$hostOnly = strtolower((string) parse_url('http://' . $hostRaw, PHP_URL_HOST));
$isLocal = in_array($hostOnly, ['127.0.0.1', 'localhost', '::1'], true);

session_name('BO_CRM_SESS');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/admin',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

if (!empty($_SESSION['bo_crm_auth'])) {
    $last = (int) ($_SESSION['bo_crm_last'] ?? 0);
    if ($last > 0 && (time() - $last) > 3600) {
        $_SESSION = [];
        session_regenerate_id(true);
    } else {
        $_SESSION['bo_crm_last'] = time();
    }
}

if (empty($_SESSION['bo_crm_csrf'])) {
    $_SESSION['bo_crm_csrf'] = bin2hex(random_bytes(24));
}
$csrf = (string) $_SESSION['bo_crm_csrf'];

function e(mixed $v): string
{
    return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
}

function check_csrf(): bool
{
    $tok = (string) ($_POST['csrf'] ?? '');
    return $tok !== '' && hash_equals((string) ($_SESSION['bo_crm_csrf'] ?? ''), $tok);
}

function login_rate_file(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    return sys_get_temp_dir() . '/bo-crm-login-' . substr(hash('sha256', 'login|' . $ip), 0, 24) . '.json';
}

function login_rate_check(): bool
{
    $file = login_rate_file();
    if (!is_file($file)) return true;
    $hits = json_decode((string) @file_get_contents($file), true);
    if (!is_array($hits)) return true;
    $now = time();
    $hits = array_values(array_filter($hits, static fn($ts): bool => is_int($ts) && ($now - $ts) < 600));
    return count($hits) < 6;
}

function login_rate_record(bool $clear = false): void
{
    $file = login_rate_file();
    if ($clear) {
        @unlink($file);
        return;
    }
    $now = time();
    $hits = is_file($file) ? (json_decode((string) @file_get_contents($file), true) ?: []) : [];
    $hits = array_values(array_filter((array) $hits, static fn($ts): bool => is_int($ts) && ($now - $ts) < 600));
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits));
}

$cfg = bo_crm_config();
$configured = strlen((string) ($cfg['admin_password_hash'] ?? '')) > 20;
$setupKeyFile = bo_private_dir() . '/setup.key';
$hasSetupKey = is_file($setupKeyFile) && trim((string) @file_get_contents($setupKeyFile)) !== '';
$error = '';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    if (!check_csrf()) {
        $error = 'Session expired. Please refresh and try again.';
    } elseif ($action === 'setup' && !$configured && ($isLocal || $hasSetupKey)) {
        $pw = (string) ($_POST['password'] ?? '');
        $keyInput = trim((string) ($_POST['setup_key'] ?? ''));
        if (!$isLocal) {
            $expected = trim((string) @file_get_contents($setupKeyFile));
            if ($expected === '' || !hash_equals($expected, $keyInput)) {
                $error = 'Invalid setup key.';
            }
        }
        if ($error === '' && strlen($pw) < 10) {
            $error = 'Password must be at least 10 characters.';
        }
        if ($error === '') {
            $newCfg = [
                'admin_email' => 'boldoverseas9@gmail.com',
                'admin_password_hash' => password_hash($pw, PASSWORD_DEFAULT),
                'telegram_bot_token' => trim((string) ($_POST['telegram_bot_token'] ?? '')),
                'telegram_chat_id' => trim((string) ($_POST['telegram_chat_id'] ?? '')),
                'notify_emails' => ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com'],
                'team' => ['Founder'],
            ];
            if (bo_crm_write_config($newCfg)) {
                if ($hasSetupKey) @unlink($setupKeyFile);
                session_regenerate_id(true);
                $_SESSION['bo_crm_auth'] = true;
                $_SESSION['bo_crm_last'] = time();
                header('Location: /admin/');
                exit;
            }
            $error = 'Could not write bo_private/crm-config.php. Check folder permissions.';
        }
    } elseif ($action === 'login' && $configured) {
        if (!login_rate_check()) {
            $error = 'Too many failed attempts. Please wait 10 minutes.';
        } elseif (password_verify((string) ($_POST['password'] ?? ''), (string) $cfg['admin_password_hash'])) {
            login_rate_record(true);
            session_regenerate_id(true);
            $_SESSION['bo_crm_auth'] = true;
            $_SESSION['bo_crm_last'] = time();
            header('Location: /admin/');
            exit;
        } else {
            login_rate_record(false);
            $error = 'Incorrect password.';
        }
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        header('Location: /admin/');
        exit;
    }
}

$authed = !empty($_SESSION['bo_crm_auth']);
$bootJson = '';
if ($authed) {
    $boot = [
        'csrf' => $csrf,
        'leads' => bo_crm_list_leads([]),
        'bookings' => bo_booking_list(),
        'bookingStatuses' => BO_BOOKING_STATUSES,
        'bookingConfig' => $cfg['booking'],
        'recentActivity' => bo_crm_recent_activity(18),
        'statuses' => BO_CRM_STATUSES,
        'priorities' => BO_CRM_PRIORITIES,
        'docs' => BO_CRM_DOCS,
        'team' => array_values((array) ($cfg['team'] ?? ['Founder'])),
        'driver' => bo_crm_driver(),
        'telegramActive' => trim((string) ($cfg['telegram_bot_token'] ?? '')) !== '' && trim((string) ($cfg['telegram_chat_id'] ?? '')) !== '',
        'notifyEmails' => array_values((array) ($cfg['notify_emails'] ?? [])),
        'today' => gmdate('Y-m-d'),
    ];
    $bootJson = (string) json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
}
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Bold Overseas — CRM</title>
<link rel="icon" type="image/png" href="/favicon.png" sizes="128x128">
<link rel="stylesheet" href="/admin/assets/crm.css?v=5">
</head>
<body>
<?php if (!$configured): ?>
<main class="auth-page">
  <div class="auth-card">
    <img class="auth-card__logo" src="/images/brand/bold-logo.png" alt="Bold Overseas">
    <h1>One-Time CRM Setup</h1>
    <?php if ($error !== ''): ?><div class="alert alert--err"><?= e($error) ?></div><?php endif; ?>
    <?php if ($isLocal || $hasSetupKey): ?>
      <p class="auth-card__sub">Create your private password (stored outside <code>public_html</code>).</p>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <input type="hidden" name="action" value="setup">
        <?php if (!$isLocal): ?>
        <div class="field"><label for="sk">Setup Key</label><input id="sk" name="setup_key" type="password" class="input" required></div>
        <?php endif; ?>
        <div class="field"><label for="pw">New Admin Password (min 10 chars)</label><input id="pw" name="password" type="password" class="input" minlength="10" required autocomplete="new-password"></div>
        <div class="field"><label for="tgt">Telegram Bot Token (optional)</label><input id="tgt" name="telegram_bot_token" type="text" class="input" placeholder="123456:ABC..."></div>
        <div class="field"><label for="tgc">Telegram Chat ID (optional)</label><input id="tgc" name="telegram_chat_id" type="text" class="input" placeholder="987654321"></div>
        <button class="btn btn--primary btn--block" type="submit">Activate CRM</button>
      </form>
    <?php else: ?>
      <p class="auth-card__sub">Web setup is locked on production until you upload your private config file.</p>
      <div class="auth-note">
        1. Run locally: <code>php scripts/setup-crm.php</code><br>
        2. Upload <code>bo_private/</code> <strong>one folder above</strong> <code>public_html/</code> on Hostinger.<br>
        3. Refresh <code>/admin/</code> and sign in.
      </div>
      <p class="auth-foot">Website enquiries are already being saved safely in <code>bo_private/</code>.</p>
    <?php endif; ?>
  </div>
</main>
<?php elseif (!$authed): ?>
<main class="auth-page">
  <div class="auth-card">
    <img class="auth-card__logo" src="/images/brand/bold-logo.png" alt="Bold Overseas">
    <h1>Bold Overseas CRM</h1>
    <p class="auth-card__sub">Private founder &amp; counsellor workspace.</p>
    <?php if ($error !== ''): ?><div class="alert alert--err"><?= e($error) ?></div><?php endif; ?>
    <form method="post">
      <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
      <input type="hidden" name="action" value="login">
      <div class="field"><label for="pw">Workspace Password</label><input id="pw" name="password" type="password" class="input" required autofocus autocomplete="current-password"></div>
      <button class="btn btn--primary btn--block" type="submit">Sign In</button>
    </form>
  </div>
</main>
<?php else: ?>
<div id="bo-crm-app" class="app"></div>
<form id="bo-logout-form" method="post" class="hidden">
  <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
  <input type="hidden" name="action" value="logout">
</form>
<script id="bo-boot" type="application/json"><?= $bootJson ?></script>
<script type="module" src="/admin/assets/crm.js?v=5"></script>
<?php endif; ?>
</body>
</html>

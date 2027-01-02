<?php
// Bold Overseas Private Leads CRM — zero-dependency PHP dashboard (works with SQLite or atomic JSON fallback).
// Security: bcrypt login, HttpOnly+SameSite=Strict session, CSRF on all POSTs, rate limiting, strict CSP, noindex.
declare(strict_types=1);

require_once dirname(__DIR__) . '/api/crm_store.php';

header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Cache-Control: no-store, private');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none';");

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

// 60-minute idle timeout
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

function time_ago(string $iso): string
{
    $ts = strtotime($iso);
    if (!$ts) return $iso;
    $diff = max(0, time() - $ts);
    if ($diff < 60) return 'Just now';
    if ($diff < 3600) return floor($diff / 60) . 'm ago';
    if ($diff < 86400) return floor($diff / 3600) . 'h ago';
    if ($diff < 604800) return floor($diff / 86400) . 'd ago';
    return gmdate('j M Y', $ts);
}

function wa_reply_url(array $lead): string
{
    $digits = preg_replace('/\D+/', '', (string) ($lead['phone'] ?? ''));
    if ($digits === '') return '';
    if (strlen($digits) === 10) $digits = '91' . $digits;
    $name = trim((string) ($lead['name'] ?? ''));
    $dest = trim((string) ($lead['destination'] ?? ''));
    $greeting = 'Hi' . ($name !== '' ? ' ' . $name : '') . '! Thanks for reaching out to Bold Overseas'
        . ($dest !== '' ? ' about studying in ' . $dest : ' about studying abroad')
        . '. When is a good time for a quick free counselling call?';
    return 'https://wa.me/' . $digits . '?text=' . rawurlencode($greeting);
}

$cfg = bo_crm_config();
$configured = strlen((string) ($cfg['admin_password_hash'] ?? '')) > 20;
$setupKeyFile = bo_private_dir() . '/setup.key';
$hasSetupKey = is_file($setupKeyFile) && trim((string) @file_get_contents($setupKeyFile)) !== '';
$flash = '';
$error = '';

// Handle POST actions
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
            ];
            $outFile = bo_private_dir() . '/crm-config.php';
            $php = "<?php\nreturn " . var_export($newCfg, true) . ";\n";
            if (@file_put_contents($outFile, $php) !== false) {
                @chmod($outFile, 0600);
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
            $error = 'Too many failed attempts. Please wait 10 minutes and try again.';
        } else {
            $pw = (string) ($_POST['password'] ?? '');
            if (password_verify($pw, (string) $cfg['admin_password_hash'])) {
                login_rate_record(true);
                session_regenerate_id(true);
                $_SESSION['bo_crm_auth'] = true;
                $_SESSION['bo_crm_last'] = time();
                header('Location: /admin/');
                exit;
            }
            login_rate_record(false);
            $error = 'Incorrect password.';
        }
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        header('Location: /admin/');
        exit;
    } elseif (!empty($_SESSION['bo_crm_auth'])) {
        if ($action === 'update') {
            $id = (string) ($_POST['id'] ?? '');
            $ok = bo_crm_update_lead($id, [
                'status' => (string) ($_POST['status'] ?? 'new'),
                'notes' => (string) ($_POST['notes'] ?? ''),
                'follow_up' => (string) ($_POST['follow_up'] ?? ''),
            ]);
            $flash = $ok ? 'Lead updated.' : 'Could not update lead.';
        } elseif ($action === 'delete') {
            $id = (string) ($_POST['id'] ?? '');
            $ok = bo_crm_delete_lead($id);
            $flash = $ok ? 'Lead deleted.' : 'Lead not found.';
        } elseif ($action === 'add_lead') {
            $fields = array_filter([
                'Name' => trim((string) ($_POST['name'] ?? '')),
                'Phone' => trim((string) ($_POST['phone'] ?? '')),
                'Email' => trim((string) ($_POST['email'] ?? '')),
                'Destination' => trim((string) ($_POST['destination'] ?? '')),
                'Intake' => trim((string) ($_POST['intake'] ?? '')),
                'Message' => trim((string) ($_POST['message'] ?? '')),
                'Page' => '/admin/ (manual)',
            ], static fn($v) => $v !== '');
            if (empty($fields['Name']) && empty($fields['Phone']) && empty($fields['Email'])) {
                $error = 'Please enter at least a name, phone, or email.';
            } else {
                $fields['_status'] = (string) ($_POST['status'] ?? 'new');
                $fields['_follow_up'] = (string) ($_POST['follow_up'] ?? '');
                $saved = bo_crm_save_lead($fields, (string) ($_POST['source'] ?? 'manual'));
                $flash = $saved ? 'Added lead ' . $saved['id'] . '.' : 'Could not save lead.';
            }
        } elseif ($action === 'export_csv') {
            $rows = bo_crm_list_leads([
                'status' => (string) ($_POST['filter_status'] ?? 'all'),
                'destination' => (string) ($_POST['filter_dest'] ?? 'all'),
                'q' => (string) ($_POST['filter_q'] ?? ''),
            ]);
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="bold-overseas-leads-' . gmdate('Y-m-d') . '.csv"');
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Created (UTC)', 'Status', 'Source', 'Name', 'Phone', 'Email', 'Destination', 'Intake', 'Follow-up', 'Message', 'Notes', 'Page']);
            foreach ($rows as $r) {
                fputcsv($out, array_map('bo_crm_csv_cell', [
                    $r['id'] ?? '',
                    $r['created_at'] ?? '',
                    BO_CRM_STATUSES[$r['status'] ?? 'new'] ?? ($r['status'] ?? ''),
                    $r['source'] ?? '',
                    $r['name'] ?? '',
                    $r['phone'] ?? '',
                    $r['email'] ?? '',
                    $r['destination'] ?? '',
                    $r['intake'] ?? '',
                    $r['follow_up'] ?? '',
                    $r['message'] ?? '',
                    $r['notes'] ?? '',
                    $r['page'] ?? '',
                ]));
            }
            fclose($out);
            exit;
        }
    }
}

$authed = !empty($_SESSION['bo_crm_auth']);
$filterStatus = (string) ($_GET['status'] ?? 'all');
$filterDest = (string) ($_GET['destination'] ?? 'all');
$filterQ = trim((string) ($_GET['q'] ?? ''));

$allLeads = $authed ? bo_crm_list_leads([]) : [];
$leads = $authed ? bo_crm_list_leads(['status' => $filterStatus, 'destination' => $filterDest, 'q' => $filterQ]) : [];

$today = gmdate('Y-m-d');
$kpiTotal = count($allLeads);
$kpiNew = 0;
$kpiActive = 0;
$kpiApproved = 0;
$kpiDue = 0;
$destOptions = [];
foreach ($allLeads as $r) {
    $st = (string) ($r['status'] ?? 'new');
    if ($st === 'new') $kpiNew++;
    if (in_array($st, ['contacted', 'booked', 'applied'], true)) $kpiActive++;
    if ($st === 'approved') $kpiApproved++;
    $fu = (string) ($r['follow_up'] ?? '');
    if ($fu !== '' && $fu <= $today && !in_array($st, ['approved', 'closed'], true)) $kpiDue++;
    $d = trim((string) ($r['destination'] ?? ''));
    if ($d !== '') $destOptions[strtolower($d)] = $d;
}
asort($destOptions);
$tgActive = trim((string) ($cfg['telegram_bot_token'] ?? '')) !== '' && trim((string) ($cfg['telegram_chat_id'] ?? '')) !== '';
$driver = bo_crm_driver();
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Bold Overseas — Leads CRM</title>
<link rel="icon" type="image/png" href="/favicon.png" sizes="128x128">
<style>
:root{--navy:#0b3b7a;--navy-dark:#06142e;--coral:#ff595c;--soft:#ecf2f7;--paper:#f6f9fc;--line:rgba(11,59,122,.12);--ink:#0b1a2e;--muted:#52647c;--green:#15803d;--green-bg:rgba(22,163,74,.11);--amber:#b45309;--amber-bg:rgba(245,158,11,.13);--radius:18px;--shadow:0 18px 45px -24px rgba(6,20,46,.22),0 2px 8px -4px rgba(11,59,122,.08);}
*{box-sizing:border-box}
body{margin:0;font-family:Inter,"Figtree",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--paper);color:var(--ink);line-height:1.45;-webkit-font-smoothing:antialiased}
a{color:var(--navy);text-decoration:none}
button,input,select,textarea{font:inherit;color:inherit}
.top{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.top__in{max-width:1280px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:12px}
.brand img{height:34px;width:auto;display:block}
.brand__badge{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--navy);background:var(--soft);padding:5px 10px;border-radius:999px}
.top__right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wrap{max-width:1280px;margin:0 auto;padding:24px 20px 64px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);background:#fff;color:var(--navy);font-size:13px;font-weight:700;padding:9px 15px;border-radius:999px;cursor:pointer;transition:.16s ease;white-space:nowrap}
.btn:hover{background:var(--soft);border-color:rgba(11,59,122,.28)}
.btn--navy{background:var(--navy);border-color:var(--navy);color:#fff}
.btn--navy:hover{background:#082d5e;border-color:#082d5e}
.btn--coral{background:var(--coral);border-color:var(--coral);color:#fff}
.btn--coral:hover{background:#e64548;border-color:#e64548}
.btn--wa{background:#16a34a;border-color:#16a34a;color:#fff}
.btn--wa:hover{background:#12803a;border-color:#12803a}
.btn--danger{color:#b91c1c;border-color:rgba(185,28,28,.2)}
.btn--danger:hover{background:rgba(185,28,28,.07);border-color:rgba(185,28,28,.4)}
.btn--sm{padding:6px 12px;font-size:12px}
.auth{min-height:calc(100dvh - 40px);display:grid;place-items:center;padding:24px}
.auth__card{width:min(440px,100%);background:#fff;border:1px solid var(--line);border-radius:24px;padding:34px 30px;box-shadow:var(--shadow)}
.auth__card img{height:40px;margin-bottom:18px;display:block}
.auth__card h1{margin:0 0 6px;font-size:24px;font-weight:900;letter-spacing:-.02em;color:var(--navy)}
.auth__card p{margin:0 0 20px;font-size:14px;color:var(--muted)}
.field{display:grid;gap:6px;margin-bottom:14px}
.field label{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.input{width:100%;padding:11px 13px;border:1px solid rgba(11,59,122,.2);border-radius:12px;background:#fff;font-size:14px;outline:none}
.input:focus{border-color:var(--navy);box-shadow:0 0 0 3px rgba(11,59,122,.14)}
textarea.input{min-height:74px;resize:vertical}
.alert{padding:11px 14px;border-radius:12px;font-size:13px;font-weight:600;margin-bottom:16px}
.alert--err{background:rgba(255,89,92,.12);color:#991b1b;border:1px solid rgba(255,89,92,.25)}
.alert--ok{background:var(--green-bg);color:var(--green);border:1px solid rgba(22,163,74,.25)}
.sysbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:18px;font-size:12px;color:var(--muted)}
.sysbar__pills{display:flex;gap:8px;flex-wrap:wrap}
.pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--soft);color:var(--navy)}
.pill--ok{background:var(--green-bg);color:var(--green)}
.pill--warn{background:var(--amber-bg);color:var(--amber)}
.kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-bottom:20px}
.kpi{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:18px 20px;box-shadow:0 6px 20px -14px rgba(6,20,46,.18)}
.kpi__label{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.kpi__val{font-size:30px;font-weight:900;letter-spacing:-.03em;color:var(--navy);margin-top:4px}
.kpi--coral .kpi__val{color:var(--coral)}
.toolbar{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:16px}
.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;flex:1;min-width:240px}
.filters .input{width:auto;min-width:190px;padding:8px 12px}
.filters input[type="search"]{flex:1;min-width:240px;max-width:380px}
.tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px}
.tab{padding:7px 14px;border-radius:999px;font-size:12.5px;font-weight:700;border:1px solid var(--line);background:#fff;color:var(--muted)}
.tab.is-active{background:var(--navy);border-color:var(--navy);color:#fff}
.leads{display:grid;gap:14px}
.card{background:#fff;border:1px solid var(--line);border-radius:20px;padding:18px 20px;box-shadow:0 8px 24px -18px rgba(6,20,46,.22);display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px}
.card__head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px;flex-wrap:wrap}
.card__name{margin:0;font-size:18px;font-weight:800;color:var(--navy);letter-spacing:-.01em}
.card__meta{font-size:12px;color:var(--muted);display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:2px}
.card__contacts{display:flex;flex-wrap:wrap;gap:10px 18px;font-size:13.5px;margin:10px 0}
.card__contacts a{font-weight:600;color:var(--ink)}
.card__contacts a:hover{color:var(--navy);text-decoration:underline}
.card__msg{margin:8px 0 12px;padding:11px 13px;background:var(--paper);border-radius:12px;font-size:13.5px;white-space:pre-wrap;color:var(--ink)}
.card__actions{display:flex;flex-wrap:wrap;gap:7px}
.card__right{border-left:1px solid var(--line);padding-left:18px;display:grid;gap:10px;align-content:start}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.overdue{border-color:var(--coral)!important;color:#b91c1c;background:rgba(255,89,92,.06)}
.empty{background:#fff;border:1px dashed rgba(11,59,122,.25);border-radius:20px;padding:44px 24px;text-align:center;color:var(--muted)}
.status-chip{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;padding:4px 10px;border-radius:999px;background:var(--soft);color:var(--navy)}
.st-new{background:rgba(255,89,92,.14);color:#b91c1c}
.st-contacted{background:rgba(14,165,233,.15);color:#0369a1}
.st-booked{background:rgba(124,58,237,.13);color:#6d28d9}
.st-applied{background:var(--amber-bg);color:var(--amber)}
.st-approved{background:var(--green-bg);color:var(--green)}
.st-closed{background:rgba(100,116,139,.14);color:#475569}
dialog.dlg{width:min(540px,calc(100vw - 24px));border:1px solid var(--line);border-radius:22px;padding:0;box-shadow:0 32px 80px -28px rgba(6,20,46,.45)}
dialog.dlg::backdrop{background:rgba(6,20,46,.45);backdrop-filter:blur(4px)}
.dlg__head{padding:18px 22px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between}
.dlg__head h2{margin:0;font-size:18px;font-weight:900;color:var(--navy)}
.dlg__body{padding:20px 22px}
code{background:var(--soft);padding:2px 6px;border-radius:6px;font-size:12.5px}
@media(max-width:960px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpis .kpi:last-child{grid-column:1 / -1}.card{grid-template-columns:1fr}.card__right{border-left:0;border-top:1px solid var(--line);padding:14px 0 0}}
@media(max-width:520px){.wrap{padding:16px 12px 48px}.row2{grid-template-columns:1fr}.kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.kpi{padding:14px}.kpi__val{font-size:24px}.filters .input,.filters input[type="search"]{width:100%;min-width:0;max-width:none;flex:none}}
</style>
</head>
<body>
<?php if (!$configured): ?>
<main class="auth">
  <div class="auth__card">
    <img src="/images/brand/bold-logo.png" alt="Bold Overseas">
    <h1>CRM Setup</h1>
    <?php if ($error !== ''): ?><div class="alert alert--err"><?= e($error) ?></div><?php endif; ?>
    <?php if ($isLocal || $hasSetupKey): ?>
      <p>Create your private admin password (saved outside <code>public_html</code>).</p>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <input type="hidden" name="action" value="setup">
        <?php if (!$isLocal): ?>
        <div class="field"><label for="sk">Setup Key</label><input id="sk" name="setup_key" type="password" class="input" required></div>
        <?php endif; ?>
        <div class="field"><label for="pw">New Admin Password (min 10 chars)</label><input id="pw" name="password" type="password" class="input" minlength="10" required autocomplete="new-password"></div>
        <div class="field"><label for="tgt">Telegram Bot Token (optional, free alerts)</label><input id="tgt" name="telegram_bot_token" type="text" class="input" placeholder="123456:ABC..."></div>
        <div class="field"><label for="tgc">Telegram Chat ID (optional)</label><input id="tgc" name="telegram_chat_id" type="text" class="input" placeholder="987654321"></div>
        <button class="btn btn--navy" style="width:100%;padding:12px" type="submit">Create Private CRM</button>
      </form>
    <?php else: ?>
      <p>For security, web setup is locked on production until you upload <code>bo_private/crm-config.php</code> <strong>one folder above</strong> <code>public_html</code>.</p>
      <div class="card__msg" style="font-size:12.5px">1. Run locally: <code>php scripts/setup-crm.php</code><br>2. Upload the generated <code>bo_private/</code> folder next to <code>public_html/</code> on Hostinger (not inside it).<br>3. Refresh <code>/admin/</code> and sign in.</div>
      <p style="font-size:12.5px;margin:0">Note: Enquiries submitted right now are already being saved safely in <code>bo_private/</code> and emailed to your team.</p>
    <?php endif; ?>
  </div>
</main>
<?php elseif (!$authed): ?>
<main class="auth">
  <div class="auth__card">
    <img src="/images/brand/bold-logo.png" alt="Bold Overseas">
    <h1>Leads CRM</h1>
    <p>Private founder &amp; counsellor workspace.</p>
    <?php if ($error !== ''): ?><div class="alert alert--err"><?= e($error) ?></div><?php endif; ?>
    <form method="post">
      <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
      <input type="hidden" name="action" value="login">
      <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" class="input" required autofocus autocomplete="current-password"></div>
      <button class="btn btn--navy" style="width:100%;padding:12px" type="submit">Sign In</button>
    </form>
  </div>
</main>
<?php else: ?>
<header class="top">
  <div class="top__in">
    <div class="brand">
      <a href="/admin/"><img src="/images/brand/bold-logo.png" alt="Bold Overseas"></a>
      <span class="brand__badge">Leads CRM</span>
    </div>
    <div class="top__right">
      <button class="btn btn--coral" type="button" onclick="document.getElementById('addDlg').showModal()">+ Add Lead</button>
      <form method="post" style="display:inline">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <input type="hidden" name="action" value="export_csv">
        <input type="hidden" name="filter_status" value="<?= e($filterStatus) ?>">
        <input type="hidden" name="filter_dest" value="<?= e($filterDest) ?>">
        <input type="hidden" name="filter_q" value="<?= e($filterQ) ?>">
        <button class="btn" type="submit">Export CSV</button>
      </form>
      <a class="btn" href="/" target="_blank" rel="noopener">View Site</a>
      <form method="post" style="display:inline">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <input type="hidden" name="action" value="logout">
        <button class="btn" type="submit">Sign Out</button>
      </form>
    </div>
  </div>
</header>

<main class="wrap">
  <?php if ($flash !== ''): ?><div class="alert alert--ok"><?= e($flash) ?></div><?php endif; ?>
  <?php if ($error !== ''): ?><div class="alert alert--err"><?= e($error) ?></div><?php endif; ?>

  <div class="sysbar">
    <div class="sysbar__pills">
      <span class="pill pill--ok">Storage: <?= strtoupper($driver) ?> (outside public_html)</span>
      <span class="pill pill--ok">Email: boldoverseas9 + sheshiprem</span>
      <span class="pill <?= $tgActive ? 'pill--ok' : 'pill--warn' ?>">Telegram alerts: <?= $tgActive ? 'ON' : 'Not configured' ?></span>
    </div>
    <span>Showing <?= count($leads) ?> of <?= $kpiTotal ?> leads</span>
  </div>

  <section class="kpis" aria-label="Lead summary">
    <div class="kpi"><div class="kpi__label">Total Leads</div><div class="kpi__val"><?= $kpiTotal ?></div></div>
    <div class="kpi kpi--coral"><div class="kpi__label">New / Uncontacted</div><div class="kpi__val"><?= $kpiNew ?></div></div>
    <div class="kpi"><div class="kpi__label">Active Pipeline</div><div class="kpi__val"><?= $kpiActive ?></div></div>
    <div class="kpi"><div class="kpi__label">Visa Approved</div><div class="kpi__val"><?= $kpiApproved ?></div></div>
    <div class="kpi <?= $kpiDue > 0 ? 'kpi--coral' : '' ?>"><div class="kpi__label">Follow-ups Due</div><div class="kpi__val"><?= $kpiDue ?></div></div>
  </section>

  <nav class="tabs" aria-label="Status filters">
    <a class="tab <?= $filterStatus === 'all' ? 'is-active' : '' ?>" href="?status=all&amp;destination=<?= e(rawurlencode($filterDest)) ?>&amp;q=<?= e(rawurlencode($filterQ)) ?>">All (<?= $kpiTotal ?>)</a>
    <?php foreach (BO_CRM_STATUSES as $key => $label):
      $cnt = count(array_filter($allLeads, static fn(array $r): bool => ($r['status'] ?? 'new') === $key));
    ?>
      <a class="tab <?= $filterStatus === $key ? 'is-active' : '' ?>" href="?status=<?= e($key) ?>&amp;destination=<?= e(rawurlencode($filterDest)) ?>&amp;q=<?= e(rawurlencode($filterQ)) ?>"><?= e($label) ?> (<?= $cnt ?>)</a>
    <?php endforeach; ?>
  </nav>

  <form class="toolbar" method="get">
    <div class="filters">
      <input type="hidden" name="status" value="<?= e($filterStatus) ?>">
      <input class="input" type="search" name="q" value="<?= e($filterQ) ?>" placeholder="Search name, phone, email, note…">
      <select class="input" name="destination">
        <option value="all">All destinations</option>
        <?php foreach ($destOptions as $key => $label): ?>
          <option value="<?= e($key) ?>" <?= strtolower($filterDest) === $key ? 'selected' : '' ?>><?= e($label) ?></option>
        <?php endforeach; ?>
      </select>
      <button class="btn btn--navy" type="submit">Filter</button>
      <?php if ($filterQ !== '' || $filterDest !== 'all' || $filterStatus !== 'all'): ?>
        <a class="btn" href="/admin/">Reset</a>
      <?php endif; ?>
    </div>
  </form>

  <section class="leads">
    <?php if (empty($leads)): ?>
      <div class="empty">
        <strong>No leads found.</strong><br>
        Every submission from <code>/contact</code>, the footer form, or <strong>+ Add Lead</strong> appears here instantly.
      </div>
    <?php else: ?>
      <?php foreach ($leads as $r):
        $id = (string) ($r['id'] ?? '');
        $st = (string) ($r['status'] ?? 'new');
        $fu = (string) ($r['follow_up'] ?? '');
        $isOverdue = $fu !== '' && $fu <= $today && !in_array($st, ['approved', 'closed'], true);
        $waUrl = wa_reply_url($r);
        $telClean = preg_replace('/[^+\d]/', '', (string) ($r['phone'] ?? ''));
      ?>
      <article class="card">
        <div>
          <div class="card__head">
            <div>
              <h2 class="card__name"><?= e(($r['name'] ?? '') !== '' ? $r['name'] : 'Website Enquiry') ?></h2>
              <div class="card__meta">
                <code><?= e($id) ?></code>
                <span><?= e(time_ago((string) ($r['created_at'] ?? ''))) ?></span>
                <span>· <?= e(str_replace('_', ' ', (string) ($r['source'] ?? 'contact_form'))) ?></span>
                <?php if (($r['destination'] ?? '') !== ''): ?><span class="pill"><?= e($r['destination']) ?></span><?php endif; ?>
                <?php if (($r['intake'] ?? '') !== ''): ?><span class="pill"><?= e($r['intake']) ?></span><?php endif; ?>
              </div>
            </div>
            <span class="status-chip st-<?= e($st) ?>"><?= e(BO_CRM_STATUSES[$st] ?? $st) ?></span>
          </div>

          <div class="card__contacts">
            <?php if ($telClean !== ''): ?><a href="tel:<?= e($telClean) ?>"><?= e($r['phone']) ?></a><?php endif; ?>
            <?php if (($r['email'] ?? '') !== ''): ?><a href="mailto:<?= e($r['email']) ?>"><?= e($r['email']) ?></a><?php endif; ?>
            <?php if (($r['page'] ?? '') !== ''): ?><span style="color:var(--muted);font-size:12px">Page: <?= e($r['page']) ?></span><?php endif; ?>
          </div>

          <?php if (($r['message'] ?? '') !== ''): ?>
            <div class="card__msg"><?= e($r['message']) ?></div>
          <?php endif; ?>

          <div class="card__actions">
            <?php if ($telClean !== ''): ?><a class="btn btn--sm" href="tel:<?= e($telClean) ?>">Call</a><?php endif; ?>
            <?php if ($waUrl !== ''): ?><a class="btn btn--wa btn--sm" href="<?= e($waUrl) ?>" target="_blank" rel="noopener">WhatsApp Reply</a><?php endif; ?>
            <?php if (($r['email'] ?? '') !== ''): ?><a class="btn btn--sm" href="mailto:<?= e($r['email']) ?>">Email</a><?php endif; ?>
          </div>
        </div>

        <form class="card__right" method="post">
          <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
          <input type="hidden" name="action" value="update">
          <input type="hidden" name="id" value="<?= e($id) ?>">
          <div class="row2">
            <div class="field" style="margin:0">
              <label for="st-<?= e($id) ?>">Status</label>
              <select id="st-<?= e($id) ?>" class="input" name="status" style="padding:8px 10px">
                <?php foreach (BO_CRM_STATUSES as $k => $lbl): ?>
                  <option value="<?= e($k) ?>" <?= $st === $k ? 'selected' : '' ?>><?= e($lbl) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="field" style="margin:0">
              <label for="fu-<?= e($id) ?>">Follow-up<?= $isOverdue ? ' (Due!)' : '' ?></label>
              <input id="fu-<?= e($id) ?>" class="input <?= $isOverdue ? 'overdue' : '' ?>" type="date" name="follow_up" value="<?= e($fu) ?>" style="padding:7px 10px">
            </div>
          </div>
          <div class="field" style="margin:0">
            <label for="nt-<?= e($id) ?>">Counselor Notes</label>
            <textarea id="nt-<?= e($id) ?>" class="input" name="notes" placeholder="Budget, IELTS score, next call notes…"><?= e($r['notes'] ?? '') ?></textarea>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <button class="btn btn--navy btn--sm" type="submit">Save Changes</button>
            <button class="btn btn--danger btn--sm" type="submit" form="del-<?= e($id) ?>" onclick="return confirm('Delete lead <?= e($id) ?>?')">Delete</button>
          </div>
        </form>
        <form id="del-<?= e($id) ?>" method="post" style="display:none">
          <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
          <input type="hidden" name="action" value="delete">
          <input type="hidden" name="id" value="<?= e($id) ?>">
        </form>
      </article>
      <?php endforeach; ?>
    <?php endif; ?>
  </section>
</main>

<dialog id="addDlg" class="dlg">
  <div class="dlg__head">
    <h2>Add Walk-in / Call Lead</h2>
    <button class="btn btn--sm" type="button" onclick="document.getElementById('addDlg').close()">Close</button>
  </div>
  <form class="dlg__body" method="post">
    <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
    <input type="hidden" name="action" value="add_lead">
    <div class="row2">
      <div class="field"><label>Student Name</label><input class="input" name="name" required></div>
      <div class="field"><label>Phone / WhatsApp</label><input class="input" name="phone" placeholder="+91 98765 43210"></div>
    </div>
    <div class="row2">
      <div class="field"><label>Email</label><input class="input" name="email" type="email"></div>
      <div class="field"><label>Destination</label><input class="input" name="destination" placeholder="UK, USA, Germany…"></div>
    </div>
    <div class="row2">
      <div class="field"><label>Source</label>
        <select class="input" name="source">
          <option value="walk_in">Walk-in</option>
          <option value="phone_call">Phone Call</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="instagram">Instagram</option>
          <option value="referral">Referral</option>
          <option value="manual">Other</option>
        </select>
      </div>
      <div class="field"><label>Follow-up Date</label><input class="input" name="follow_up" type="date"></div>
    </div>
    <div class="field"><label>Intake</label><input class="input" name="intake" placeholder="Fall 2027"></div>
    <div class="field"><label>Message / Profile Notes</label><textarea class="input" name="message" placeholder="Course, budget, IELTS status…"></textarea></div>
    <button class="btn btn--navy" style="width:100%;padding:12px" type="submit">Save Lead</button>
  </form>
</dialog>
<?php endif; ?>
</body>
</html>

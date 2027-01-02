<?php
// Bold Overseas CRM authenticated JSON API (drag-and-drop Kanban, instant notes, checklists, CSV export, team settings).
declare(strict_types=1);

require_once dirname(__DIR__) . '/api/crm_store.php';

header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';

session_name('BO_CRM_SESS');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/admin',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

function api_out(int $code, array $body): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (empty($_SESSION['bo_crm_auth'])) {
    api_out(401, ['ok' => false, 'error' => 'unauthorized']);
}
$last = (int) ($_SESSION['bo_crm_last'] ?? 0);
if ($last > 0 && (time() - $last) > 3600) {
    $_SESSION = [];
    session_regenerate_id(true);
    api_out(401, ['ok' => false, 'error' => 'session_expired']);
}
$_SESSION['bo_crm_last'] = time();

$cfg = bo_crm_config();
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    $action = (string) ($_GET['action'] ?? 'bootstrap');
    if ($action === 'export_csv') {
        $rows = bo_crm_list_leads([
            'status' => (string) ($_GET['status'] ?? 'all'),
            'destination' => (string) ($_GET['destination'] ?? 'all'),
            'q' => (string) ($_GET['q'] ?? ''),
        ]);
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="bold-overseas-leads-' . gmdate('Y-m-d') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['ID', 'Created (UTC)', 'Stage', 'Priority', 'Owner', 'Source', 'Name', 'Phone', 'Email', 'Destination', 'Course', 'Intake', 'Budget', 'Test Score', 'Follow-up', 'Docs Done', 'Message', 'Notes', 'Page']);
        foreach ($rows as $r) {
            $done = count(array_filter($r['docs']));
            fputcsv($out, array_map('bo_crm_csv_cell', [
                $r['id'], $r['created_at'], BO_CRM_STATUSES[$r['status']] ?? $r['status'],
                BO_CRM_PRIORITIES[$r['priority']] ?? $r['priority'], $r['owner'], $r['source'],
                $r['name'], $r['phone'], $r['email'], $r['destination'], $r['course'], $r['intake'],
                $r['budget'], $r['test_score'], $r['follow_up'], $done . '/' . count(BO_CRM_DOCS),
                $r['message'], $r['notes'], $r['page'],
            ]));
        }
        fclose($out);
        exit;
    }
    api_out(200, [
        'ok' => true,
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
    ]);
}

if ($method !== 'POST') {
    header('Allow: GET, POST');
    api_out(405, ['ok' => false, 'error' => 'method_not_allowed']);
}

// Same-origin + strict CSRF header check on every mutation
$host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$hostNoPort = strtolower((string) parse_url('http://' . $host, PHP_URL_HOST));
$origin = trim((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
if ($origin !== '') {
    $oh = strtolower((string) parse_url($origin, PHP_URL_HOST));
    if (!in_array($oh, array_filter([$host, $hostNoPort, 'www.boldoverseas.com', 'boldoverseas.com']), true)) {
        api_out(403, ['ok' => false, 'error' => 'forbidden_origin']);
    }
}
$csrfHeader = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
$csrfSess = (string) ($_SESSION['bo_crm_csrf'] ?? '');
if ($csrfHeader === '' || $csrfSess === '' || !hash_equals($csrfSess, $csrfHeader)) {
    api_out(403, ['ok' => false, 'error' => 'invalid_csrf']);
}

$raw = (string) file_get_contents('php://input', false, null, 0, 32769);
if (strlen($raw) > 32768) {
    api_out(413, ['ok' => false, 'error' => 'payload_too_large']);
}
$in = json_decode($raw, true);
if (!is_array($in)) {
    api_out(400, ['ok' => false, 'error' => 'invalid_json']);
}

$action = (string) ($in['action'] ?? '');

if ($action === 'create_lead') {
    $name = trim((string) ($in['name'] ?? ''));
    $phone = trim((string) ($in['phone'] ?? ''));
    $email = trim((string) ($in['email'] ?? ''));
    if ($name === '' && $phone === '' && $email === '') {
        api_out(422, ['ok' => false, 'error' => 'Please enter at least a name, phone, or email.']);
    }
    if (empty($in['force'])) {
        $dups = bo_crm_find_duplicates($phone, $email);
        if ($dups) {
            api_out(409, ['ok' => false, 'error' => 'duplicate_found', 'duplicates' => $dups]);
        }
    }
    $fields = [
        'Name' => $name,
        'Phone' => $phone,
        'Email' => $email,
        'Destination' => trim((string) ($in['destination'] ?? '')),
        'Course' => trim((string) ($in['course'] ?? '')),
        'Intake' => trim((string) ($in['intake'] ?? '')),
        'Budget' => trim((string) ($in['budget'] ?? '')),
        'Test Score' => trim((string) ($in['test_score'] ?? '')),
        'Message' => trim((string) ($in['message'] ?? '')),
        'Page' => '/admin/ (manual)',
        '_status' => (string) ($in['status'] ?? 'new'),
        '_priority' => (string) ($in['priority'] ?? 'normal'),
        '_owner' => trim((string) ($in['owner'] ?? '')),
        '_follow_up' => trim((string) ($in['follow_up'] ?? '')),
        '_actor' => trim((string) ($in['actor'] ?? 'Founder')) ?: 'Founder',
    ];
    $saved = bo_crm_save_lead($fields, (string) ($in['source'] ?? 'walk_in'));
    if (!$saved) api_out(500, ['ok' => false, 'error' => 'save_failed']);
    api_out(201, ['ok' => true, 'lead' => $saved]);
}

if ($action === 'update_lead') {
    $id = (string) ($in['id'] ?? '');
    $patch = is_array($in['patch'] ?? null) ? $in['patch'] : [];
    $actor = trim((string) ($in['actor'] ?? 'Founder')) ?: 'Founder';
    $updated = bo_crm_patch_lead($id, $patch, $actor);
    if (!$updated) api_out(404, ['ok' => false, 'error' => 'lead_not_found']);
    api_out(200, ['ok' => true, 'lead' => $updated]);
}

if ($action === 'add_activity') {
    $id = (string) ($in['id'] ?? '');
    $type = (string) ($in['type'] ?? 'note');
    $text = trim((string) ($in['text'] ?? ''));
    $actor = trim((string) ($in['actor'] ?? 'Founder')) ?: 'Founder';
    $updated = bo_crm_add_activity($id, $type, $text, $actor);
    if (!$updated) api_out(422, ['ok' => false, 'error' => 'could_not_log_activity']);
    api_out(200, ['ok' => true, 'lead' => $updated]);
}

if ($action === 'delete_lead') {
    $id = (string) ($in['id'] ?? '');
    if (!bo_crm_delete_lead($id)) api_out(404, ['ok' => false, 'error' => 'lead_not_found']);
    api_out(200, ['ok' => true, 'id' => $id]);
}

if ($action === 'update_team') {
    $rawTeam = $in['team'] ?? [];
    if (!is_array($rawTeam)) api_out(422, ['ok' => false, 'error' => 'invalid_team']);
    $team = [];
    foreach ($rawTeam as $m) {
        $n = bo_crm_str($m, 40);
        if ($n !== '' && !in_array($n, $team, true)) $team[] = $n;
    }
    if (!$team) $team = ['Founder'];
    $team = array_slice($team, 0, 20);
    $cfg['team'] = $team;
    if (!bo_crm_write_config($cfg)) api_out(500, ['ok' => false, 'error' => 'write_failed']);
    api_out(200, ['ok' => true, 'team' => $team]);
}

if ($action === 'change_password') {
    $cur = (string) ($in['current_password'] ?? '');
    $nextPw = (string) ($in['new_password'] ?? '');
    if (!password_verify($cur, (string) ($cfg['admin_password_hash'] ?? ''))) {
        api_out(403, ['ok' => false, 'error' => 'Current password is incorrect.']);
    }
    if (strlen($nextPw) < 10) {
        api_out(422, ['ok' => false, 'error' => 'New password must be at least 10 characters.']);
    }
    $cfg['admin_password_hash'] = password_hash($nextPw, PASSWORD_DEFAULT);
    if (!bo_crm_write_config($cfg)) api_out(500, ['ok' => false, 'error' => 'Could not save new password.']);
    session_regenerate_id(true);
    api_out(200, ['ok' => true]);
}

if ($action === 'update_booking_status') {
    $id = (string) ($in['id'] ?? '');
    $st = (string) ($in['status'] ?? '');
    if (!bo_booking_update_status($id, $st)) api_out(404, ['ok' => false, 'error' => 'booking_not_found']);
    api_out(200, ['ok' => true, 'id' => $id, 'status' => $st]);
}

if ($action === 'update_booking_config') {
    $bc = is_array($in['booking'] ?? null) ? $in['booking'] : [];
    $days = array_values(array_unique(array_filter(array_map('intval', (array) ($bc['weekdays'] ?? [1,2,3,4,5,6])), static fn(int $d): bool => $d >= 1 && $d <= 7)));
    if (!$days) $days = [1, 2, 3, 4, 5];
    $blockedRaw = (array) ($bc['blocked_dates'] ?? []);
    $blocked = [];
    foreach ($blockedRaw as $bd) {
        $s = trim((string) $bd);
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) && !in_array($s, $blocked, true)) $blocked[] = $s;
    }
    $startH = max(6, min(20, (int) ($bc['start_hour'] ?? 10)));
    $endH = max($startH + 1, min(22, (int) ($bc['end_hour'] ?? 19)));
    $cfg['booking'] = [
        'enabled' => true,
        'days_ahead' => max(3, min(30, (int) ($bc['days_ahead'] ?? 14))),
        'slot_minutes' => in_array((int) ($bc['slot_minutes'] ?? 30), [15, 30, 45, 60], true) ? (int) $bc['slot_minutes'] : 30,
        'start_hour' => $startH,
        'end_hour' => $endH,
        'weekdays' => $days,
        'blocked_dates' => array_slice($blocked, 0, 60),
        'meeting_label' => bo_crm_str($bc['meeting_label'] ?? 'Google Meet / Phone Call', 80),
        'meeting_link' => filter_var(trim((string) ($bc['meeting_link'] ?? '')), FILTER_VALIDATE_URL) ? trim((string) $bc['meeting_link']) : '',
    ];
    if (!bo_crm_write_config($cfg)) api_out(500, ['ok' => false, 'error' => 'Could not save booking settings.']);
    api_out(200, ['ok' => true, 'bookingConfig' => $cfg['booking']]);
}

if ($action === 'test_telegram') {
    if (trim((string) ($cfg['telegram_bot_token'] ?? '')) === '' || trim((string) ($cfg['telegram_chat_id'] ?? '')) === '') {
        api_out(422, ['ok' => false, 'error' => 'Telegram Bot Token and Chat ID are not configured in ../bo_private/crm-config.php yet.']);
    }
    $ok = bo_crm_send_telegram_text("Bold Overseas CRM test alert\nEverything is connected! New leads & bookings will ping here immediately.", $cfg);
    if (!$ok) api_out(502, ['ok' => false, 'error' => 'Telegram API rejected the request. Check your token & chat ID.']);
    api_out(200, ['ok' => true]);
}

api_out(400, ['ok' => false, 'error' => 'unknown_action']);

<?php
// Bold Overseas contact & enquiry endpoint (replaces offline formsubmit.co).
// Sends directly to boldoverseas9@gmail.com and sheshiprem@boldoverseas.com via Hostinger PHP mail().
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: strict-origin-when-cross-origin');

function out(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function check_rate_limit(int $maxRequests, int $windowSeconds): void
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = hash('sha256', 'bo-contact|' . $ip);
    $file = sys_get_temp_dir() . '/bo-ct-' . substr($key, 0, 24) . '.json';
    $now = time();
    $fh = @fopen($file, 'c+');
    if (!$fh) return;
    if (@flock($fh, LOCK_EX)) {
        $raw = stream_get_contents($fh);
        $hits = is_string($raw) ? json_decode($raw, true) : [];
        if (!is_array($hits)) $hits = [];
        $hits = array_values(array_filter($hits, static fn($ts): bool => is_int($ts) && ($now - $ts) < $windowSeconds));
        if (count($hits) >= $maxRequests) {
            @flock($fh, LOCK_UN);
            @fclose($fh);
            header('Retry-After: ' . $windowSeconds);
            out(429, ['ok' => false, 'error' => 'rate_limited']);
        }
        $hits[] = $now;
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, json_encode($hits));
        @flock($fh, LOCK_UN);
    }
    @fclose($fh);
}

function same_origin_ok(): bool
{
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $hostNoPort = strtolower((string) parse_url('http://' . $host, PHP_URL_HOST));
    $allowedHosts = array_filter([$host, $hostNoPort, 'www.boldoverseas.com', 'boldoverseas.com']);
    foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $hdr) {
        $val = trim((string) ($_SERVER[$hdr] ?? ''));
        if ($val === '') continue;
        $h = strtolower((string) parse_url($val, PHP_URL_HOST));
        $p = parse_url($val, PHP_URL_PORT);
        $hp = $p ? ($h . ':' . $p) : $h;
        return in_array($h, $allowedHosts, true) || in_array($hp, $allowedHosts, true);
    }
    return true;
}

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    header('Allow: POST, OPTIONS');
    http_response_code(204);
    exit;
}
if ($method !== 'POST') {
    header('Allow: POST, OPTIONS');
    out(405, ['ok' => false, 'error' => 'method_not_allowed']);
}
if (!same_origin_ok()) {
    out(403, ['ok' => false, 'error' => 'forbidden_origin']);
}

check_rate_limit(10, 600);

$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
if ($contentType !== '' && strpos($contentType, 'application/json') === false) {
    out(415, ['ok' => false, 'error' => 'unsupported_media_type']);
}
$rawBody = (string) file_get_contents('php://input', false, null, 0, 16385);
if (strlen($rawBody) > 16384) {
    out(413, ['ok' => false, 'error' => 'payload_too_large']);
}
$in = json_decode($rawBody, true);
if (!is_array($in)) {
    out(400, ['ok' => false, 'error' => 'invalid_json']);
}

// Honeypot: silently succeed for bots
if (!empty($in['website']) || !empty($in['_honey'])) {
    out(200, ['ok' => true, 'success' => true]);
}

$cleanLine = static function ($v, int $max): string {
    $s = preg_replace('/[\r\n\t\x00-\x1F\x7F]+/u', ' ', trim((string) $v));
    return mb_substr((string) $s, 0, $max);
};
$cleanBlock = static function ($v, int $max): string {
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', trim((string) $v));
    return mb_substr((string) $s, 0, $max);
};

require_once __DIR__ . '/crm_store.php';

$rawFields = [];
$lines = [];
$replyTo = '';
$hasContent = false;
$subjectRaw = $cleanLine($in['_subject'] ?? 'New Bold Overseas website enquiry', 120);
foreach ($in as $k => $v) {
    if (!is_string($k) || strpos($k, '_') === 0) continue;
    $label = $cleanLine($k, 60);
    if ($label === '' || is_array($v) || is_object($v)) continue;
    $val = $cleanBlock($v, 1500);
    if ($val === '') continue;
    if (preg_match('/e-?mail/i', $label) && filter_var($val, FILTER_VALIDATE_EMAIL)) {
        $replyTo = $val;
    }
    $rawFields[$label] = $val;
    $lines[] = $label . ': ' . $val;
    if (!in_array(strtolower($label), ['page'], true)) {
        $hasContent = true;
    }
}

if (!$hasContent || count($lines) === 0) {
    out(422, ['ok' => false, 'error' => 'empty_enquiry']);
}

// 1. Save to private CRM store FIRST so zero leads are ever lost if email fails or lags.
$crmCfg = bo_crm_config();
$source = isset($rawFields['Preferred date']) || isset($rawFields['Preferred time']) ? 'booking_request' : (stripos($subjectRaw, 'newsletter') !== false ? 'newsletter' : 'contact_form');
$savedLead = bo_crm_save_lead($rawFields, $source);
$savedOk = $savedLead !== null;

// 2. Optional instant free Telegram Bot alert (only active when configured in bo_private/crm-config.php).
if ($savedLead !== null) {
    bo_crm_send_telegram($savedLead, $crmCfg);
}

$recipients = array_values(array_filter(array_map('trim', (array) ($crmCfg['notify_emails'] ?? ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com']))));
if (count($recipients) === 0) {
    $recipients = ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com'];
}
$leadIdLine = $savedLead ? ('Lead ID: ' . $savedLead['id'] . "\n") : '';
$subject = '=?UTF-8?B?' . base64_encode($subjectRaw . ($savedLead ? ' [' . $savedLead['id'] . ']' : '')) . '?=';
$body = "New enquiry from boldoverseas.com:\n\n" . $leadIdLine . implode("\n", $lines) . "\n\nSubmitted: " . gmdate('Y-m-d H:i:s') . " UTC\nCRM: https://www.boldoverseas.com/admin/\n";
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: Bold Overseas Website <no-reply@boldoverseas.com>',
    'X-Mailer: BoldOverseasPHP',
];
if ($replyTo !== '' && !preg_match('/[\r\n]/', $replyTo)) {
    $headers[] = 'Reply-To: ' . $replyTo;
}

$headerStr = implode("\r\n", $headers);
// 3. Send separately with aligned envelope sender (Return-Path) so SPF + DMARC pass once GoDaddy SPF includes _spf.mail.hostinger.com
$anySent = false;
foreach ($recipients as $to) {
    $sent = @mail($to, $subject, $body, $headerStr, '-fno-reply@boldoverseas.com');
    if (!$sent) {
        $sent = @mail($to, $subject, $body, $headerStr);
    }
    if ($sent) {
        $anySent = true;
    } else {
        error_log('Bold Overseas contact.php mail() returned false for ' . $to);
    }
}
if ($savedOk || $anySent) {
    out(200, ['ok' => true, 'success' => true, 'saved' => $savedOk, 'emailed' => $anySent]);
}

out(503, ['ok' => false, 'error' => 'mail_unavailable']);

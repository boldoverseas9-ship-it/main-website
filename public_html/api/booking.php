<?php
// Bold Overseas booking endpoint: the site's own booking form -> Calendly (Scheduling API).
// Visitors never see Calendly; Calendly still sends the confirmation e-mail, calendar invite and meeting link.
//
//   GET  /api/booking.php           -> {"configured":true,"slots":["2026-12-08T04:30:00Z", ...]}  (open times, UTC)
//   POST /api/booking.php  (JSON)   -> {"ok":true,"start_time":"..."}
//        body: start_time, name, email, phone, destination, message, timezone, website (honeypot)
//
// The Calendly key lives in booking-config.php OUTSIDE the web root (see booking-config.example.php).
// Without it the endpoint answers {"configured":false} and the form sends requests by WhatsApp instead.
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: strict-origin-when-cross-origin');

$cfg = ['token' => (string) (getenv('CALENDLY_TOKEN') ?: ''), 'event_url' => 'https://calendly.com/boldoverseas9/30min', 'days' => 21];
foreach ([dirname(__DIR__, 2) . '/booking-config.php', __DIR__ . '/booking-config.php'] as $file) {
    if (is_file($file)) {
        $c = require $file;
        if (is_array($c)) $cfg = array_merge($cfg, $c);
        break;
    }
}

function out(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

// Lightweight per-IP rate limiter (hashed IP stored only as temp filename; safe on Hostinger shared hosting)
function check_rate_limit(string $bucket, int $maxRequests, int $windowSeconds): void
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = hash('sha256', 'bo-rl|' . $bucket . '|' . $ip);
    $file = sys_get_temp_dir() . '/bo-rl-' . substr($key, 0, 24) . '.json';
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

// Browser Origin/Referer check (CSRF defense-in-depth only — NOT authentication).
function same_origin_ok(): bool
{
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $hostNoPort = strtolower((string) parse_url('http://' . $host, PHP_URL_HOST));
    $allowedHosts = array_filter([$host, $hostNoPort, 'www.boldoverseas.com', 'boldoverseas.com']);
    $origin = trim((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        $oh = strtolower((string) parse_url($origin, PHP_URL_HOST));
        $op = parse_url($origin, PHP_URL_PORT);
        $ohPort = $op ? ($oh . ':' . $op) : $oh;
        return in_array($oh, $allowedHosts, true) || in_array($ohPort, $allowedHosts, true);
    }
    $ref = trim((string) ($_SERVER['HTTP_REFERER'] ?? ''));
    if ($ref !== '') {
        $rh = strtolower((string) parse_url($ref, PHP_URL_HOST));
        $rp = parse_url($ref, PHP_URL_PORT);
        $rhPort = $rp ? ($rh . ':' . $rp) : $rh;
        return in_array($rh, $allowedHosts, true) || in_array($rhPort, $allowedHosts, true);
    }
    return true; // allow non-browser curl/health checks without Origin/Referer
}

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    // Same-origin endpoint: handle preflight cleanly without wildcard CORS.
    header('Allow: GET, POST, OPTIONS');
    http_response_code(204);
    exit;
}
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, POST, OPTIONS');
    out(405, ['ok' => false, 'error' => 'method_not_allowed']);
}
if ($method === 'POST' && !same_origin_ok()) {
    out(403, ['ok' => false, 'error' => 'forbidden_origin']);
}

if ($method === 'GET') check_rate_limit('get', 60, 60);
else check_rate_limit('post', 8, 600);

$token = trim((string) $cfg['token']);
if ($token === '' || strpos($token, 'PASTE_') === 0) {
    // No Calendly API token -> run our OWN unlimited Self-Hosted Consultation Scheduler (synced with CRM + Email + Telegram)!
    require_once __DIR__ . '/crm_store.php';
    $crmCfg = bo_crm_config();
    if ($method === 'GET') {
        $open = bo_booking_open_slots($crmCfg);
        out(200, [
            'configured' => true,
            'mode' => 'self_hosted',
            'timezone' => 'Asia/Kolkata',
            'duration' => $open['duration'],
            'meeting_label' => (string) ($crmCfg['booking']['meeting_label'] ?? 'Google Meet / Phone Call'),
            'slots' => $open['slots'],
        ]);
    }
    // POST: reserve slot atomically, create CRM lead, fire Email + Telegram alerts
    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    if ($contentType !== '' && strpos($contentType, 'application/json') === false) {
        out(415, ['ok' => false, 'error' => 'unsupported_media_type']);
    }
    $rawBody = (string) file_get_contents('php://input', false, null, 0, 16385);
    if (strlen($rawBody) > 16384) out(413, ['ok' => false, 'error' => 'payload_too_large']);
    $in = json_decode($rawBody, true);
    if (!is_array($in)) $in = [];
    if (!empty($in['website'])) out(200, ['ok' => true, 'mode' => 'self_hosted']);
    $clip = static function ($v, int $n): string {
        $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', trim((string) $v));
        return mb_substr((string) $s, 0, $n);
    };
    $name = $clip($in['name'] ?? '', 120);
    $email = $clip($in['email'] ?? '', 160);
    $phone = $clip($in['phone'] ?? '', 40);
    $phoneDigits = preg_replace('/\D+/', '', $phone);
    $start = (string) ($in['start_time'] ?? '');
    if (
        $name === '' ||
        !filter_var($email, FILTER_VALIDATE_EMAIL) ||
        strlen((string) $phoneDigits) < 7 || strlen((string) $phoneDigits) > 20 ||
        !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/', $start)
    ) {
        out(422, ['ok' => false, 'error' => 'invalid']);
    }
    $res = bo_booking_create([
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
        'destination' => $clip($in['destination'] ?? '', 80),
        'message' => $clip($in['message'] ?? '', 1500),
        'start_time' => $start,
    ], $crmCfg);
    if (!$res['ok']) out((int) ($res['code'] ?? 409), ['ok' => false, 'error' => $res['error']]);
    out(200, ['ok' => true, 'mode' => 'self_hosted', 'start_time' => $start, 'booking' => $res['booking']]);
}

function cal(string $method, string $path, string $token, ?array $body = null): array
{
    $url = strpos($path, 'https://') === 0 ? $path : 'https://api.calendly.com' . $path;
    $headers = ['Authorization: Bearer ' . $token, 'Accept: application/json'];
    $ch = curl_init($url);
    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_SLASHES));
    }
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20]);
    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $json = is_string($raw) ? json_decode($raw, true) : null;
    return [$code, is_array($json) ? $json : []];
}

function cache_file(string $key): string { return sys_get_temp_dir() . '/bo-booking-' . md5($key) . '.json'; }
function cache_get(string $key, int $ttl)
{
    $f = cache_file($key);
    if (is_file($f) && time() - (int) filemtime($f) < $ttl) return json_decode((string) file_get_contents($f), true);
    return null;
}
function cache_put(string $key, $value): void { @file_put_contents(cache_file($key), json_encode($value)); }

// the Calendly event type behind the public link (e.g. https://calendly.com/boldoverseas9/30min)
function event_type(array $cfg, string $token): array
{
    $key = 'event-type|' . $cfg['event_url'] . '|' . md5($token);
    $cached = cache_get($key, 3600);
    if (is_array($cached)) return $cached;
    [$code, $me] = cal('GET', '/users/me', $token);
    if ($code !== 200 || empty($me['resource']['uri'])) out(502, ['ok' => false, 'error' => 'calendly_auth']);
    $want = rtrim(strtolower((string) $cfg['event_url']), '/');
    $next = '/event_types?active=true&count=100&user=' . rawurlencode((string) $me['resource']['uri']);
    while ($next) {
        [$code, $list] = cal('GET', $next, $token);
        if ($code !== 200) break;
        foreach (($list['collection'] ?? []) as $et) {
            if (rtrim(strtolower((string) ($et['scheduling_url'] ?? '')), '/') === $want) {
                cache_put($key, $et);
                return $et;
            }
        }
        $next = $list['pagination']['next_page'] ?? null;
    }
    out(502, ['ok' => false, 'error' => 'event_type_not_found']);
    return [];
}

$et = event_type($cfg, $token);
$slotsKey = 'slots|' . ($et['uri'] ?? '');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $slots = cache_get($slotsKey, 90);
    if (!is_array($slots)) {
        $slots = [];
        $start = time() + 120;
        $end = $start + 86400 * max(1, min(28, (int) $cfg['days']));
        for ($s = $start; $s < $end; $s += 7 * 86400) { // 7-day windows work with every API version
            $e = min($s + 7 * 86400 - 60, $end);
            $q = http_build_query(['event_type' => $et['uri'], 'start_time' => gmdate('Y-m-d\TH:i:s\Z', $s), 'end_time' => gmdate('Y-m-d\TH:i:s\Z', $e)]);
            [$code, $res] = cal('GET', '/event_type_available_times?' . $q, $token);
            if ($code !== 200) out(502, ['ok' => false, 'error' => 'calendly_availability']);
            foreach (($res['collection'] ?? []) as $t) {
                if (($t['status'] ?? '') === 'available' && !empty($t['start_time'])) $slots[] = (string) $t['start_time'];
            }
        }
        cache_put($slotsKey, $slots);
    }
    out(200, ['configured' => true, 'duration' => (int) ($et['duration'] ?? 30), 'slots' => $slots]);
}

// Validate POST request body & inputs (method and Origin/Referer already checked above)

$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
if ($contentType !== '' && strpos($contentType, 'application/json') === false) {
    out(415, ['ok' => false, 'error' => 'unsupported_media_type']);
}
$rawBody = (string) file_get_contents('php://input', false, null, 0, 16385);
if (strlen($rawBody) > 16384) out(413, ['ok' => false, 'error' => 'payload_too_large']);
$in = json_decode($rawBody, true);
if (!is_array($in)) $in = [];
if (!empty($in['website'])) out(200, ['ok' => true]); // honeypot: bots fill hidden fields

$clip = static function ($v, int $n): string {
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', trim((string) $v));
    return mb_substr((string) $s, 0, $n);
};
$name = $clip($in['name'] ?? '', 120);
$email = $clip($in['email'] ?? '', 160);
$phone = $clip($in['phone'] ?? '', 40);
$phoneDigits = preg_replace('/\D+/', '', $phone);
$dest = $clip($in['destination'] ?? '', 80);
$msg = $clip($in['message'] ?? '', 1500);
$start = (string) ($in['start_time'] ?? '');
$tz = (string) ($in['timezone'] ?? 'Asia/Kolkata');
if (!in_array($tz, timezone_identifiers_list(), true)) $tz = 'Asia/Kolkata';
$startTs = strtotime($start);
if (
    $name === '' ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    strlen((string) $phoneDigits) < 7 || strlen((string) $phoneDigits) > 20 ||
    !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/', $start) ||
    $startTs === false || $startTs < time() + 60 || $startTs > time() + 60 * 86400
) {
    out(422, ['ok' => false, 'error' => 'invalid']);
}

// answers for the event's own questions (phone / destination / notes)
$summary = 'Phone: ' . ($phone ?: '-') . "\nPreferred destination: " . ($dest ?: '-') . ($msg !== '' ? "\nMessage: " . $msg : '') . "\nBooked on the website";
$qa = [];
$usedSummary = false;
foreach (($et['custom_questions'] ?? []) as $q) {
    if (empty($q['enabled'])) continue;
    $qn = (string) ($q['name'] ?? '');
    if (preg_match('/phone|mobile|whats ?app|contact number/i', $qn)) $ans = $phone;
    elseif (preg_match('/destination|country/i', $qn)) $ans = $dest;
    elseif (!$usedSummary) { $ans = $summary; $usedSummary = true; }
    else $ans = '';
    if ($ans === '' && !empty($q['required'])) $ans = '-';
    if ($ans !== '') $qa[] = ['question' => $qn, 'answer' => $ans, 'position' => (int) ($q['position'] ?? 0)];
}

$body = ['event_type' => $et['uri'], 'start_time' => $start, 'invitee' => ['name' => $name, 'email' => $email, 'timezone' => $tz]];
if ($qa) $body['questions_and_answers'] = $qa;
$loc = $et['locations'][0] ?? null;
if (is_array($loc) && !empty($loc['kind']) && ($et['pooling_type'] ?? null) !== 'round_robin') {
    $kind = (string) $loc['kind'];
    $l = ['kind' => $kind];
    if (in_array($kind, ['physical', 'custom'], true)) $l['location'] = (string) ($loc['location'] ?? 'Bold Overseas');
    elseif (in_array($kind, ['outbound_call', 'ask_invitee'], true)) $l['location'] = $phone !== '' ? $phone : 'Phone';
    $body['location'] = $l;
}

[$code, $res] = cal('POST', '/invitees', $token, $body);
if ($code === 201) {
    @unlink(cache_file($slotsKey));
    out(200, ['ok' => true, 'start_time' => $start]);
}
error_log('Bold Overseas booking failed: HTTP ' . $code . ' ' . json_encode($res));
out($code === 429 ? 429 : ($code === 400 ? 409 : 502), ['ok' => false, 'error' => $code === 400 ? 'rejected' : 'calendly']);

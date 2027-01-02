<?php
// Bold Overseas private CRM storage & optional Telegram alert helper.
// Lives in /api/ but is blocked from direct HTTP access via .htaccess and the guard below.
declare(strict_types=1);

if (PHP_SAPI !== 'cli' && isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    exit;
}

const BO_CRM_STATUSES = [
    'new' => 'New',
    'contacted' => 'Contacted',
    'booked' => 'Booked',
    'applied' => 'Applied',
    'approved' => 'Visa Approved',
    'closed' => 'Closed',
];

function bo_private_dir(): string
{
    // Store private DB & config one directory ABOVE public_html so they can never be downloaded directly.
    $dir = dirname(__DIR__, 2) . '/bo_private';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    return $dir;
}

function bo_crm_config(): array
{
    static $cached = null;
    if (is_array($cached)) return $cached;
    $defaults = [
        'admin_email' => 'boldoverseas9@gmail.com',
        'admin_password_hash' => '',
        'telegram_bot_token' => '',
        'telegram_chat_id' => '',
        'notify_emails' => ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com'],
    ];
    $cfgFile = bo_private_dir() . '/crm-config.php';
    if (is_file($cfgFile) && is_readable($cfgFile)) {
        $loaded = require $cfgFile;
        if (is_array($loaded)) {
            $cached = array_merge($defaults, $loaded);
            return $cached;
        }
    }
    $cached = $defaults;
    return $cached;
}

function bo_crm_driver(): string
{
    return extension_loaded('pdo_sqlite') ? 'sqlite' : 'json';
}

function bo_crm_pdo(): ?PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    if (!extension_loaded('pdo_sqlite')) return null;
    $dir = bo_private_dir();
    if (!is_dir($dir) || !is_writable($dir)) return null;
    try {
        $dbPath = $dir . '/boldoverseas-leads.sqlite';
        $pdo = new PDO('sqlite:' . $dbPath, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA journal_mode = WAL;');
        $pdo->exec('PRAGMA busy_timeout = 3000;');
        $pdo->exec('CREATE TABLE IF NOT EXISTS leads (
            id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT "new",
            source TEXT NOT NULL DEFAULT "contact_form",
            name TEXT NOT NULL DEFAULT "",
            email TEXT NOT NULL DEFAULT "",
            phone TEXT NOT NULL DEFAULT "",
            destination TEXT NOT NULL DEFAULT "",
            intake TEXT NOT NULL DEFAULT "",
            message TEXT NOT NULL DEFAULT "",
            page TEXT NOT NULL DEFAULT "",
            fields_json TEXT NOT NULL DEFAULT "{}",
            notes TEXT NOT NULL DEFAULT "",
            follow_up TEXT NOT NULL DEFAULT ""
        )');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status)');
        @chmod($dbPath, 0600);
        return $pdo;
    } catch (Throwable $e) {
        error_log('Bold Overseas CRM SQLite init failed: ' . $e->getMessage());
        $pdo = null;
        return null;
    }
}

function bo_crm_json_path(): string
{
    return bo_private_dir() . '/leads.json';
}

function bo_crm_json_read_all(): array
{
    $file = bo_crm_json_path();
    if (!is_file($file)) return [];
    $fh = @fopen($file, 'r');
    if (!$fh) return [];
    $raw = '';
    if (@flock($fh, LOCK_SH)) {
        $raw = (string) stream_get_contents($fh);
        @flock($fh, LOCK_UN);
    }
    @fclose($fh);
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function bo_crm_str(mixed $v, int $max): string
{
    $s = trim((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $v));
    return mb_substr($s, 0, $max);
}

function bo_crm_extract_field(array $fields, array $patterns): string
{
    foreach ($fields as $k => $v) {
        if (!is_string($k) || is_array($v) || is_object($v)) continue;
        foreach ($patterns as $pat) {
            if (preg_match($pat, $k)) {
                $val = bo_crm_str($v, 500);
                if ($val !== '') return $val;
            }
        }
    }
    return '';
}

function bo_crm_save_lead(array $rawFields, string $source = 'contact_form'): ?array
{
    $now = gmdate('Y-m-d\TH:i:s\Z');
    try {
        $id = 'BO-' . gmdate('ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
    } catch (Throwable) {
        $id = 'BO-' . gmdate('ymd') . '-' . strtoupper(substr(md5(uniqid('', true)), 0, 6));
    }

    $cleanFields = [];
    foreach ($rawFields as $k => $v) {
        if (!is_string($k) || is_array($v) || is_object($v)) continue;
        $label = bo_crm_str($k, 60);
        $val = bo_crm_str($v, 1500);
        if ($label !== '' && $val !== '') {
            $cleanFields[$label] = $val;
        }
    }

    $status = (string) ($rawFields['_status'] ?? 'new');
    if (!isset(BO_CRM_STATUSES[$status])) $status = 'new';

    $lead = [
        'id' => $id,
        'created_at' => $now,
        'updated_at' => $now,
        'status' => $status,
        'source' => bo_crm_str($source, 40) ?: 'contact_form',
        'name' => bo_crm_extract_field($cleanFields, ['/^name$/i', '/full\s*name/i', '/student/i']),
        'email' => bo_crm_extract_field($cleanFields, ['/e-?mail/i']),
        'phone' => bo_crm_extract_field($cleanFields, ['/phone/i', '/mobile/i', '/whatsapp/i', '/tel/i', '/contact/i']),
        'destination' => bo_crm_extract_field($cleanFields, ['/destination/i', '/country/i']),
        'intake' => bo_crm_extract_field($cleanFields, ['/intake/i', '/term/i', '/time/i', '/slot/i']),
        'message' => bo_crm_extract_field($cleanFields, ['/message/i', '/query/i', '/comment/i', '/note/i', '/goal/i', '/interest/i']),
        'page' => bo_crm_extract_field($cleanFields, ['/^page$/i']),
        'fields_json' => json_encode($cleanFields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}',
        'notes' => bo_crm_str($rawFields['_notes'] ?? '', 2000),
        'follow_up' => bo_crm_str($rawFields['_follow_up'] ?? '', 20),
    ];

    $pdo = bo_crm_pdo();
    if ($pdo) {
        try {
            $stmt = $pdo->prepare('INSERT INTO leads (id, created_at, updated_at, status, source, name, email, phone, destination, intake, message, page, fields_json, notes, follow_up)
                VALUES (:id, :created_at, :updated_at, :status, :source, :name, :email, :phone, :destination, :intake, :message, :page, :fields_json, :notes, :follow_up)');
            $stmt->execute($lead);
            return $lead;
        } catch (Throwable $e) {
            error_log('Bold Overseas CRM SQLite insert failed: ' . $e->getMessage());
        }
    }

    // Fallback atomic JSON store when pdo_sqlite is unavailable
    $file = bo_crm_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return null;
    if (@flock($fh, LOCK_EX)) {
        $raw = (string) stream_get_contents($fh);
        $list = json_decode($raw, true);
        if (!is_array($list)) $list = [];
        array_unshift($list, $lead);
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, (string) json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        fflush($fh);
        @flock($fh, LOCK_UN);
        @fclose($fh);
        @chmod($file, 0600);
        return $lead;
    }
    @fclose($fh);
    return null;
}

function bo_crm_list_leads(array $filters = []): array
{
    $status = strtolower(trim((string) ($filters['status'] ?? '')));
    $dest = strtolower(trim((string) ($filters['destination'] ?? '')));
    $q = strtolower(trim((string) ($filters['q'] ?? '')));

    $pdo = bo_crm_pdo();
    if ($pdo) {
        $where = [];
        $params = [];
        if ($status !== '' && $status !== 'all' && isset(BO_CRM_STATUSES[$status])) {
            $where[] = 'status = :status';
            $params[':status'] = $status;
        }
        if ($dest !== '' && $dest !== 'all') {
            $where[] = 'LOWER(destination) LIKE :dest';
            $params[':dest'] = '%' . $dest . '%';
        }
        if ($q !== '') {
            $where[] = '(LOWER(id) LIKE :q OR LOWER(name) LIKE :q OR LOWER(email) LIKE :q OR LOWER(phone) LIKE :q OR LOWER(destination) LIKE :q OR LOWER(message) LIKE :q OR LOWER(notes) LIKE :q)';
            $params[':q'] = '%' . $q . '%';
        }
        $sql = 'SELECT * FROM leads' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY created_at DESC LIMIT 2000';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll() ?: [];
    }

    $rows = bo_crm_json_read_all();
    return array_values(array_filter($rows, static function (array $r) use ($status, $dest, $q): bool {
        if ($status !== '' && $status !== 'all' && isset(BO_CRM_STATUSES[$status]) && ($r['status'] ?? '') !== $status) return false;
        if ($dest !== '' && $dest !== 'all' && !str_contains(strtolower((string) ($r['destination'] ?? '')), $dest)) return false;
        if ($q !== '') {
            $hay = strtolower(implode(' ', [
                $r['id'] ?? '', $r['name'] ?? '', $r['email'] ?? '', $r['phone'] ?? '',
                $r['destination'] ?? '', $r['message'] ?? '', $r['notes'] ?? '',
            ]));
            if (!str_contains($hay, $q)) return false;
        }
        return true;
    }));
}

function bo_crm_update_lead(string $id, array $patch): bool
{
    if (!preg_match('/^BO-\d{6}-[A-F0-9]{6}$/', $id)) return false;
    $status = (string) ($patch['status'] ?? 'new');
    if (!isset(BO_CRM_STATUSES[$status])) $status = 'new';
    $notes = bo_crm_str($patch['notes'] ?? '', 2000);
    $followUp = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($patch['follow_up'] ?? '')) ? (string) $patch['follow_up'] : '';
    $now = gmdate('Y-m-d\TH:i:s\Z');

    $pdo = bo_crm_pdo();
    if ($pdo) {
        $stmt = $pdo->prepare('UPDATE leads SET status = :status, notes = :notes, follow_up = :follow_up, updated_at = :updated_at WHERE id = :id');
        $stmt->execute([
            ':status' => $status,
            ':notes' => $notes,
            ':follow_up' => $followUp,
            ':updated_at' => $now,
            ':id' => $id,
        ]);
        return $stmt->rowCount() > 0;
    }

    $file = bo_crm_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return false;
    $found = false;
    if (@flock($fh, LOCK_EX)) {
        $list = json_decode((string) stream_get_contents($fh), true);
        if (is_array($list)) {
            foreach ($list as &$row) {
                if (($row['id'] ?? '') === $id) {
                    $row['status'] = $status;
                    $row['notes'] = $notes;
                    $row['follow_up'] = $followUp;
                    $row['updated_at'] = $now;
                    $found = true;
                    break;
                }
            }
            unset($row);
            if ($found) {
                ftruncate($fh, 0);
                rewind($fh);
                fwrite($fh, (string) json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
                fflush($fh);
            }
        }
        @flock($fh, LOCK_UN);
    }
    @fclose($fh);
    return $found;
}

function bo_crm_delete_lead(string $id): bool
{
    if (!preg_match('/^BO-\d{6}-[A-F0-9]{6}$/', $id)) return false;
    $pdo = bo_crm_pdo();
    if ($pdo) {
        $stmt = $pdo->prepare('DELETE FROM leads WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    $file = bo_crm_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return false;
    $deleted = false;
    if (@flock($fh, LOCK_EX)) {
        $list = json_decode((string) stream_get_contents($fh), true);
        if (is_array($list)) {
            $next = array_values(array_filter($list, static fn(array $r): bool => ($r['id'] ?? '') !== $id));
            $deleted = count($next) !== count($list);
            if ($deleted) {
                ftruncate($fh, 0);
                rewind($fh);
                fwrite($fh, (string) json_encode($next, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
                fflush($fh);
            }
        }
        @flock($fh, LOCK_UN);
    }
    @fclose($fh);
    return $deleted;
}

function bo_crm_csv_cell(mixed $value): string
{
    $s = (string) $value;
    // Mitigate spreadsheet formula injection when opened in Excel/Sheets
    if ($s !== '' && preg_match('/^[=+\-@\t\r]/', $s)) {
        $s = "'" . $s;
    }
    return $s;
}

function bo_crm_send_telegram(array $lead, array $cfg): bool
{
    $token = trim((string) ($cfg['telegram_bot_token'] ?? ''));
    $chatId = trim((string) ($cfg['telegram_chat_id'] ?? ''));
    if ($token === '' || $chatId === '' || !function_exists('curl_init')) return false;

    $lines = [
        'New Bold Overseas Enquiry',
        'ID: ' . ($lead['id'] ?? ''),
    ];
    if (($lead['name'] ?? '') !== '') $lines[] = 'Name: ' . $lead['name'];
    if (($lead['phone'] ?? '') !== '') $lines[] = 'Phone: ' . $lead['phone'];
    if (($lead['email'] ?? '') !== '') $lines[] = 'Email: ' . $lead['email'];
    if (($lead['destination'] ?? '') !== '') $lines[] = 'Country: ' . $lead['destination'];
    if (($lead['intake'] ?? '') !== '') $lines[] = 'Intake: ' . $lead['intake'];
    if (($lead['message'] ?? '') !== '') $lines[] = 'Message: ' . mb_substr((string) $lead['message'], 0, 500);
    if (($lead['page'] ?? '') !== '') $lines[] = 'Page: ' . $lead['page'];
    $lines[] = 'CRM: https://www.boldoverseas.com/admin/';

    $ch = curl_init('https://api.telegram.org/bot' . $token . '/sendMessage');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode([
            'chat_id' => $chatId,
            'text' => implode("\n", $lines),
            'disable_web_page_preview' => true,
        ]),
    ]);
    $resp = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($resp === false || $code < 200 || $code >= 300) {
        error_log('Bold Overseas Telegram alert HTTP ' . $code);
        return false;
    }
    return true;
}

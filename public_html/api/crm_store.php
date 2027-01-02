<?php
// Bold Overseas private CRM storage, migrations, activity timeline & optional Telegram alert helper.
// Lives in /api/ and is blocked from direct HTTP access via .htaccess and the guard below.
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

const BO_CRM_PRIORITIES = [
    'hot' => 'Hot',
    'warm' => 'Warm',
    'normal' => 'Normal',
];

const BO_CRM_DOCS = [
    'passport' => 'Passport',
    'transcripts' => 'Transcripts',
    'english_test' => 'IELTS / Test',
    'sop_lor' => 'SOP & LORs',
    'offer_letter' => 'Offer Letter',
    'loan_funds' => 'Loan / Funds',
    'visa_file' => 'Visa File',
];

function bo_private_dir(): string
{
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
        'team' => ['Founder'],
        'booking' => [
            'enabled' => true,
            'days_ahead' => 14,
            'slot_minutes' => 30,
            'start_hour' => 10,
            'end_hour' => 19,
            'weekdays' => [1, 2, 3, 4, 5, 6], // Mon–Sat (ISO 1..7)
            'blocked_dates' => [],
            'meeting_label' => 'Google Meet / Phone Call',
            'meeting_link' => '',
        ],
    ];
    $cfgFile = bo_private_dir() . '/crm-config.php';
    if (is_file($cfgFile) && is_readable($cfgFile)) {
        $loaded = require $cfgFile;
        if (is_array($loaded)) {
            $mergedBooking = array_merge($defaults['booking'], is_array($loaded['booking'] ?? null) ? $loaded['booking'] : []);
            $cached = array_merge($defaults, $loaded);
            $cached['booking'] = $mergedBooking;
            if (!is_array($cached['team']) || count($cached['team']) === 0) {
                $cached['team'] = ['Founder'];
            }
            return $cached;
        }
    }
    $cached = $defaults;
    return $cached;
}

function bo_crm_write_config(array $next): bool
{
    $dir = bo_private_dir();
    if (!is_dir($dir) || !is_writable($dir)) return false;
    $outFile = $dir . '/crm-config.php';
    $php = "<?php\n// Bold Overseas private CRM config — keep outside public_html and never commit to Git.\nreturn "
        . var_export($next, true) . ";\n";
    $ok = @file_put_contents($outFile, $php, LOCK_EX) !== false;
    if ($ok) @chmod($outFile, 0600);
    return $ok;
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
        $pdo->exec('PRAGMA synchronous = NORMAL;');
        $pdo->exec('PRAGMA busy_timeout = 5000;');
        $pdo->exec('PRAGMA foreign_keys = ON;');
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
            course TEXT NOT NULL DEFAULT "",
            budget TEXT NOT NULL DEFAULT "",
            test_score TEXT NOT NULL DEFAULT "",
            priority TEXT NOT NULL DEFAULT "normal",
            owner TEXT NOT NULL DEFAULT "",
            message TEXT NOT NULL DEFAULT "",
            page TEXT NOT NULL DEFAULT "",
            fields_json TEXT NOT NULL DEFAULT "{}",
            docs_json TEXT NOT NULL DEFAULT "{}",
            notes TEXT NOT NULL DEFAULT "",
            follow_up TEXT NOT NULL DEFAULT ""
        )');
        // Backward-compatible schema migrations for v1 databases
        $cols = array_column($pdo->query('PRAGMA table_info(leads)')->fetchAll() ?: [], 'name');
        $migrations = [
            'course' => 'TEXT NOT NULL DEFAULT ""',
            'budget' => 'TEXT NOT NULL DEFAULT ""',
            'test_score' => 'TEXT NOT NULL DEFAULT ""',
            'priority' => 'TEXT NOT NULL DEFAULT "normal"',
            'owner' => 'TEXT NOT NULL DEFAULT ""',
            'docs_json' => 'TEXT NOT NULL DEFAULT "{}"',
        ];
        foreach ($migrations as $col => $def) {
            if (!in_array($col, $cols, true)) {
                $pdo->exec("ALTER TABLE leads ADD COLUMN {$col} {$def}");
            }
        }
        $pdo->exec('CREATE TABLE IF NOT EXISTS lead_activities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lead_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            type TEXT NOT NULL,
            actor TEXT NOT NULL DEFAULT "System",
            text TEXT NOT NULL,
            FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
        )');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_act_lead ON lead_activities(lead_id, id DESC)');
        $pdo->exec('CREATE TABLE IF NOT EXISTS bookings (
            id TEXT PRIMARY KEY,
            lead_id TEXT NOT NULL DEFAULT "",
            start_utc TEXT NOT NULL UNIQUE,
            local_date TEXT NOT NULL,
            local_time TEXT NOT NULL,
            duration_min INTEGER NOT NULL DEFAULT 30,
            timezone TEXT NOT NULL DEFAULT "Asia/Kolkata",
            name TEXT NOT NULL DEFAULT "",
            email TEXT NOT NULL DEFAULT "",
            phone TEXT NOT NULL DEFAULT "",
            destination TEXT NOT NULL DEFAULT "",
            message TEXT NOT NULL DEFAULT "",
            status TEXT NOT NULL DEFAULT "confirmed",
            created_at TEXT NOT NULL
        )');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_book_start ON bookings(start_utc ASC)');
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

function bo_crm_norm_phone(string $phone): string
{
    $d = (string) preg_replace('/\D+/', '', $phone);
    if (strlen($d) > 10 && str_starts_with($d, '91')) $d = substr($d, 2);
    return $d;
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

function bo_crm_default_docs(): array
{
    $out = [];
    foreach (array_keys(BO_CRM_DOCS) as $k) $out[$k] = false;
    return $out;
}

function bo_crm_normalize_lead(array $row, array $activities = []): array
{
    $docsRaw = $row['docs_json'] ?? '{}';
    $docs = is_string($docsRaw) ? (json_decode($docsRaw, true) ?: []) : (is_array($docsRaw) ? $docsRaw : []);
    $cleanDocs = bo_crm_default_docs();
    foreach ($cleanDocs as $k => $_) {
        $cleanDocs[$k] = !empty($docs[$k]);
    }
    $fieldsRaw = $row['fields_json'] ?? '{}';
    $fields = is_string($fieldsRaw) ? (json_decode($fieldsRaw, true) ?: []) : (is_array($fieldsRaw) ? $fieldsRaw : []);
    $act = $activities;
    if (empty($act) && isset($row['activity']) && is_array($row['activity'])) {
        $act = $row['activity'];
    }
    $st = (string) ($row['status'] ?? 'new');
    if (!isset(BO_CRM_STATUSES[$st])) $st = 'new';
    $pr = (string) ($row['priority'] ?? 'normal');
    if (!isset(BO_CRM_PRIORITIES[$pr])) $pr = 'normal';

    return [
        'id' => (string) ($row['id'] ?? ''),
        'created_at' => (string) ($row['created_at'] ?? ''),
        'updated_at' => (string) ($row['updated_at'] ?? ''),
        'status' => $st,
        'source' => (string) ($row['source'] ?? 'contact_form'),
        'name' => (string) ($row['name'] ?? ''),
        'email' => (string) ($row['email'] ?? ''),
        'phone' => (string) ($row['phone'] ?? ''),
        'destination' => (string) ($row['destination'] ?? ''),
        'intake' => (string) ($row['intake'] ?? ''),
        'course' => (string) ($row['course'] ?? ''),
        'budget' => (string) ($row['budget'] ?? ''),
        'test_score' => (string) ($row['test_score'] ?? ''),
        'priority' => $pr,
        'owner' => (string) ($row['owner'] ?? ''),
        'message' => (string) ($row['message'] ?? ''),
        'page' => (string) ($row['page'] ?? ''),
        'fields' => is_array($fields) ? $fields : [],
        'docs' => $cleanDocs,
        'notes' => (string) ($row['notes'] ?? ''),
        'follow_up' => (string) ($row['follow_up'] ?? ''),
        'activity' => array_values($act),
    ];
}

function bo_crm_find_duplicates(string $phone, string $email, string $excludeId = ''): array
{
    $pNorm = bo_crm_norm_phone($phone);
    $eNorm = strtolower(trim($email));
    if ($pNorm === '' && $eNorm === '') return [];
    $matches = [];
    foreach (bo_crm_list_leads([]) as $r) {
        if ($excludeId !== '' && $r['id'] === $excludeId) continue;
        $rp = bo_crm_norm_phone($r['phone']);
        $re = strtolower(trim($r['email']));
        if (($pNorm !== '' && strlen($pNorm) >= 7 && $rp === $pNorm) || ($eNorm !== '' && $re === $eNorm)) {
            $matches[] = ['id' => $r['id'], 'name' => $r['name'], 'status' => $r['status'], 'phone' => $r['phone'], 'email' => $r['email']];
        }
    }
    return array_slice($matches, 0, 3);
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
        if (!is_string($k) || str_starts_with($k, '_') || is_array($v) || is_object($v)) continue;
        $label = bo_crm_str($k, 60);
        $val = bo_crm_str($v, 1500);
        if ($label !== '' && $val !== '') $cleanFields[$label] = $val;
    }

    $status = (string) ($rawFields['_status'] ?? 'new');
    if (!isset(BO_CRM_STATUSES[$status])) $status = 'new';
    $priority = (string) ($rawFields['_priority'] ?? 'normal');
    if (!isset(BO_CRM_PRIORITIES[$priority])) $priority = 'normal';
    $followUp = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($rawFields['_follow_up'] ?? '')) ? (string) $rawFields['_follow_up'] : '';
    $actor = bo_crm_str($rawFields['_actor'] ?? 'Website', 60) ?: 'Website';
    $srcClean = bo_crm_str($source, 40) ?: 'contact_form';
    $initAct = [
        'created_at' => $now,
        'type' => 'created',
        'actor' => $actor,
        'text' => 'Lead captured via ' . str_replace('_', ' ', $srcClean),
    ];

    $dbRow = [
        'id' => $id,
        'created_at' => $now,
        'updated_at' => $now,
        'status' => $status,
        'source' => $srcClean,
        'name' => bo_crm_extract_field($cleanFields, ['/^name$/i', '/full\s*name/i', '/student/i']),
        'email' => bo_crm_extract_field($cleanFields, ['/e-?mail/i']),
        'phone' => bo_crm_extract_field($cleanFields, ['/phone/i', '/mobile/i', '/whatsapp/i', '/tel/i', '/contact/i']),
        'destination' => bo_crm_extract_field($cleanFields, ['/destination/i', '/country/i']),
        'intake' => bo_crm_extract_field($cleanFields, ['/intake/i', '/term/i', '/time/i', '/slot/i']),
        'course' => bo_crm_extract_field($cleanFields, ['/course/i', '/program/i', '/degree/i', '/major/i']),
        'budget' => bo_crm_extract_field($cleanFields, ['/budget/i', '/loan/i', '/fund/i']),
        'test_score' => bo_crm_extract_field($cleanFields, ['/ielts/i', '/toefl/i', '/pte/i', '/gre/i', '/score/i', '/test/i']),
        'priority' => $priority,
        'owner' => bo_crm_str($rawFields['_owner'] ?? '', 60),
        'message' => bo_crm_extract_field($cleanFields, ['/message/i', '/query/i', '/comment/i', '/note/i', '/goal/i', '/interest/i']),
        'page' => bo_crm_extract_field($cleanFields, ['/^page$/i']),
        'fields_json' => json_encode($cleanFields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}',
        'docs_json' => json_encode(bo_crm_default_docs()),
        'notes' => bo_crm_str($rawFields['_notes'] ?? '', 2000),
        'follow_up' => $followUp,
    ];

    $pdo = bo_crm_pdo();
    if ($pdo) {
        try {
            $stmt = $pdo->prepare('INSERT INTO leads (id, created_at, updated_at, status, source, name, email, phone, destination, intake, course, budget, test_score, priority, owner, message, page, fields_json, docs_json, notes, follow_up)
                VALUES (:id, :created_at, :updated_at, :status, :source, :name, :email, :phone, :destination, :intake, :course, :budget, :test_score, :priority, :owner, :message, :page, :fields_json, :docs_json, :notes, :follow_up)');
            $stmt->execute($dbRow);
            $actStmt = $pdo->prepare('INSERT INTO lead_activities (lead_id, created_at, type, actor, text) VALUES (:lid, :ca, :ty, :ac, :tx)');
            $actStmt->execute([':lid' => $id, ':ca' => $now, ':ty' => 'created', ':ac' => $actor, ':tx' => $initAct['text']]);
            return bo_crm_normalize_lead($dbRow, [$initAct]);
        } catch (Throwable $e) {
            error_log('Bold Overseas CRM SQLite insert failed: ' . $e->getMessage());
        }
    }

    $file = bo_crm_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return null;
    if (@flock($fh, LOCK_EX)) {
        $list = json_decode((string) stream_get_contents($fh), true);
        if (!is_array($list)) $list = [];
        $jsonRow = $dbRow;
        $jsonRow['activity'] = [$initAct];
        array_unshift($list, $jsonRow);
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, (string) json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        fflush($fh);
        @flock($fh, LOCK_UN);
        @fclose($fh);
        @chmod($file, 0600);
        return bo_crm_normalize_lead($jsonRow, [$initAct]);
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
            $where[] = '(LOWER(id) LIKE :q OR LOWER(name) LIKE :q OR LOWER(email) LIKE :q OR LOWER(phone) LIKE :q OR LOWER(destination) LIKE :q OR LOWER(course) LIKE :q OR LOWER(message) LIKE :q OR LOWER(notes) LIKE :q OR LOWER(owner) LIKE :q)';
            $params[':q'] = '%' . $q . '%';
        }
        $sql = 'SELECT * FROM leads' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY created_at DESC LIMIT 2500';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll() ?: [];
        if (!$rows) return [];
        $actMap = [];
        $actRows = $pdo->query('SELECT lead_id, created_at, type, actor, text FROM lead_activities ORDER BY id DESC LIMIT 10000')->fetchAll() ?: [];
        foreach ($actRows as $a) {
            $lid = (string) $a['lead_id'];
            if (!isset($actMap[$lid])) $actMap[$lid] = [];
            if (count($actMap[$lid]) < 60) {
                $actMap[$lid][] = ['created_at' => $a['created_at'], 'type' => $a['type'], 'actor' => $a['actor'], 'text' => $a['text']];
            }
        }
        return array_map(static fn(array $r): array => bo_crm_normalize_lead($r, $actMap[$r['id']] ?? []), $rows);
    }

    $rows = array_map(static fn(array $r): array => bo_crm_normalize_lead($r), bo_crm_json_read_all());
    return array_values(array_filter($rows, static function (array $r) use ($status, $dest, $q): bool {
        if ($status !== '' && $status !== 'all' && isset(BO_CRM_STATUSES[$status]) && $r['status'] !== $status) return false;
        if ($dest !== '' && $dest !== 'all' && !str_contains(strtolower($r['destination']), $dest)) return false;
        if ($q !== '') {
            $hay = strtolower(implode(' ', [
                $r['id'], $r['name'], $r['email'], $r['phone'], $r['destination'],
                $r['course'], $r['message'], $r['notes'], $r['owner'],
            ]));
            if (!str_contains($hay, $q)) return false;
        }
        return true;
    }));
}

function bo_crm_get_lead(string $id): ?array
{
    if (!preg_match('/^BO-\d{6}-[A-F0-9]{6}$/', $id)) return null;
    $pdo = bo_crm_pdo();
    if ($pdo) {
        $stmt = $pdo->prepare('SELECT * FROM leads WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) return null;
        $aStmt = $pdo->prepare('SELECT created_at, type, actor, text FROM lead_activities WHERE lead_id = :id ORDER BY id DESC LIMIT 100');
        $aStmt->execute([':id' => $id]);
        return bo_crm_normalize_lead($row, $aStmt->fetchAll() ?: []);
    }
    foreach (bo_crm_json_read_all() as $r) {
        if (($r['id'] ?? '') === $id) return bo_crm_normalize_lead($r);
    }
    return null;
}

function bo_crm_add_activity(string $id, string $type, string $text, string $actor = 'Admin'): ?array
{
    if (!preg_match('/^BO-\d{6}-[A-F0-9]{6}$/', $id)) return null;
    $allowedTypes = ['note', 'call', 'whatsapp', 'email', 'status', 'edit', 'doc', 'created'];
    if (!in_array($type, $allowedTypes, true)) $type = 'note';
    $cleanText = bo_crm_str($text, 2000);
    if ($cleanText === '') return null;
    $cleanActor = bo_crm_str($actor, 60) ?: 'Admin';
    $now = gmdate('Y-m-d\TH:i:s\Z');
    $entry = ['created_at' => $now, 'type' => $type, 'actor' => $cleanActor, 'text' => $cleanText];

    $pdo = bo_crm_pdo();
    if ($pdo) {
        $exists = $pdo->prepare('SELECT id FROM leads WHERE id = :id');
        $exists->execute([':id' => $id]);
        if (!$exists->fetch()) return null;
        $stmt = $pdo->prepare('INSERT INTO lead_activities (lead_id, created_at, type, actor, text) VALUES (:lid, :ca, :ty, :ac, :tx)');
        $stmt->execute([':lid' => $id, ':ca' => $now, ':ty' => $type, ':ac' => $cleanActor, ':tx' => $cleanText]);
        $pdo->prepare('UPDATE leads SET updated_at = :u WHERE id = :id')->execute([':u' => $now, ':id' => $id]);
        return bo_crm_get_lead($id);
    }

    $file = bo_crm_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return null;
    $updated = null;
    if (@flock($fh, LOCK_EX)) {
        $list = json_decode((string) stream_get_contents($fh), true);
        if (is_array($list)) {
            foreach ($list as &$row) {
                if (($row['id'] ?? '') === $id) {
                    $act = isset($row['activity']) && is_array($row['activity']) ? $row['activity'] : [];
                    array_unshift($act, $entry);
                    $row['activity'] = array_slice($act, 0, 100);
                    $row['updated_at'] = $now;
                    $updated = bo_crm_normalize_lead($row);
                    break;
                }
            }
            unset($row);
            if ($updated !== null) {
                ftruncate($fh, 0);
                rewind($fh);
                fwrite($fh, (string) json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
                fflush($fh);
            }
        }
        @flock($fh, LOCK_UN);
    }
    @fclose($fh);
    return $updated;
}

function bo_crm_patch_lead(string $id, array $patch, string $actor = 'Admin'): ?array
{
    if (!preg_match('/^BO-\d{6}-[A-F0-9]{6}$/', $id)) return null;
    $cur = bo_crm_get_lead($id);
    if (!$cur) return null;

    $now = gmdate('Y-m-d\TH:i:s\Z');
    $logs = [];
    $next = $cur;

    if (array_key_exists('status', $patch)) {
        $st = (string) $patch['status'];
        if (isset(BO_CRM_STATUSES[$st]) && $st !== $cur['status']) {
            $next['status'] = $st;
            $logs[] = ['status', 'Stage changed: ' . BO_CRM_STATUSES[$cur['status']] . ' → ' . BO_CRM_STATUSES[$st]];
        }
    }
    if (array_key_exists('priority', $patch)) {
        $pr = (string) $patch['priority'];
        if (isset(BO_CRM_PRIORITIES[$pr]) && $pr !== $cur['priority']) {
            $next['priority'] = $pr;
            $logs[] = ['edit', 'Priority set to ' . BO_CRM_PRIORITIES[$pr]];
        }
    }
    if (array_key_exists('follow_up', $patch)) {
        $fu = trim((string) $patch['follow_up']);
        $fuClean = preg_match('/^\d{4}-\d{2}-\d{2}$/', $fu) ? $fu : '';
        if ($fuClean !== $cur['follow_up']) {
            $next['follow_up'] = $fuClean;
            $logs[] = ['edit', $fuClean !== '' ? 'Follow-up scheduled for ' . $fuClean : 'Follow-up cleared'];
        }
    }
    if (array_key_exists('owner', $patch)) {
        $ow = bo_crm_str($patch['owner'], 60);
        if ($ow !== $cur['owner']) {
            $next['owner'] = $ow;
            $logs[] = ['edit', $ow !== '' ? 'Assigned to ' . $ow : 'Unassigned'];
        }
    }
    $textLimits = [
        'name' => 120, 'phone' => 40, 'email' => 120, 'destination' => 80,
        'intake' => 80, 'course' => 120, 'budget' => 80, 'test_score' => 80,
        'message' => 1500, 'notes' => 2000,
    ];
    foreach ($textLimits as $k => $max) {
        if (array_key_exists($k, $patch)) {
            $next[$k] = bo_crm_str($patch[$k], $max);
        }
    }
    if (array_key_exists('docs', $patch) && is_array($patch['docs'])) {
        $docs = $cur['docs'];
        foreach (array_keys(BO_CRM_DOCS) as $dk) {
            if (array_key_exists($dk, $patch['docs'])) {
                $val = (bool) $patch['docs'][$dk];
                if ($val !== $cur['docs'][$dk]) {
                    $docs[$dk] = $val;
                    $logs[] = ['doc', ($val ? 'Completed: ' : 'Unchecked: ') . BO_CRM_DOCS[$dk]];
                }
            }
        }
        $next['docs'] = $docs;
    }

    $docsJson = json_encode($next['docs']) ?: '{}';
    $pdo = bo_crm_pdo();
    if ($pdo) {
        $stmt = $pdo->prepare('UPDATE leads SET updated_at=:updated_at, status=:status, name=:name, email=:email, phone=:phone,
            destination=:destination, intake=:intake, course=:course, budget=:budget, test_score=:test_score,
            priority=:priority, owner=:owner, message=:message, docs_json=:docs_json, notes=:notes, follow_up=:follow_up WHERE id=:id');
        $stmt->execute([
            ':updated_at' => $now, ':status' => $next['status'], ':name' => $next['name'],
            ':email' => $next['email'], ':phone' => $next['phone'], ':destination' => $next['destination'],
            ':intake' => $next['intake'], ':course' => $next['course'], ':budget' => $next['budget'],
            ':test_score' => $next['test_score'], ':priority' => $next['priority'], ':owner' => $next['owner'],
            ':message' => $next['message'], ':docs_json' => $docsJson, ':notes' => $next['notes'],
            ':follow_up' => $next['follow_up'], ':id' => $id,
        ]);
        if ($logs) {
            $aStmt = $pdo->prepare('INSERT INTO lead_activities (lead_id, created_at, type, actor, text) VALUES (:lid, :ca, :ty, :ac, :tx)');
            foreach ($logs as [$ty, $tx]) {
                $aStmt->execute([':lid' => $id, ':ca' => $now, ':ty' => $ty, ':ac' => bo_crm_str($actor, 60) ?: 'Admin', ':tx' => $tx]);
            }
        }
        return bo_crm_get_lead($id);
    }

    $file = bo_crm_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return null;
    $out = null;
    if (@flock($fh, LOCK_EX)) {
        $list = json_decode((string) stream_get_contents($fh), true);
        if (is_array($list)) {
            foreach ($list as &$row) {
                if (($row['id'] ?? '') === $id) {
                    foreach (['status','name','email','phone','destination','intake','course','budget','test_score','priority','owner','message','notes','follow_up'] as $k) {
                        $row[$k] = $next[$k];
                    }
                    $row['docs_json'] = $docsJson;
                    $row['updated_at'] = $now;
                    $act = isset($row['activity']) && is_array($row['activity']) ? $row['activity'] : [];
                    foreach ($logs as [$ty, $tx]) {
                        array_unshift($act, ['created_at' => $now, 'type' => $ty, 'actor' => bo_crm_str($actor, 60) ?: 'Admin', 'text' => $tx]);
                    }
                    $row['activity'] = array_slice($act, 0, 100);
                    $out = bo_crm_normalize_lead($row);
                    break;
                }
            }
            unset($row);
            if ($out !== null) {
                ftruncate($fh, 0);
                rewind($fh);
                fwrite($fh, (string) json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
                fflush($fh);
            }
        }
        @flock($fh, LOCK_UN);
    }
    @fclose($fh);
    return $out;
}

// Keep v1 signature wrapper intact if anything calls it directly
function bo_crm_update_lead(string $id, array $patch): bool
{
    return bo_crm_patch_lead($id, $patch) !== null;
}

function bo_crm_delete_lead(string $id): bool
{
    if (!preg_match('/^BO-\d{6}-[A-F0-9]{6}$/', $id)) return false;
    $pdo = bo_crm_pdo();
    if ($pdo) {
        $pdo->prepare('DELETE FROM lead_activities WHERE lead_id = :id')->execute([':id' => $id]);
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

    $lines = ['New Bold Overseas Enquiry', 'ID: ' . ($lead['id'] ?? '')];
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

function bo_crm_send_mail(string $subjectRaw, string $body, array $cfg, string $replyTo = ''): bool
{
    $recipients = array_values(array_filter(array_map('trim', (array) ($cfg['notify_emails'] ?? ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com']))));
    if (!$recipients) $recipients = ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com'];
    $subject = '=?UTF-8?B?' . base64_encode(bo_crm_str($subjectRaw, 160)) . '?=';
    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'From: Bold Overseas Website <no-reply@boldoverseas.com>',
        'X-Mailer: BoldOverseasPHP',
    ];
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL) && !preg_match('/[\r\n]/', $replyTo)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    $headerStr = implode("\r\n", $headers);
    $anySent = false;
    foreach ($recipients as $to) {
        $sent = @mail($to, $subject, $body, $headerStr, '-fno-reply@boldoverseas.com');
        if (!$sent) $sent = @mail($to, $subject, $body, $headerStr);
        if ($sent) $anySent = true;
        else error_log('Bold Overseas mail() returned false for ' . $to);
    }
    return $anySent;
}

function bo_crm_send_telegram_text(string $text, array $cfg): bool
{
    $token = trim((string) ($cfg['telegram_bot_token'] ?? ''));
    $chatId = trim((string) ($cfg['telegram_chat_id'] ?? ''));
    if ($token === '' || $chatId === '' || !function_exists('curl_init')) return false;
    $ch = curl_init('https://api.telegram.org/bot' . $token . '/sendMessage');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode([
            'chat_id' => $chatId,
            'text' => mb_substr($text, 0, 3500),
            'disable_web_page_preview' => true,
        ]),
    ]);
    $resp = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return $resp !== false && $code >= 200 && $code < 300;
}

// ---------- Self-Hosted Unlimited Booking Engine ----------
const BO_BOOKING_STATUSES = [
    'confirmed' => 'Confirmed',
    'completed' => 'Completed',
    'no_show' => 'No Show',
    'cancelled' => 'Cancelled',
];

function bo_bookings_json_path(): string
{
    return bo_private_dir() . '/bookings.json';
}

function bo_booking_list(): array
{
    $pdo = bo_crm_pdo();
    if ($pdo) {
        return $pdo->query('SELECT * FROM bookings ORDER BY start_utc DESC LIMIT 500')->fetchAll() ?: [];
    }
    $f = bo_bookings_json_path();
    if (!is_file($f)) return [];
    $raw = (string) @file_get_contents($f);
    $list = json_decode($raw, true);
    if (!is_array($list)) return [];
    usort($list, static fn(array $a, array $b): int => strcmp((string) ($b['start_utc'] ?? ''), (string) ($a['start_utc'] ?? '')));
    return $list;
}

function bo_booking_open_slots(array $cfg): array
{
    $bcfg = array_merge([
        'days_ahead' => 14, 'slot_minutes' => 30, 'start_hour' => 10, 'end_hour' => 19,
        'weekdays' => [1, 2, 3, 4, 5, 6], 'blocked_dates' => [],
    ], is_array($cfg['booking'] ?? null) ? $cfg['booking'] : []);

    $slotMin = max(15, min(90, (int) $bcfg['slot_minutes']));
    $daysAhead = max(3, min(30, (int) $bcfg['days_ahead']));
    $startHour = max(6, min(20, (int) $bcfg['start_hour']));
    $endHour = max($startHour + 1, min(22, (int) $bcfg['end_hour']));
    $weekdays = array_map('intval', (array) $bcfg['weekdays']);
    $blocked = array_fill_keys(array_map('trim', (array) $bcfg['blocked_dates']), true);

    $taken = [];
    foreach (bo_booking_list() as $row) {
        if (($row['status'] ?? 'confirmed') !== 'cancelled') {
            $taken[(string) ($row['start_utc'] ?? '')] = true;
        }
    }

    $ist = new DateTimeZone('Asia/Kolkata');
    $utc = new DateTimeZone('UTC');
    $minTs = time() + 1800; // minimum 30 min notice
    $nowIst = new DateTimeImmutable('now', $ist);
    $slots = [];

    for ($d = 0; $d < $daysAhead; $d++) {
        $day = $nowIst->modify("+{$d} days");
        $ymd = $day->format('Y-m-d');
        $dow = (int) $day->format('N');
        if (!in_array($dow, $weekdays, true) || isset($blocked[$ymd])) continue;
        $cursor = new DateTimeImmutable(sprintf('%s %02d:00:00', $ymd, $startHour), $ist);
        $limit = new DateTimeImmutable(sprintf('%s %02d:00:00', $ymd, $endHour), $ist);
        while ($cursor->getTimestamp() + $slotMin * 60 <= $limit->getTimestamp()) {
            if ($cursor->getTimestamp() >= $minTs) {
                $isoUtc = $cursor->setTimezone($utc)->format('Y-m-d\TH:i:s\Z');
                if (!isset($taken[$isoUtc])) $slots[] = $isoUtc;
            }
            $cursor = $cursor->modify("+{$slotMin} minutes");
        }
    }
    return ['duration' => $slotMin, 'slots' => $slots];
}

function bo_booking_gcal_url(array $b, array $cfg): string
{
    $ts = strtotime((string) ($b['start_utc'] ?? ''));
    if (!$ts) return '';
    $dur = max(15, (int) ($b['duration_min'] ?? 30));
    $dates = gmdate('Ymd\THis\Z', $ts) . '/' . gmdate('Ymd\THis\Z', $ts + $dur * 60);
    $title = 'Bold Overseas Free Study Abroad Consultation — ' . ($b['name'] ?? 'Student');
    $details = 'Student: ' . ($b['name'] ?? '') . "\nPhone: " . ($b['phone'] ?? '')
        . "\nEmail: " . ($b['email'] ?? '') . "\nCountry: " . ($b['destination'] ?? '')
        . (($b['message'] ?? '') !== '' ? "\nNotes: " . $b['message'] : '')
        . (!empty($cfg['booking']['meeting_link']) ? "\nMeeting: " . $cfg['booking']['meeting_link'] : '');
    $loc = (string) (($cfg['booking']['meeting_link'] ?? '') ?: ($cfg['booking']['meeting_label'] ?? 'Google Meet / Phone Call'));
    return 'https://calendar.google.com/calendar/render?' . http_build_query([
        'action' => 'TEMPLATE', 'text' => $title, 'dates' => $dates, 'details' => $details, 'location' => $loc,
    ]);
}

function bo_booking_ics(array $b, array $cfg): string
{
    $ts = strtotime((string) ($b['start_utc'] ?? ''));
    if (!$ts) return '';
    $dur = max(15, (int) ($b['duration_min'] ?? 30));
    $esc = static fn(string $s): string => str_replace(["\\", "\r", "\n", ";", ","], ["\\\\", "", "\\n", "\\;", "\\,"], $s);
    $summary = 'Bold Overseas Consultation (' . ($b['name'] ?? 'Student') . ')';
    $desc = 'Country: ' . ($b['destination'] ?? '-') . "\nPhone: " . ($b['phone'] ?? '-') . (!empty($cfg['booking']['meeting_link']) ? "\nLink: " . $cfg['booking']['meeting_link'] : '');
    $loc = (string) (($cfg['booking']['meeting_link'] ?? '') ?: ($cfg['booking']['meeting_label'] ?? 'Online / Phone'));
    return implode("\r\n", [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Bold Overseas//CRM//EN',
        'BEGIN:VEVENT',
        'UID:' . ($b['id'] ?? uniqid('bk-')) . '@boldoverseas.com',
        'DTSTAMP:' . gmdate('Ymd\THis\Z'),
        'DTSTART:' . gmdate('Ymd\THis\Z', $ts),
        'DTEND:' . gmdate('Ymd\THis\Z', $ts + $dur * 60),
        'SUMMARY:' . $esc($summary),
        'DESCRIPTION:' . $esc($desc),
        'LOCATION:' . $esc($loc),
        'END:VEVENT',
        'END:VCALENDAR',
    ]);
}

function bo_booking_create(array $in, array $cfg): array
{
    $startUtc = (string) ($in['start_time'] ?? '');
    $open = bo_booking_open_slots($cfg);
    if (!in_array($startUtc, $open['slots'], true)) {
        return ['ok' => false, 'code' => 409, 'error' => 'slot_unavailable'];
    }
    $ist = new DateTimeZone('Asia/Kolkata');
    $dtIst = (new DateTimeImmutable($startUtc))->setTimezone($ist);
    $now = gmdate('Y-m-d\TH:i:s\Z');
    try {
        $bkId = 'BK-' . gmdate('ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
    } catch (Throwable) {
        $bkId = 'BK-' . gmdate('ymd') . '-' . strtoupper(substr(md5(uniqid('', true)), 0, 6));
    }

    // Create/link CRM lead in 'booked' stage!
    $lead = bo_crm_save_lead([
        'Name' => (string) ($in['name'] ?? ''),
        'Phone' => (string) ($in['phone'] ?? ''),
        'Email' => (string) ($in['email'] ?? ''),
        'Destination' => (string) ($in['destination'] ?? ''),
        'Intake' => $dtIst->format('j M Y, g:i A') . ' IST',
        'Message' => (string) ($in['message'] ?? ''),
        'Page' => '/book-consultation',
        '_status' => 'booked',
        '_priority' => 'hot',
        '_follow_up' => $dtIst->format('Y-m-d'),
        '_actor' => 'Scheduler',
    ], 'booking');

    $booking = [
        'id' => $bkId,
        'lead_id' => $lead['id'] ?? '',
        'start_utc' => $startUtc,
        'local_date' => $dtIst->format('Y-m-d'),
        'local_time' => $dtIst->format('g:i A'),
        'duration_min' => $open['duration'],
        'timezone' => 'Asia/Kolkata',
        'name' => bo_crm_str($in['name'] ?? '', 120),
        'email' => bo_crm_str($in['email'] ?? '', 160),
        'phone' => bo_crm_str($in['phone'] ?? '', 40),
        'destination' => bo_crm_str($in['destination'] ?? '', 80),
        'message' => bo_crm_str($in['message'] ?? '', 1500),
        'status' => 'confirmed',
        'created_at' => $now,
    ];

    $pdo = bo_crm_pdo();
    if ($pdo) {
        try {
            $stmt = $pdo->prepare('INSERT INTO bookings (id, lead_id, start_utc, local_date, local_time, duration_min, timezone, name, email, phone, destination, message, status, created_at)
                VALUES (:id, :lead_id, :start_utc, :local_date, :local_time, :duration_min, :timezone, :name, :email, :phone, :destination, :message, :status, :created_at)');
            $stmt->execute($booking);
        } catch (Throwable $e) {
            return ['ok' => false, 'code' => 409, 'error' => 'slot_unavailable'];
        }
    } else {
        $file = bo_bookings_json_path();
        $fh = @fopen($file, 'c+');
        if (!$fh) return ['ok' => false, 'code' => 500, 'error' => 'storage_error'];
        $conflict = false;
        if (@flock($fh, LOCK_EX)) {
            $list = json_decode((string) stream_get_contents($fh), true);
            if (!is_array($list)) $list = [];
            foreach ($list as $ex) {
                if (($ex['start_utc'] ?? '') === $startUtc && ($ex['status'] ?? 'confirmed') !== 'cancelled') {
                    $conflict = true;
                    break;
                }
            }
            if (!$conflict) {
                array_unshift($list, $booking);
                ftruncate($fh, 0);
                rewind($fh);
                fwrite($fh, (string) json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
                fflush($fh);
            }
            @flock($fh, LOCK_UN);
        }
        @fclose($fh);
        @chmod($file, 0600);
        if ($conflict) return ['ok' => false, 'code' => 409, 'error' => 'slot_unavailable'];
    }

    $gcal = bo_booking_gcal_url($booking, $cfg);
    $ics = bo_booking_ics($booking, $cfg);
    // Fire instant Telegram + Email alerts
    $tgMsg = implode("\n", array_filter([
        'New Consultation Booked!',
        'When: ' . $dtIst->format('D, j M Y · g:i A') . ' IST',
        'Name: ' . $booking['name'],
        'Phone: ' . $booking['phone'],
        'Email: ' . $booking['email'],
        $booking['destination'] !== '' ? 'Country: ' . $booking['destination'] : '',
        $booking['message'] !== '' ? 'Notes: ' . mb_substr($booking['message'], 0, 300) : '',
        'ID: ' . $bkId . ($lead ? ' (' . $lead['id'] . ')' : ''),
        'CRM: https://www.boldoverseas.com/admin/',
    ]));
    bo_crm_send_telegram_text($tgMsg, $cfg);
    bo_crm_send_mail(
        'New Consultation Booked: ' . $booking['name'] . ' (' . $dtIst->format('j M, g:i A') . ' IST)',
        $tgMsg . "\n\nAdd to Calendar: " . $gcal . "\n",
        $cfg,
        $booking['email']
    );

    return [
        'ok' => true,
        'code' => 200,
        'booking' => array_merge($booking, [
            'display_when' => $dtIst->format('D, j M Y · g:i A') . ' IST',
            'gcal_url' => $gcal,
            'ics_text' => $ics,
        ]),
    ];
}

function bo_booking_update_status(string $id, string $status): bool
{
    if (!preg_match('/^BK-\d{6}-[A-F0-9]{6}$/', $id) || !isset(BO_BOOKING_STATUSES[$status])) return false;
    $pdo = bo_crm_pdo();
    if ($pdo) {
        $stmt = $pdo->prepare('UPDATE bookings SET status = :s WHERE id = :id');
        $stmt->execute([':s' => $status, ':id' => $id]);
        return $stmt->rowCount() > 0;
    }
    $file = bo_bookings_json_path();
    $fh = @fopen($file, 'c+');
    if (!$fh) return false;
    $found = false;
    if (@flock($fh, LOCK_EX)) {
        $list = json_decode((string) stream_get_contents($fh), true);
        if (is_array($list)) {
            foreach ($list as &$row) {
                if (($row['id'] ?? '') === $id) {
                    $row['status'] = $status;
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

function bo_crm_recent_activity(int $limit = 18): array
{
    $pdo = bo_crm_pdo();
    if ($pdo) {
        $stmt = $pdo->query('SELECT a.lead_id, a.created_at, a.type, a.actor, a.text, l.name
            FROM lead_activities a LEFT JOIN leads l ON l.id = a.lead_id
            ORDER BY a.id DESC LIMIT ' . max(1, min(60, $limit)));
        return $stmt->fetchAll() ?: [];
    }
    $events = [];
    foreach (bo_crm_list_leads([]) as $l) {
        foreach (($l['activity'] ?? []) as $a) {
            $events[] = array_merge($a, ['lead_id' => $l['id'], 'name' => $l['name'] ?: $l['id']]);
        }
    }
    usort($events, static fn(array $a, array $b): int => strcmp((string) ($b['created_at'] ?? ''), (string) ($a['created_at'] ?? '')));
    return array_slice($events, 0, $limit);
}

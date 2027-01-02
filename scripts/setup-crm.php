<?php
// CLI-only helper to generate ../bo_private/crm-config.php without pasting passwords into chat.
// Usage:
//   php scripts/setup-crm.php
//   (or pass BO_CRM_PASSWORD env var non-interactively)
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only.\n");
}

$root = dirname(__DIR__);
$privateDir = $root . '/bo_private';
if (!is_dir($privateDir) && !mkdir($privateDir, 0700, true)) {
    fwrite(STDERR, "Failed to create {$privateDir}\n");
    exit(1);
}

$password = (string) getenv('BO_CRM_PASSWORD');
if ($password === '') {
    echo "Enter new Bold Overseas CRM admin password (min 10 chars): ";
    $password = rtrim((string) fgets(STDIN), "\r\n");
}
if (strlen($password) < 10) {
    fwrite(STDERR, "Password must be at least 10 characters.\n");
    exit(1);
}

echo "Optional Telegram Bot Token (Enter to skip): ";
$tgToken = trim((string) fgets(STDIN));
echo "Optional Telegram Chat ID (Enter to skip): ";
$tgChat = trim((string) fgets(STDIN));

$hash = password_hash($password, PASSWORD_DEFAULT);
$config = "<?php\n// Bold Overseas private CRM configuration — DO NOT upload inside public_html or commit to Git.\nreturn "
    . var_export([
        'admin_email' => 'boldoverseas9@gmail.com',
        'admin_password_hash' => $hash,
        'telegram_bot_token' => $tgToken,
        'telegram_chat_id' => $tgChat,
        'notify_emails' => ['boldoverseas9@gmail.com', 'sheshiprem@boldoverseas.com'],
        'team' => ['Founder'],
    ], true)
    . ";\n";

$outFile = $privateDir . '/crm-config.php';
file_put_contents($outFile, $config);
@chmod($outFile, 0600);
echo "Saved: {$outFile}\nUpload bo_private/ ONE LEVEL ABOVE public_html on Hostinger (next to public_html/, NOT inside it).\n";

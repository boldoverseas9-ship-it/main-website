<?php
// Bold Overseas read-only public MCP endpoint (Streamable HTTP JSON-RPC 2.0).
// Exposes ONLY verified public catalog data (destinations, services, guides, contact NAP).
// Zero database access, zero credentials, zero PII, zero booking side effects.
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version');

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$SERVER_INFO = [
    'name' => 'bold-overseas-web',
    'title' => 'Bold Overseas',
    'version' => '1.0.0',
];
$PROTOCOL_VERSION = '2025-06-18';
$BASE = 'https://www.boldoverseas.com';

$DESTINATIONS = [
    ['name' => 'United States', 'slug' => 'united-states', 'url' => "$BASE/destinations/united-states"],
    ['name' => 'United Kingdom', 'slug' => 'united-kingdom', 'url' => "$BASE/destinations/united-kingdom"],
    ['name' => 'Canada', 'slug' => 'canada', 'url' => "$BASE/destinations/canada"],
    ['name' => 'Australia', 'slug' => 'australia', 'url' => "$BASE/destinations/australia"],
    ['name' => 'Germany', 'slug' => 'germany', 'url' => "$BASE/destinations/germany"],
    ['name' => 'Ireland', 'slug' => 'ireland', 'url' => "$BASE/destinations/ireland"],
    ['name' => 'France', 'slug' => 'france', 'url' => "$BASE/destinations/france"],
    ['name' => 'Cyprus', 'slug' => 'cyprus', 'url' => "$BASE/destinations/cyprus"],
    ['name' => 'Slovakia', 'slug' => 'slovakia', 'url' => "$BASE/destinations/slovakia"],
    ['name' => 'Russia', 'slug' => 'russia', 'url' => "$BASE/destinations/russia"],
    ['name' => 'Georgia', 'slug' => 'georgia', 'url' => "$BASE/destinations/georgia"],
    ['name' => 'Kyrgyzstan', 'slug' => 'kyrgyzstan', 'url' => "$BASE/destinations/kyrgyzstan"],
];

$SERVICES = [
    ['name' => 'Study Abroad Counselling', 'url' => "$BASE/services/study-abroad-counselling", 'summary' => 'Country comparison, course fit, budget, and timeline planning.'],
    ['name' => 'University Admissions', 'url' => "$BASE/services/university-admissions", 'summary' => 'Profile evaluation, shortlisting, SOP/LOR review, and application filing.'],
    ['name' => 'Education Loans', 'url' => "$BASE/services/education-loans", 'summary' => 'Secured vs. unsecured pathways and official Vidya Lakshmi portal guidance.'],
    ['name' => 'Student Visa Assistance', 'url' => "$BASE/services/student-visa-assistance", 'summary' => 'Documentation review, financial proof checklists, and mock interviews.'],
    ['name' => 'Test Preparation', 'url' => "$BASE/services/test-preparation", 'summary' => 'Structured prep for IELTS, TOEFL, GRE, PTE, and Duolingo English Test.'],
];

$GUIDES = [
    ['title' => 'UK Student Visa Guide (2027 Update)', 'url' => "$BASE/insights/uk-student-visa-application-guide-2026", 'summary' => 'GOV.UK Student visa funds (£1,570/£1,203), 28-day hold rule, CAS, and Graduate Route update.'],
    ['title' => 'UK Graduate Route 18-Month Rule (2027)', 'url' => "$BASE/insights/uk-graduate-route-18-months-2027-guide", 'summary' => '18-month Graduate Route effective 1 Jan 2027, 3-year PhD rule, eligibility, and official GOV.UK links.'],
    ['title' => 'Studying in the USA Guide (2027)', 'url' => "$BASE/insights/complete-guide-to-studying-in-the-usa-2026", 'summary' => 'F-1 visa overview, Form I-20, intakes, and OPT basics.'],
    ['title' => 'MS in USA Cost Checklist', 'url' => "$BASE/insights/ms-in-usa-cost-checklist-indian-students", 'summary' => 'Real costs from India: Form I-20, $350 SEVIS I-901, $185 MRV fee, living expenses, and insurance.'],
    ['title' => 'Canada PGWP Guide', 'url' => "$BASE/insights/canada-post-graduation-work-permit-guide", 'summary' => 'IRCC PGWP 180-day window, CLB 7/5 language rules, and official canada.ca checks.'],
    ['title' => 'Tuition-Free Universities in Germany', 'url' => "$BASE/insights/tuition-free-universities-in-germany", 'summary' => 'Public universities, APS India requirement, and €11,904 blocked account.'],
    ['title' => 'APS India Certificate Checklist', 'url' => "$BASE/insights/germany-aps-certificate-india-checklist", 'summary' => '₹18,000 fee, 12 documents, copies-only rule, dMAT note, and verification steps.'],
    ['title' => 'MBBS Abroad NMC FMGL Checklist', 'url' => "$BASE/insights/mbbs-abroad-nmc-fmgl-rules-checklist", 'summary' => '54-month course, 12-month same-institution internship, English medium, licensure, and FMGE/NExT.'],
    ['title' => 'Education Loan for Studying Abroad (India)', 'url' => "$BASE/insights/education-loan-for-studying-abroad-india", 'summary' => 'Collateral vs. non-collateral loans, co-applicant docs, sanction timing, and fraud safety.'],
    ['title' => 'IELTS Preparation Tips for Band 8+', 'url' => "$BASE/insights/ielts-preparation-tips-band-8", 'summary' => 'Structured study plan across Listening, Reading, Writing, and Speaking.'],
    ['title' => 'Top Scholarships for Indian Students (2027)', 'url' => "$BASE/insights/top-scholarships-for-indian-students-2026", 'summary' => 'Official government portals: Chevening, Fulbright-Nehru, DAAD, Erasmus Mundus, Commonwealth.'],
    ['title' => '2027 Study Abroad Intakes', 'url' => "$BASE/insights/study-abroad-intakes-2027-fall-spring-deadlines", 'summary' => 'Fall, Spring, and Summer 2027 intake comparison across all 12 destinations.'],
];

$CONTACT = [
    'name' => 'Bold Overseas',
    'address' => '5th Floor, Dwaraka Heights, Jubilee Enclave, HITEC City, Hyderabad, Telangana 500081, India',
    'phone' => '+91 91000 57755',
    'whatsapp' => 'https://wa.me/919100057755',
    'email' => 'sheshiprem@boldoverseas.com',
    'website' => "$BASE/",
    'booking_url' => "$BASE/book-consultation",
    'contact_url' => "$BASE/contact",
    'instagram' => 'https://www.instagram.com/boldoverseas/',
    'facebook' => 'https://www.facebook.com/share/199bVdKJNY/?mibextid=wwXIfr',
];

$TOOLS = [
    [
        'name' => 'list_study_destinations',
        'title' => 'List Study Destinations',
        'description' => 'List the 12 study abroad destinations covered by Bold Overseas with canonical guide URLs.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
    [
        'name' => 'list_services',
        'title' => 'List Services',
        'description' => 'List Bold Overseas 5 core overseas education services with canonical URLs.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
    [
        'name' => 'search_study_guides',
        'title' => 'Search Study Guides',
        'description' => 'Search Bold Overseas 12 published 2027 guides by keyword (e.g., UK, Germany, APS, MBBS, USA, Canada, IELTS, loan, scholarship, intake).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'query' => ['type' => 'string', 'description' => 'Optional search keyword.'],
            ],
        ],
    ],
    [
        'name' => 'get_contact_and_consultation_info',
        'title' => 'Get Contact & Consultation Info',
        'description' => 'Return verified Hyderabad office address, phone, WhatsApp, email, and consultation booking URL.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
];

if ($method === 'GET') {
    echo json_encode([
        'serverInfo' => $SERVER_INFO,
        'protocolVersion' => $PROTOCOL_VERSION,
        'serverCard' => "$BASE/.well-known/mcp/server-card.json",
        'llmsTxt' => "$BASE/llms.txt",
        'tools' => $TOOLS,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'method_not_allowed']);
    exit;
}

$raw = (string) file_get_contents('php://input', false, null, 0, 16385);
if (strlen($raw) > 16384) {
    http_response_code(413);
    echo json_encode(['jsonrpc' => '2.0', 'id' => null, 'error' => ['code' => -32600, 'message' => 'Payload too large']]);
    exit;
}
$req = json_decode($raw, true);
if (!is_array($req) || ($req['jsonrpc'] ?? '') !== '2.0' || !isset($req['method'])) {
    http_response_code(400);
    echo json_encode(['jsonrpc' => '2.0', 'id' => $req['id'] ?? null, 'error' => ['code' => -32600, 'message' => 'Invalid JSON-RPC request']]);
    exit;
}

$id = $req['id'] ?? null;
$rpc = (string) $req['method'];
$params = is_array($req['params'] ?? null) ? $req['params'] : [];

function reply(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

if ($rpc === 'notifications/initialized') {
    http_response_code(202);
    exit;
}
if ($rpc === 'ping') {
    reply(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => new stdClass()]);
}
if ($rpc === 'initialize') {
    reply(200, [
        'jsonrpc' => '2.0',
        'id' => $id,
        'result' => [
            'protocolVersion' => $PROTOCOL_VERSION,
            'capabilities' => ['tools' => new stdClass(), 'resources' => new stdClass()],
            'serverInfo' => $SERVER_INFO,
        ],
    ]);
}
if ($rpc === 'tools/list') {
    reply(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => $TOOLS]]);
}
if ($rpc === 'resources/list') {
    reply(200, [
        'jsonrpc' => '2.0',
        'id' => $id,
        'result' => [
            'resources' => [
                ['uri' => "$BASE/llms.txt", 'name' => 'llms_txt', 'mimeType' => 'text/plain'],
                ['uri' => "$BASE/index.md", 'name' => 'homepage_markdown', 'mimeType' => 'text/markdown'],
            ],
        ],
    ]);
}
if ($rpc === 'tools/call') {
    $name = (string) ($params['name'] ?? '');
    $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];
    $data = null;
    if ($name === 'list_study_destinations') {
        $data = $DESTINATIONS;
    } elseif ($name === 'list_services') {
        $data = $SERVICES;
    } elseif ($name === 'get_contact_and_consultation_info') {
        $data = $CONTACT;
    } elseif ($name === 'search_study_guides') {
        $q = strtolower(trim((string) ($args['query'] ?? '')));
        if ($q === '') {
            $data = $GUIDES;
        } else {
            $data = array_values(array_filter($GUIDES, static function (array $g) use ($q): bool {
                return str_contains(strtolower($g['title'] . ' ' . $g['summary'] . ' ' . $g['url']), $q);
            }));
        }
    } else {
        reply(200, ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => -32602, 'message' => 'Unknown tool']]);
    }
    reply(200, [
        'jsonrpc' => '2.0',
        'id' => $id,
        'result' => [
            'content' => [
                ['type' => 'text', 'text' => json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)],
            ],
        ],
    ]);
}

reply(200, ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => -32601, 'message' => 'Method not found']]);

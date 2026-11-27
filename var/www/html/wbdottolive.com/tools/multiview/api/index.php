<?php
require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $resource = $_GET['resource'] ?? 'matchdays';
    if ($resource === 'matchdays') {
        json_response(get_matchdays());
    }
    if ($resource === 'competitions') {
        json_response(get_competitions());
    }
    json_error('Unknown resource', 404);
}

if ($method === 'POST') {
    $body = read_json_body();
    $action = $body['action'] ?? '';
    if (!$action) json_error('action required');
    handle_action($action, $body);
}

json_error('Method not allowed', 405);

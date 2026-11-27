<?php

function db_path(): string {
    return dirname(__DIR__) . '/data/multiview.db';
}

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dir = dirname(db_path());
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $isNew = !file_exists(db_path());
        $pdo = new PDO('sqlite:' . db_path());
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $pdo->exec('PRAGMA foreign_keys = ON');
        if ($isNew) {
            $schema = file_get_contents(__DIR__ . '/schema.sql');
            $pdo->exec($schema);
        }
    }
    return $pdo;
}

function new_id(): string {
    return bin2hex(random_bytes(12));
}

function now(): string {
    return gmdate('Y-m-d\TH:i:s.v\Z');
}

function json_response($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function json_error(string $message, int $code = 400): void {
    json_response(['success' => false, 'error' => $message], $code);
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function bool_val($value): int {
    return $value ? 1 : 0;
}

function row_bool(array $row, string $key): bool {
    return (bool)($row[$key] ?? false);
}

function get_matchdays(): array {
    $pdo = db();
    $matchdays = $pdo->query('SELECT * FROM Matchday ORDER BY number ASC')->fetchAll();
    if (!$matchdays) return [];

    $compIds = array_unique(array_column($matchdays, 'competitionId'));
    $compPlaceholders = implode(',', array_fill(0, count($compIds), '?'));
    $compStmt = $pdo->prepare("SELECT * FROM Competition WHERE id IN ($compPlaceholders)");
    $compStmt->execute(array_values($compIds));
    $competitions = [];
    foreach ($compStmt->fetchAll() as $c) {
        $competitions[$c['id']] = $c;
    }

    $mdIds = array_column($matchdays, 'id');
    $days = [];
    if ($mdIds) {
        $ph = implode(',', array_fill(0, count($mdIds), '?'));
        $dayStmt = $pdo->prepare("SELECT * FROM Day WHERE matchdayId IN ($ph) ORDER BY dayNumber ASC");
        $dayStmt->execute($mdIds);
        foreach ($dayStmt->fetchAll() as $day) {
            $days[$day['matchdayId']][] = $day;
        }
    }

    $allDays = [];
    foreach ($days as $dayList) {
        foreach ($dayList as $d) $allDays[] = $d['id'];
    }

    $windows = [];
    if ($allDays) {
        $ph = implode(',', array_fill(0, count($allDays), '?'));
        $winStmt = $pdo->prepare("SELECT * FROM MultiviewWindow WHERE dayId IN ($ph) ORDER BY createdAt ASC");
        $winStmt->execute($allDays);
        foreach ($winStmt->fetchAll() as $w) {
            $w['noMultiview'] = row_bool($w, 'noMultiview');
            $windows[$w['dayId']][] = $w;
        }
    }

    $allWindows = [];
    foreach ($windows as $winList) {
        foreach ($winList as $w) $allWindows[] = $w['id'];
    }

    $boxes = [];
    if ($allWindows) {
        $ph = implode(',', array_fill(0, count($allWindows), '?'));
        $boxStmt = $pdo->prepare("SELECT * FROM Box WHERE windowId IN ($ph) ORDER BY boxNumber ASC");
        $boxStmt->execute($allWindows);
        foreach ($boxStmt->fetchAll() as $b) {
            $boxes[$b['windowId']][] = $b;
        }
    }

    $result = [];
    foreach ($matchdays as $md) {
        $comp = $competitions[$md['competitionId']] ?? null;
        if (!$comp) continue;
        $mdDays = [];
        foreach ($days[$md['id']] ?? [] as $day) {
            $dayWindows = [];
            foreach ($windows[$day['id']] ?? [] as $win) {
                $win['boxes'] = $boxes[$win['id']] ?? [];
                $dayWindows[] = $win;
            }
            $day['windows'] = $dayWindows;
            $mdDays[] = $day;
        }
        $result[] = [
            'id' => $md['id'],
            'number' => (int)$md['number'],
            'competitionId' => $md['competitionId'],
            'competition' => $comp,
            'days' => $mdDays,
            'createdAt' => $md['createdAt'],
            'updatedAt' => $md['updatedAt'],
        ];
    }
    return $result;
}

function get_competitions(): array {
    return db()->query('SELECT * FROM Competition ORDER BY name ASC')->fetchAll();
}

function update_competition(string $id, array $data): array {
    $fields = [];
    $params = [];
    if (array_key_exists('name', $data)) {
        $fields[] = 'name = ?';
        $params[] = $data['name'];
    }
    if (array_key_exists('phase', $data)) {
        $fields[] = 'phase = ?';
        $params[] = $data['phase'];
    }
    if (!$fields) json_error('No fields to update');
    $fields[] = 'updatedAt = ?';
    $params[] = now();
    $params[] = $id;
    db()->prepare('UPDATE Competition SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    return ['id' => $id];
}

function create_matchday(string $competitionId, int $number): array {
    $id = new_id();
    $ts = now();
    db()->prepare('INSERT INTO Matchday (id, number, competitionId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
        ->execute([$id, $number, $competitionId, $ts, $ts]);
    return ['id' => $id];
}

function create_matchday_with_competition(string $name, ?string $phase, int $number): array {
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $compId = new_id();
        $ts = now();
        $pdo->prepare('INSERT INTO Competition (id, name, phase, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
            ->execute([$compId, $name, $phase, $ts, $ts]);
        $mdId = new_id();
        $pdo->prepare('INSERT INTO Matchday (id, number, competitionId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
            ->execute([$mdId, $number, $compId, $ts, $ts]);
        $pdo->commit();
        return ['id' => $mdId, 'competitionId' => $compId];
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function update_matchday(string $id, array $data): array {
    if (!isset($data['number'])) json_error('number required');
    db()->prepare('UPDATE Matchday SET number = ?, updatedAt = ? WHERE id = ?')
        ->execute([(int)$data['number'], now(), $id]);
    return ['id' => $id];
}

function delete_matchday(string $id): void {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT m.*, (SELECT COUNT(*) FROM Matchday WHERE competitionId = m.competitionId) as compCount FROM Matchday m WHERE m.id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_error('Matchday not found', 404);
    $compId = $row['competitionId'];
    $pdo->prepare('DELETE FROM Matchday WHERE id = ?')->execute([$id]);
    if ((int)$row['compCount'] === 1) {
        $pdo->prepare('DELETE FROM Competition WHERE id = ?')->execute([$compId]);
    }
}

function create_day(string $matchdayId, string $date, ?string $title): array {
    $pdo = db();
    $max = $pdo->prepare('SELECT MAX(dayNumber) as maxNum FROM Day WHERE matchdayId = ?');
    $max->execute([$matchdayId]);
    $next = ((int)($max->fetch()['maxNum'] ?? 0)) + 1;
    $id = new_id();
    $ts = now();
    $pdo->prepare('INSERT INTO Day (id, dayNumber, title, date, matchdayId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([$id, $next, $title, $date, $matchdayId, $ts, $ts]);
    return ['id' => $id];
}

function update_day(string $id, array $data): array {
    $fields = [];
    $params = [];
    if (array_key_exists('title', $data)) {
        $fields[] = 'title = ?';
        $params[] = $data['title'];
    }
    if (!empty($data['date'])) {
        $fields[] = 'date = ?';
        $params[] = $data['date'];
    }
    if (!$fields) json_error('No fields to update');
    $fields[] = 'updatedAt = ?';
    $params[] = now();
    $params[] = $id;
    db()->prepare('UPDATE Day SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    return ['id' => $id];
}

function delete_day(string $id): void {
    db()->prepare('DELETE FROM Day WHERE id = ?')->execute([$id]);
}

function update_window(string $id, array $data): array {
    $allowed = ['startTime', 'endTime', 'multiviewOutput', 'noMultiview'];
    $fields = [];
    $params = [];
    foreach ($allowed as $key) {
        if (array_key_exists($key, $data)) {
            $fields[] = "$key = ?";
            $params[] = $key === 'noMultiview' ? bool_val($data[$key]) : $data[$key];
        }
    }
    if (!$fields) json_error('No fields to update');
    $fields[] = 'updatedAt = ?';
    $params[] = now();
    $params[] = $id;
    db()->prepare('UPDATE MultiviewWindow SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    return ['id' => $id];
}

function create_window(string $dayId, string $region): array {
    $id = new_id();
    $ts = now();
    db()->prepare('INSERT INTO MultiviewWindow (id, region, noMultiview, dayId, createdAt, updatedAt) VALUES (?, ?, 0, ?, ?, ?)')
        ->execute([$id, $region, $dayId, $ts, $ts]);
    return ['id' => $id];
}

function delete_window(string $id): void {
    db()->prepare('DELETE FROM MultiviewWindow WHERE id = ?')->execute([$id]);
}

function toggle_no_multiview(string $id): array {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT noMultiview FROM MultiviewWindow WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_error('Window not found', 404);
    $newVal = row_bool($row, 'noMultiview') ? 0 : 1;
    $pdo->prepare('UPDATE MultiviewWindow SET noMultiview = ?, updatedAt = ? WHERE id = ?')
        ->execute([$newVal, now(), $id]);
    return ['noMultiview' => (bool)$newVal];
}

function update_box(string $id, array $data): array {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT b.*, w.region FROM Box b JOIN MultiviewWindow w ON w.id = b.windowId WHERE b.id = ?');
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) json_error('Box not found', 404);

    $warnings = [];
    if ($existing['region'] === 'UK') {
        if (array_key_exists('inflowId', $data) && !$data['inflowId']) $warnings[] = 'UK boxes should have an Inflow ID';
        if (array_key_exists('mobiiId', $data) && !$data['mobiiId']) $warnings[] = 'UK boxes should have a Mobii ID';
    }

    $allowed = ['boxNumber', 'source', 'game', 'inflowId', 'mobiiId'];
    $fields = [];
    $params = [];
    foreach ($allowed as $key) {
        if (array_key_exists($key, $data)) {
            $fields[] = "$key = ?";
            $params[] = $data[$key];
        }
    }
    if ($fields) {
        $fields[] = 'updatedAt = ?';
        $params[] = now();
        $params[] = $id;
        $pdo->prepare('UPDATE Box SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    }
    return ['id' => $id, 'warnings' => $warnings];
}

function create_box(string $windowId): array {
    $pdo = db();
    $max = $pdo->prepare('SELECT MAX(boxNumber) as maxNum FROM Box WHERE windowId = ?');
    $max->execute([$windowId]);
    $next = ((int)($max->fetch()['maxNum'] ?? 0)) + 1;
    $id = new_id();
    $ts = now();
    $pdo->prepare('INSERT INTO Box (id, boxNumber, windowId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)')
        ->execute([$id, $next, $windowId, $ts, $ts]);
    return ['id' => $id];
}

function delete_box(string $id): void {
    db()->prepare('DELETE FROM Box WHERE id = ?')->execute([$id]);
}

function handle_action(string $action, array $body): void {
    try {
        switch ($action) {
            case 'getMatchdays':
                json_response(get_matchdays());
            case 'getCompetitions':
                json_response(get_competitions());
            case 'updateCompetition':
                json_response(['success' => true, 'data' => update_competition($body['id'], $body['data'] ?? [])]);
            case 'createMatchday':
                json_response(['success' => true, 'data' => create_matchday($body['competitionId'], (int)$body['number'])]);
            case 'createMatchdayWithCompetition':
                json_response(['success' => true, 'data' => create_matchday_with_competition($body['name'], $body['phase'] ?? null, (int)$body['number'])]);
            case 'updateMatchday':
                json_response(['success' => true, 'data' => update_matchday($body['id'], $body['data'] ?? [])]);
            case 'deleteMatchday':
                delete_matchday($body['id']);
                json_response(['success' => true, 'data' => null]);
            case 'createDay':
                json_response(['success' => true, 'data' => create_day($body['matchdayId'], $body['date'], $body['title'] ?? null)]);
            case 'updateDay':
                json_response(['success' => true, 'data' => update_day($body['id'], $body['data'] ?? [])]);
            case 'deleteDay':
                delete_day($body['id']);
                json_response(['success' => true, 'data' => null]);
            case 'updateWindow':
                json_response(['success' => true, 'data' => update_window($body['id'], $body['data'] ?? [])]);
            case 'createWindow':
                json_response(['success' => true, 'data' => create_window($body['dayId'], $body['region'])]);
            case 'deleteWindow':
                delete_window($body['id']);
                json_response(['success' => true, 'data' => null]);
            case 'toggleNoMultiview':
                json_response(['success' => true, 'data' => toggle_no_multiview($body['id'])]);
            case 'updateBox':
                json_response(['success' => true, 'data' => update_box($body['id'], $body['data'] ?? [])]);
            case 'createBox':
                json_response(['success' => true, 'data' => create_box($body['windowId'])]);
            case 'deleteBox':
                delete_box($body['id']);
                json_response(['success' => true, 'data' => null]);
            default:
                json_error('Unknown action: ' . $action, 404);
        }
    } catch (Throwable $e) {
        json_error($e->getMessage(), 500);
    }
}

<?php
header('Content-Type: application/json; charset=utf-8');

$configPath = __DIR__ . '/config.airtable.php';
if (!is_file($configPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'Missing config.airtable.php. Copy config.airtable.example.php and set airtable_token.']);
    exit;
}
$config = require $configPath;
$token = $config['airtable_token'] ?? getenv('AIRTABLE_TOKEN') ?: '';
if ($token === '' || $token === 'YOUR_AIRTABLE_PERSONAL_ACCESS_TOKEN') {
    http_response_code(500);
    echo json_encode(['error' => 'Airtable token not configured.']);
    exit;
}

$curl = curl_init();

curl_setopt_array($curl, array(
  CURLOPT_URL => 'https://api.airtable.com/v0/app22ir1QUYaPAvnw/tbl8H55b0D8yikn6c',
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_ENCODING => '',
  CURLOPT_MAXREDIRS => 10,
  CURLOPT_TIMEOUT => 0,
  CURLOPT_FOLLOWLOCATION => true,
  CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
  CURLOPT_CUSTOMREQUEST => 'PATCH',
  CURLOPT_POSTFIELDS => file_get_contents('php://input'),
  CURLOPT_HTTPHEADER => array(
    'Content-Type: application/json',
    'Authorization: Bearer ' . $token,
    'Cookie: brw=brwqkV5Pa8gIudOsy; AWSALB=Tl14cBrWgDevMcmpf7Ii2ORomWr7aMQSeWfkOT+jXAvb5IFijIlhwlVKaEOyyfFw8ol5z+zXL5mUxkdlP+lKerpncDTuuJjHwZG4MGIiBq4gfVFBOHePCi377LGv; AWSALBCORS=Tl14cBrWgDevMcmpf7Ii2ORomWr7aMQSeWfkOT+jXAvb5IFijIlhwlVKaEOyyfFw8ol5z+zXL5mUxkdlP+lKerpncDTuuJjHwZG4MGIiBq4gfVFBOHePCi377LGv'
  ),
));
$response = curl_exec($curl);

curl_close($curl);
echo json_encode($response);

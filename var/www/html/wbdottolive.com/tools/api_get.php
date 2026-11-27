<?php
$records = [];

$configPath = __DIR__ . '/config.airtable.php';
if (!is_file($configPath)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Missing config.airtable.php. Copy config.airtable.example.php and set airtable_token.']);
    exit;
}
$config = require $configPath;
$token = $config['airtable_token'] ?? getenv('AIRTABLE_TOKEN') ?: '';
if ($token === '' || $token === 'YOUR_AIRTABLE_PERSONAL_ACCESS_TOKEN') {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Airtable token not configured.']);
    exit;
}

function get_event_types() {
        global $token;
        $event_types = [];
        $curl = curl_init();
        curl_setopt_array($curl, array(
          CURLOPT_URL => 'https://api.airtable.com/v0/app22ir1QUYaPAvnw/tbl7Jo3h1nDkz1cIO',
          CURLOPT_RETURNTRANSFER => true,
          CURLOPT_ENCODING => '',
          CURLOPT_MAXREDIRS => 10,
          CURLOPT_TIMEOUT => 0,
          CURLOPT_FOLLOWLOCATION => true,
          CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
          CURLOPT_CUSTOMREQUEST => 'GET',
          CURLOPT_HTTPHEADER => array(
                'Authorization: Bearer ' . $token,
                'Cookie: brw=brwqkV5Pa8gIudOsy; brwConsent=opt-in; AWSALB=Tl14cBrWgDevMcmpf7Ii2ORomWr7aMQSeWfkOT+jXAvb5IFijIlhwlVKaEOyyfFw8ol5z+zXL5mUxkdlP+lKerpncDTuuJjHwZG4MGIiBq4gfVFBOHePCi377LGv; AWSALBCORS=Tl14cBrWgDevMcmpf7Ii2ORomWr7aMQSeWfkOT+jXAvb5IFijIlhwlVKaEOyyfFw8ol5z+zXL5mUxkdlP+lKerpncDTuuJjHwZG4MGIiBq4gfVFBOHePCi377LGv'
          ),
        ));

        $response = curl_exec($curl);
        $json = json_decode($response, true);
        foreach($json["records"] as $record) {
                $event_types[] = '{Type of Event}="' . $record["fields"]["Type of Event"] . '"';
        }
        return implode(",", $event_types);
}


function get_rows($offset="") {
        global $records, $token;
        $curl = curl_init();
        $filter = urlencode('AND(REGEX_MATCH({Status},"Future"),{Event Status}="Confirmado",OR(' . get_event_types() . '))');
        $sort = urlencode("RM | Main Event Start | UTC");
        
        // 👇 ACTUALIZADO: Cambiado de "Title ENG" a "ENG TITLE"
        $fields = 'fields[]=' . urlencode("ENG TITLE") . '&';
        
        $fields .= 'fields[]=' . urlencode("Type of Event") . '&';
        $fields .= 'fields[]=' . urlencode("Description LIVE | SPA") . '&';
        $fields .= 'fields[]=' . urlencode("Description LIVE | POR") . '&';
        $fields .= 'fields[]=' . urlencode("Description LIVE | ENG") . '&';
        $fields .= 'fields[]=' . urlencode("Description VOD | SPA") . '&';
        $fields .= 'fields[]=' . urlencode("Description VOD | POR") . '&';
        $fields .= 'fields[]=' . urlencode("Description VOD | ENG") . '&';
        $fields .= 'fields[]=' . urlencode("ET FINAL | ACTUAL START TIME");

        curl_setopt_array($curl, array(
          CURLOPT_URL => 'https://api.airtable.com/v0/app22ir1QUYaPAvnw/tbl8H55b0D8yikn6c?filterByFormula=' . $filter . '&' . $fields . '&sort[0][field]=' . $sort . '&sort[0][direction]=asc' . $offset,
          CURLOPT_RETURNTRANSFER => true,
          CURLOPT_ENCODING => '',
          CURLOPT_MAXREDIRS => 10,
          CURLOPT_TIMEOUT => 0,
          CURLOPT_FOLLOWLOCATION => true,
          CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
          CURLOPT_CUSTOMREQUEST => 'GET',
          CURLOPT_HTTPHEADER => array(
                'Authorization: Bearer ' . $token,
                'Cookie: brw=brwqkV5Pa8gIudOsy; brwConsent=opt-in; AWSALB=Tl14cBrWgDevMcmpf7Ii2ORomWr7aMQSeWfkOT+jXAvb5IFijIlhwlVKaEOyyfFw8ol5z+zXL5mUxkdlP+lKerpncDTuuJjHwZG4MGIiBq4gfVFBOHePCi377LGv; AWSALBCORS=Tl14cBrWgDevMcmpf7Ii2ORomWr7aMQSeWfkOT+jXAvb5IFijIlhwlVKaEOyyfFw8ol5z+zXL5mUxkdlP+lKerpncDTuuJjHwZG4MGIiBq4gfVFBOHePCi377LGv'
          ),
        ));

        $response = curl_exec($curl);
        $json = json_decode($response, true);
        foreach($json["records"] as $record) {
                array_push($records, $record);
        }
        if (isset($json["offset"]) && gettype($json["offset"]) == "string" && $json["offset"] != "") {
                get_rows("&offset=" . $json["offset"]);
        } else {
                echo json_encode(["records"=>$records]);
        }
        curl_close($curl);
}

get_rows();

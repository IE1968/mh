<?php
/**
 * Maschinenhandel M. Ercetin: Versand der Formulare "Anfrage" und "Ankauf" per E-Mail.
 * Keine Datenbank, keine Speicherung der Anfragen auf dem Server.
 * Voraussetzung: PHP 8.0 oder neuer, mail() beim Hoster aktiv, Postfach info@mh-me.de vorhanden.
 * Nach dem Hochladen einmal beide Formulare mit echten Testdaten absenden.
 */
declare(strict_types=1);

const EMPFAENGER = 'info@mh-me.de';
const ABSENDER   = 'info@mh-me.de';            // muss eine Adresse der eigenen Domain sein
const HOSTS      = ['mh-me.de', 'www.mh-me.de'];
const WARTEZEIT  = 20;                          // Sekunden zwischen zwei Anfragen je Anschluss

ini_set('display_errors', '0');
$json = strpos((string)($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false;

function antwort(bool $ok, string $grund, int $code): void {
    global $json;
    header('Cache-Control: no-store');
    if ($json) {
        http_response_code($code);
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['ok' => $ok, 'grund' => $grund]);
    } else {
        header('Location: ' . ($ok ? 'danke.html' : 'fehler.html'), true, 303);
    }
    exit;
}
function kuerzen(string $wert, int $max): string {
    return function_exists('mb_substr') ? mb_substr($wert, 0, $max, 'UTF-8') : substr($wert, 0, $max * 2);
}
function feld(string $name, int $max, bool $mehrzeilig = false): string {
    $wert = $_POST[$name] ?? '';
    if (!is_string($wert)) { return ''; }
    $wert = trim(str_replace(["\0", "\r"], '', $wert));
    if (!$mehrzeilig) { $wert = str_replace("\n", ' ', $wert); }
    return kuerzen($wert, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    antwort(false, 'methode', 405);
}
$herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''));
if (!in_array((string)parse_url($herkunft, PHP_URL_HOST), HOSTS, true)) {
    antwort(false, 'herkunft', 403);
}
if (feld('website', 200) !== '') {              // unsichtbares Feld: nur Programme füllen es aus
    antwort(true, 'ok', 200);
}

$art = feld('formular', 20) === 'ankauf' ? 'ankauf' : 'anfrage';
$felder = $art === 'ankauf'
    ? ['maschinenart' => 'Maschinenart', 'hersteller' => 'Hersteller', 'typ' => 'Typ', 'baujahr' => 'Baujahr', 'standort' => 'Standort', 'preisvorstellung' => 'Preisvorstellung',
       'name' => 'Name', 'firma' => 'Firma', 'email' => 'E-Mail', 'telefon' => 'Telefon', 'strasse' => 'Straße', 'ort' => 'Ort', 'land' => 'Land', 'branche' => 'Branche']
    : ['maschine' => 'Maschine', 'name' => 'Ansprechpartner', 'firma' => 'Firma', 'email' => 'E-Mail', 'telefon' => 'Telefon',
       'strasse' => 'Straße', 'plz_ort' => 'PLZ und Ort', 'land' => 'Land', 'ustid' => 'USt-IdNr.'];
$pflicht = $art === 'ankauf' ? ['maschinenart', 'hersteller', 'standort', 'name', 'email'] : ['name', 'email', 'land', 'nachricht'];

foreach ($pflicht as $name) {
    if (feld($name, 5000, true) === '') { antwort(false, 'eingaben', 422); }
}
$email = feld('email', 200);
if (filter_var($email, FILTER_VALIDATE_EMAIL) === false || feld('datenschutz', 5) === '') {
    antwort(false, 'eingaben', 422);
}

// Sperrdateien löschen, die älter als ein Tag sind
foreach (glob(sys_get_temp_dir() . '/mhme_*') ?: [] as $alt) {
    if (time() - (int)@filemtime($alt) > 86400) { @unlink($alt); }
}
$sperre = sys_get_temp_dir() . '/mhme_' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . date('Y-m-d'));
if (is_file($sperre) && time() - (int)filemtime($sperre) < WARTEZEIT) {
    antwort(false, 'wartezeit', 429);
}

$text = ($art === 'ankauf' ? 'Ankaufsangebot' : 'Anfrage zu einer Maschine') . " über mh-me.de\n\n";
foreach ($felder as $name => $titel) {
    $wert = feld($name, 300);
    if ($wert !== '') { $text .= $titel . ': ' . $wert . "\n"; }
}
$nachricht = feld('nachricht', 5000, true);
if ($nachricht !== '') { $text .= "\nNachricht:\n" . $nachricht . "\n"; }

$worum = $art === 'ankauf' ? 'Ankauf: ' . feld('maschinenart', 60) . ' ' . feld('hersteller', 60) : 'Anfrage: ' . feld('maschine', 120);
$kopf = [
    'From' => 'Website mh-me.de <' . ABSENDER . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
];
$gesendet = mail(EMPFAENGER, '=?UTF-8?B?' . base64_encode($worum) . '?=', chunk_split(base64_encode($text)), $kopf, '-f' . ABSENDER);
if (!$gesendet) { antwort(false, 'versand', 500); }
@touch($sperre);
antwort(true, 'ok', 200);

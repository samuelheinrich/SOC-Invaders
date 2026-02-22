<?php

declare(strict_types=1);

function socinvaders_config(): array {
  $base = __DIR__;
  $cfgPath = $base . "/config.php";
  if (is_file($cfgPath)) {
    $cfg = require $cfgPath;
  } else {
    $cfg = require $base . "/config.example.php";
  }
  if (!is_array($cfg)) {
    throw new RuntimeException("Invalid config");
  }
  return $cfg;
}

function socinvaders_headers(): void {
  header("Content-Type: application/json; charset=utf-8");
  header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
  header("Pragma: no-cache");

  $cfg = socinvaders_config();
  $origin = $_SERVER["HTTP_ORIGIN"] ?? "";
  if ($origin && isset($cfg["origin_allow"]) && is_array($cfg["origin_allow"]) && in_array($origin, $cfg["origin_allow"], true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
  }
}

function socinvaders_pdo(): PDO {
  $cfg = socinvaders_config();
  $hostRaw = (string)($cfg["db_host"] ?? "");
  $name = (string)($cfg["db_name"] ?? "");
  $user = (string)($cfg["db_user"] ?? "");
  $pass = (string)($cfg["db_pass"] ?? "");

  if ($hostRaw === "" || $name === "" || $user === "") {
    throw new RuntimeException("missing_db_config");
  }
  if ($pass === "") {
    throw new RuntimeException("missing_db_pass");
  }

  // Support "host:port" style (some hosters show "localhost:3306").
  $host = $hostRaw;
  $port = null;
  if (strpos($hostRaw, ":") !== false) {
    $parts = explode(":", $hostRaw, 2);
    $host = $parts[0];
    $port = $parts[1];
  }

  $dsn = "mysql:host={$host};dbname={$name};charset=utf8mb4";
  if ($port !== null && $port !== "") $dsn .= ";port={$port}";
  $pdo = new PDO($dsn, $user, $pass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  return $pdo;
}

function socinvaders_json_input(): array {
  $raw = file_get_contents("php://input");
  if ($raw === false || $raw === "") return [];
  $data = json_decode($raw, true);
  if (!is_array($data)) return [];
  return $data;
}

function socinvaders_respond(int $status, array $payload): void {
  http_response_code($status);
  echo json_encode($payload, JSON_UNESCAPED_SLASHES);
  exit;
}

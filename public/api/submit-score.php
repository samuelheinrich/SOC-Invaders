<?php

declare(strict_types=1);

require __DIR__ . "/bootstrap.php";

socinvaders_headers();

if (($_SERVER["REQUEST_METHOD"] ?? "") === "OPTIONS") {
  header("Access-Control-Allow-Methods: POST, OPTIONS");
  header("Access-Control-Allow-Headers: Content-Type");
  socinvaders_respond(204, ["ok" => true]);
}

if (($_SERVER["REQUEST_METHOD"] ?? "") !== "POST") {
  socinvaders_respond(405, ["ok" => false, "error" => "method_not_allowed"]);
}

$cfg = socinvaders_config();
$in = socinvaders_json_input();

$name = (string)($in["name"] ?? "ANON");
$name = trim($name);
if ($name === "") $name = "ANON";
$maxName = (int)($cfg["max_name_len"] ?? 20);
if ($maxName < 3 || $maxName > 32) $maxName = 20;
// Allow only letters, numbers and spaces (avoid XSS / weird payloads). Keep ASCII-only.
$name = preg_replace('/[^A-Za-z0-9 ]/', '', $name);
$name = preg_replace('/\\s+/', ' ', $name);
$name = trim($name);
if ($name === "") $name = "ANON";
if (strlen($name) > $maxName) $name = substr($name, 0, $maxName);
if ($name === "") $name = "ANON";

$score = (int)($in["score"] ?? -1);
$wave = (int)($in["wave"] ?? 1);
$dept = (string)($in["department"] ?? "");

if ($score < 0 || $score > 20000000) socinvaders_respond(400, ["ok" => false, "error" => "bad_score"]);
if ($wave < 1 || $wave > 999) socinvaders_respond(400, ["ok" => false, "error" => "bad_wave"]);
if (!in_array($dept, ["security", "network", "it"], true)) socinvaders_respond(400, ["ok" => false, "error" => "bad_department"]);

try {
  $pdo = socinvaders_pdo();
  $stmt = $pdo->prepare("INSERT INTO highscores (name, score, department, wave) VALUES (:name, :score, :department, :wave)");
  $stmt->execute([
    ":name" => $name,
    ":score" => $score,
    ":department" => $dept,
    ":wave" => $wave,
  ]);
  socinvaders_respond(200, ["ok" => true]);
} catch (Throwable $e) {
  error_log("socinvaders submit-score error: " . $e->getMessage());
  if ($e instanceof RuntimeException) {
    socinvaders_respond(500, ["ok" => false, "error" => $e->getMessage()]);
  }
  if ($e instanceof PDOException) {
    // Missing table (migration not executed).
    if (($e->getCode() ?? "") === "42S02") {
      socinvaders_respond(500, ["ok" => false, "error" => "missing_table"]);
    }
  }
  socinvaders_respond(500, ["ok" => false, "error" => "server_error"]);
}

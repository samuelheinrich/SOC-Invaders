<?php

declare(strict_types=1);

require __DIR__ . "/bootstrap.php";

socinvaders_headers();

if (($_SERVER["REQUEST_METHOD"] ?? "") === "OPTIONS") {
  header("Access-Control-Allow-Methods: GET, OPTIONS");
  header("Access-Control-Allow-Headers: Content-Type");
  socinvaders_respond(204, ["ok" => true]);
}

if (($_SERVER["REQUEST_METHOD"] ?? "") !== "GET") {
  socinvaders_respond(405, ["ok" => false, "error" => "method_not_allowed"]);
}

$limit = (int)($_GET["limit"] ?? 10);
if ($limit < 1) $limit = 10;
if ($limit > 50) $limit = 50;

$dept = (string)($_GET["department"] ?? "");
$hasDept = in_array($dept, ["security", "network", "it"], true);

try {
  $pdo = socinvaders_pdo();
  if ($hasDept) {
    $stmt = $pdo->prepare("SELECT name, score, department, wave, created_at FROM highscores WHERE department = :d ORDER BY score DESC, created_at DESC LIMIT {$limit}");
    $stmt->execute([":d" => $dept]);
  } else {
    $stmt = $pdo->query("SELECT name, score, department, wave, created_at FROM highscores ORDER BY score DESC, created_at DESC LIMIT {$limit}");
  }
  $rows = $stmt->fetchAll();
  socinvaders_respond(200, ["ok" => true, "rows" => $rows]);
} catch (Throwable $e) {
  error_log("socinvaders leaderboard error: " . $e->getMessage());
  if ($e instanceof RuntimeException) {
    socinvaders_respond(500, ["ok" => false, "error" => $e->getMessage()]);
  }
  if ($e instanceof PDOException) {
    if (($e->getCode() ?? "") === "42S02") {
      socinvaders_respond(500, ["ok" => false, "error" => "missing_table"]);
    }
  }
  socinvaders_respond(500, ["ok" => false, "error" => "server_error"]);
}

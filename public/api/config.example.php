<?php
// Copy to config.php and fill in your DB credentials.
// Tip (Apache): you can also set env vars with SetEnv, but config.php is simplest on shared hosting.

return [
  "db_host" => "localhost",
  "db_name" => "netzspei_socinvader",
  "db_user" => "netzspei_socinva",
  "db_pass" => "",
  "max_name_len" => 20,
  "origin_allow" => [
    // dev
    "http://localhost:5173",
    // prod
    "https://soc-invaders.ch",
    "http://soc-invaders.ch",
  ],
];

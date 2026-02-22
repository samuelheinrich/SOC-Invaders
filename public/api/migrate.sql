CREATE TABLE IF NOT EXISTS highscores (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  name VARCHAR(20) NOT NULL DEFAULT 'ANON',
  score INT UNSIGNED NOT NULL,
  department ENUM('security','network','it') NOT NULL,
  wave INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_score (score),
  KEY idx_created_at (created_at),
  KEY idx_dept_score (department, score)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

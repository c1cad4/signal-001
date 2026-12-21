CREATE TABLE IF NOT EXISTS daily_signal (
 player TEXT NOT NULL CHECK(length(player)=64),
 day TEXT NOT NULL CHECK(length(day)=10),
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 1 AND 8),
 solved INTEGER NOT NULL CHECK(solved IN (0,1)),
 PRIMARY KEY (player, day)
);
CREATE INDEX IF NOT EXISTS daily_signal_season ON daily_signal(day, solved, player);

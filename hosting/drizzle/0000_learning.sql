CREATE TABLE study_books (
  owner TEXT NOT NULL,
  nickname TEXT NOT NULL,
  content TEXT NOT NULL,
  PRIMARY KEY (owner, nickname)
);

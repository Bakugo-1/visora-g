INSERT INTO "Role" ("id", "name", "description")
VALUES
  ('db4c6329-c2e9-4c50-a66a-b21b0e462a18', 'STUDENT', 'Student account'),
  ('2547bf4a-53a0-4790-bf95-c3975c9b9e36', 'MODERATOR', 'Community moderator'),
  ('62b0e6f4-e8cd-4ce0-a098-f957d5fa4a2e', 'CONTENT_ADMIN', 'Learning content administrator'),
  ('75eb0046-938f-49ac-b234-e09ce2746219', 'SUPER_ADMIN', 'System super administrator')
ON CONFLICT ("name") DO NOTHING;
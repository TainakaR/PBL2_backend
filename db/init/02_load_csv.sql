COPY phrases (id, category, pattern)
FROM '/csv/phrases_kari.csv'
WITH (FORMAT csv, HEADER TRUE, NULL 'NULL', ENCODING 'UTF8');

COPY grammars (code, name, category, pattern)
FROM '/csv/grammars.csv'
WITH (FORMAT csv, HEADER TRUE, NULL 'NULL', ENCODING 'UTF8');
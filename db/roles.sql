-- Runs once as superuser on an empty cluster. Neither role skips row-level security:
-- catalog_owner owns the tables and runs the migrations, catalog_app serves the requests.
\getenv owner_password OWNER_PASSWORD
\getenv app_password APP_PASSWORD

CREATE ROLE catalog_owner LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD :'owner_password';
CREATE ROLE catalog_app LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD :'app_password';

-- Under row-level security PostgreSQL uses an index only with operators that cannot leak a hidden
-- row. ILIKE does not count as one, because an error in the pattern could give something away. The
-- app escapes every pattern (lib/parts.ts), so its search never causes that error.
-- The mark counts for every caller. That opens nothing new: whoever can send SQL of their own as
-- catalog_app can also set app.role. A dump does not carry the mark, set it again after a restore.
-- In template1, so that the test database gets it as well.
\connect template1
ALTER FUNCTION texticlike(text, text) LEAKPROOF;

\connect postgres
CREATE DATABASE catalog OWNER catalog_owner;

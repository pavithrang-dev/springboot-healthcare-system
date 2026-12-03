-- V2's admin hash did not match "admin123"; V2 can't be edited (Flyway checksum), so fix forward.
-- DEMO CREDENTIALS ONLY — remove/rotate before any real deployment.
--   admin / admin123   |   doctor / doctor123   |   reception / reception123

UPDATE users
SET password = '$2a$10$CetivsLQXUu86.iHlph32.7xM10kZ/DjKcRpevvE.bLd6D9lDPXl2'
WHERE username = 'admin';

INSERT INTO users (username, password, role) VALUES
    ('doctor',    '$2a$10$L9T1nr6N3cxNWJ0jtcbQZu9n1XrWzCc/0Q.iI4eWyIBOY7PApWSby', 'DOCTOR'),
    ('reception', '$2a$10$RPIlcStYqBYVm53BA/sSV.mzMufhqwAcShz3PlrnQxlWduU7Q3xWy', 'RECEPTIONIST')
ON CONFLICT (username) DO NOTHING;

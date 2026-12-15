-- ============================================================
-- IT Support Ticket SLA Analysis — table setup (PostgreSQL)
-- Load data/clean/tickets_clean.csv (created by the notebook).
-- ============================================================

DROP TABLE IF EXISTS tickets;

CREATE TABLE tickets (
    ticket_id                   INTEGER PRIMARY KEY,
    status                      VARCHAR(15) NOT NULL,   -- Open / In progress / Resolved / Closed
    priority                    VARCHAR(10) NOT NULL,   -- Low / Medium / High
    channel                     VARCHAR(10) NOT NULL,   -- Email / Chat / Phone
    topic                       VARCHAR(30) NOT NULL,
    agent_group                 VARCHAR(20) NOT NULL,   -- 1st line support / 2nd line support
    agent                       VARCHAR(30) NOT NULL,
    product_group               VARCHAR(40),
    country                     VARCHAR(30),
    created_at                  TIMESTAMP NOT NULL,
    fr_due                      TIMESTAMP NOT NULL,     -- first-response deadline
    res_due                     TIMESTAMP NOT NULL,     -- resolution deadline
    first_response_at           TIMESTAMP,
    resolved_at                 TIMESTAMP,              -- NULL = never resolved
    closed_at                   TIMESTAMP,
    agent_interactions          SMALLINT,               -- NULL where the source had the placeholder 60
    survey_score                SMALLINT,               -- 1-5, closed tickets only
    fr_target_min               SMALLINT NOT NULL,      -- 2 or 60 minutes (set by channel)
    res_target_h                SMALLINT NOT NULL,      -- 24 or 48 hours (set by channel)
    fr_minutes                  NUMERIC(10,2),          -- NULL if no response or impossible (negative) time
    res_hours                   NUMERIC(10,3),
    flag_fr_before_created      SMALLINT NOT NULL,
    flag_resolved_before_fr     SMALLINT NOT NULL,
    flag_closed_before_resolved SMALLINT NOT NULL,
    flag_interactions_60        SMALLINT NOT NULL,
    fr_breach                   SMALLINT,               -- 1 = first response late, NULL = can't be measured
    is_resolved                 SMALLINT NOT NULL,
    res_breach                  SMALLINT,               -- 1 = resolved late, NULL = not resolved
    open_overdue                SMALLINT NOT NULL,      -- 1 = unresolved and past its deadline
    open_age_days               NUMERIC(6,1),
    created_month               CHAR(7) NOT NULL,       -- 'YYYY-MM'
    created_weekday             VARCHAR(10) NOT NULL,
    created_hour                SMALLINT NOT NULL
);

-- ---------- Load (psql, from the project folder) ----------
-- \copy tickets FROM 'data/clean/tickets_clean.csv' WITH (FORMAT csv, HEADER true);

-- ---------- Check ----------
-- SELECT COUNT(*) FROM tickets;   -- expected: 2,330

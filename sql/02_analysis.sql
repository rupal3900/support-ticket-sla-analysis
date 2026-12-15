-- ============================================================
-- IT Support Ticket SLA Analysis — 10 business questions + 3 bonus (PostgreSQL)
-- Table: tickets (see 01_create_table.sql). 2,330 tickets created in 2023.
-- fr_breach / res_breach are recalculated from timestamps (NULL when they can't be measured),
-- so AVG() gives breach rates over measurable tickets only.
-- ============================================================

-- ------------------------------------------------------------
-- Q1: Headline KPIs: SLA breach rates, resolution time, backlog and survey score.
-- ------------------------------------------------------------
SELECT
    COUNT(*)                                                     AS tickets,
    ROUND(100.0 * AVG(fr_breach), 1)                             AS first_response_breach_pct,
    ROUND(100.0 * AVG(res_breach), 1)                            AS resolution_breach_pct,      -- AVG skips unresolved (NULL)
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY res_hours)::NUMERIC, 1) AS median_resolution_h,
    COUNT(*) FILTER (WHERE is_resolved = 0)                      AS never_resolved,
    ROUND(100.0 * AVG(1 - is_resolved), 1)                       AS never_resolved_pct,
    ROUND(AVG(survey_score), 2)                                  AS avg_survey_score
FROM tickets;
-- Finding: 12.1% of first responses and 19.1% of resolved tickets miss their SLA. Median resolution
--          21.9 hours. 418 tickets (17.9%) were never resolved. Average survey score 3.51 / 5.

-- ------------------------------------------------------------
-- Q2: How are SLA targets set? Targets by channel and priority.
-- ------------------------------------------------------------
SELECT
    channel,
    priority,
    COUNT(*)                             AS tickets,
    STRING_AGG(DISTINCT fr_target_min::TEXT || ' min', ', ') AS first_response_target,
    STRING_AGG(DISTINCT res_target_h::TEXT  || ' h',   ', ') AS resolution_target
FROM tickets
GROUP BY channel, priority
ORDER BY channel, CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END;
-- Finding: Targets depend only on channel (chat 2 min / 24 h, phone 2 min / 48 h, email 60 min / 48 h).
--          Priority changes nothing: High-priority tickets get the same deadlines as Low.

-- ------------------------------------------------------------
-- Q3: First-response performance by channel (median and 90th percentile).
-- ------------------------------------------------------------
SELECT
    channel,
    MIN(fr_target_min)                                                         AS target_min,
    COUNT(fr_breach)                                                           AS measured,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY fr_minutes)::NUMERIC, 2) AS median_min,
    ROUND(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY fr_minutes)::NUMERIC, 1) AS p90_min,
    ROUND(100.0 * AVG(fr_breach), 1)                                           AS breach_pct
FROM tickets
GROUP BY channel
ORDER BY breach_pct DESC;
-- Finding: Phone misses its 2-minute target 24.2% of the time, chat 15.5%, email only 7.3%.
--          The median response is fine (about 1.2 min); the problem is the slow tail (p90 3.6-4 min).

-- ------------------------------------------------------------
-- Q4: Are high-priority tickets resolved faster?
-- ------------------------------------------------------------
SELECT
    priority,
    COUNT(*)                                                                  AS resolved,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY res_hours)::NUMERIC, 1) AS median_h,
    ROUND(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY res_hours)::NUMERIC, 1) AS p90_h,
    ROUND(100.0 * AVG(res_breach), 1)                                         AS breach_pct
FROM tickets
WHERE is_resolved = 1
GROUP BY priority
ORDER BY CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END;
-- Finding: No. Median resolution is 22.7 h for High, 21.9 h for Medium and 21.6 h for Low.
--          Breach rates are also similar (17.0%, 21.6%, 18.4%).

-- ------------------------------------------------------------
-- Q5: Monthly resolution breach rate with a 3-month rolling average and change vs January.
-- ------------------------------------------------------------
WITH monthly AS (
    SELECT created_month,
           COUNT(*)                          AS created,
           COUNT(res_breach)                 AS resolved,
           100.0 * AVG(res_breach)           AS breach_pct
    FROM tickets
    GROUP BY created_month
)
SELECT
    created_month,
    created,
    resolved,
    ROUND(breach_pct, 1)                                                                       AS breach_pct,
    ROUND(AVG(breach_pct) OVER (ORDER BY created_month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS rolling_3m_pct,
    ROUND(breach_pct / FIRST_VALUE(breach_pct) OVER (ORDER BY created_month), 1)               AS times_january
FROM monthly
ORDER BY created_month;
-- Finding: Breaches rose from 8.6% (Jan) to about 28% (Oct-Dec), 3.3 times January, while tickets
--          created per month stayed flat (159-224). Something changed in the team, not the workload.

-- ------------------------------------------------------------
-- Q6: Agent leaderboard: breach %, median time, unresolved tickets, survey and rank.
-- ------------------------------------------------------------
SELECT
    agent,
    agent_group,
    COUNT(*) FILTER (WHERE is_resolved = 1)                                   AS resolved,
    ROUND(100.0 * AVG(res_breach), 1)                                         AS breach_pct,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY res_hours)::NUMERIC, 1) AS median_h,
    COUNT(*) FILTER (WHERE is_resolved = 0)                                   AS never_resolved,
    ROUND(AVG(survey_score), 2)                                               AS avg_survey,
    RANK() OVER (ORDER BY AVG(res_breach))                                    AS rank_lowest_breach
FROM tickets
GROUP BY agent, agent_group
ORDER BY rank_lowest_breach;
-- Finding: Agents range from 12.9% to 21.6%, but the chi-square test in the notebook shows the
--          differences aren't significant (p = 0.30). Every agent has 22-74 tickets never resolved.

-- ------------------------------------------------------------
-- Q7: Resolution breach % by topic and channel (FILTER pivot).
-- ------------------------------------------------------------
SELECT
    topic,
    COUNT(res_breach)                                                      AS resolved,
    ROUND(100.0 * AVG(res_breach) FILTER (WHERE channel = 'Chat'), 1)      AS chat_pct,
    ROUND(100.0 * AVG(res_breach) FILTER (WHERE channel = 'Email'), 1)     AS email_pct,
    ROUND(100.0 * AVG(res_breach) FILTER (WHERE channel = 'Phone'), 1)     AS phone_pct,
    ROUND(100.0 * AVG(res_breach), 1)                                      AS all_pct
FROM tickets
GROUP BY topic
ORDER BY all_pct DESC;
-- Finding: Pricing and licensing via chat or phone (about 29%) and training requests by email (32%)
--          are the weakest spots, but overall topic differences aren't significant (p = 0.47).

-- ------------------------------------------------------------
-- Q8: How old is the unresolved backlog?
-- ------------------------------------------------------------
SELECT
    CASE
        WHEN open_age_days <=  30 THEN '1. 0-30 days'
        WHEN open_age_days <=  90 THEN '2. 31-90 days'
        WHEN open_age_days <= 180 THEN '3. 91-180 days'
        ELSE                           '4. over 180 days'
    END                                               AS age_bucket,
    COUNT(*)                                          AS open_tickets,
    COUNT(*) FILTER (WHERE priority = 'High')         AS high_priority,
    ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS share_pct
FROM tickets
WHERE is_resolved = 0
GROUP BY 1
ORDER BY 1;
-- Finding: 58% of the 418 never-resolved tickets are over 180 days old, and 68 of them are High priority.
--          These tickets have effectively been abandoned.

-- ------------------------------------------------------------
-- Q9: Do SLA breaches lower survey scores? (closed tickets)
-- ------------------------------------------------------------
SELECT
    CASE res_breach WHEN 1 THEN 'Breached' ELSE 'Within SLA' END       AS resolution_sla,
    COUNT(*)                                                           AS surveyed,
    ROUND(AVG(survey_score), 2)                                        AS avg_score,
    ROUND(100.0 * AVG(CASE WHEN survey_score >= 4 THEN 1 ELSE 0 END), 1) AS pct_satisfied_4_5,
    ROUND(100.0 * AVG(CASE WHEN survey_score <= 2 THEN 1 ELSE 0 END), 1) AS pct_unhappy_1_2
FROM tickets
WHERE survey_score IS NOT NULL
GROUP BY 1;
-- Finding: No. Breached tickets average 3.60 vs 3.49 within SLA, with a similar share of 4-5 scores
--          (57.3% vs 56.5%). Mann-Whitney p = 0.34 in the notebook.

-- ------------------------------------------------------------
-- Q10: Data quality issues found and flagged.
-- ------------------------------------------------------------
SELECT 'First response before ticket created' AS issue, SUM(flag_fr_before_created)      AS tickets FROM tickets
UNION ALL SELECT 'Resolved before first response',       SUM(flag_resolved_before_fr)     FROM tickets
UNION ALL SELECT 'Closed before resolved',               SUM(flag_closed_before_resolved) FROM tickets
UNION ALL SELECT 'Agent interactions placeholder (60)',   SUM(flag_interactions_60)        FROM tickets
UNION ALL SELECT 'No first response recorded',            COUNT(*) FILTER (WHERE first_response_at IS NULL) FROM tickets
ORDER BY tickets DESC;
-- Finding: 45 placeholder '60' interactions, 42 closed before resolved, 18 resolved before the first
--          response, 18 with no first response and 2 first responses before the ticket existed.

-- ------------------------------------------------------------
-- B1: Bonus: the 10 oldest never-resolved tickets (an action list for the team lead).
-- ------------------------------------------------------------
SELECT
    ticket_id, priority, channel, topic, agent, created_at::DATE AS created, open_age_days,
    ROW_NUMBER() OVER (ORDER BY open_age_days DESC) AS oldest_rank
FROM tickets
WHERE is_resolved = 0
ORDER BY open_age_days DESC
LIMIT 10;
-- Finding: The oldest tickets are about a year old, including High-priority ones (e.g. ticket 1013).

-- ------------------------------------------------------------
-- B2: Bonus: agent rank within their support line, and gap vs the line average.
-- ------------------------------------------------------------
SELECT
    agent_group,
    agent,
    ROUND(100.0 * AVG(res_breach), 1)                                             AS breach_pct,
    DENSE_RANK() OVER (PARTITION BY agent_group ORDER BY AVG(res_breach))         AS rank_in_group,
    ROUND(100.0 * (AVG(res_breach) - AVG(AVG(res_breach)) OVER (PARTITION BY agent_group)), 1) AS vs_group_avg_pts
FROM tickets
GROUP BY agent_group, agent
ORDER BY agent_group, rank_in_group;
-- Finding: Sheela Cutten (1st line) and Heather Urry (2nd line) are about 4 points better than their line average.

-- ------------------------------------------------------------
-- B3: Bonus: SLA breach by weekday.
-- ------------------------------------------------------------
SELECT
    created_weekday,
    COUNT(*)                             AS tickets,
    ROUND(100.0 * AVG(fr_breach), 1)     AS first_response_breach_pct,
    ROUND(100.0 * AVG(res_breach), 1)    AS resolution_breach_pct
FROM tickets
GROUP BY created_weekday
ORDER BY MIN(EXTRACT(ISODOW FROM created_at));
-- Finding: No weekend effect: resolution breaches are 18-21% every day of the week.

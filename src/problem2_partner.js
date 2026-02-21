const pool = require("./db");

/**
 * Returns best partner based on:
 * 1. Same city
 * 2. Lowest active workload
 * 3. Highest rating
 * 4. Lowest partner_id (tie breaker)
 */
async function getBestPartner(city) {
  const [rows] = await pool.query(
    `
    SELECT
        p.id,
        p.rating,
        COUNT(b.id) AS active_jobs
    FROM partners p
    LEFT JOIN bookings b
        ON b.partner_id = p.id
        AND b.status IN ('pending','confirmed')
    WHERE p.city = ?
      AND p.is_active = TRUE
    GROUP BY p.id
    ORDER BY
        active_jobs ASC,
        p.rating DESC,
        p.id ASC
    LIMIT 1
    `,
    [city]
  );

  return rows.length ? rows[0].id : null;
}

module.exports = { getBestPartner };
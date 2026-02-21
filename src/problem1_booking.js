const express = require("express");
const pool = require("./db");

const app = express();
app.use(express.json());

/**
 * Create booking with full concurrency protection
 */
app.post("/book", async (req, res) => {
  const { partner_id, customer_id, slot_start, slot_end } = req.body;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // LOCK existing bookings for this partner & slot
    const [existing] = await conn.query(
      `SELECT id FROM bookings
       WHERE partner_id = ?
       AND slot_start = ?
       AND status IN ('pending','confirmed')
       FOR UPDATE`,
      [partner_id, slot_start]
    );

    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        message: "Slot already booked"
      });
    }

    // create booking
    const [result] = await conn.query(
      `INSERT INTO bookings
       (partner_id, customer_id, slot_start, slot_end, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [partner_id, customer_id, slot_start, slot_end]
    );

    await conn.commit();

    res.json({
      success: true,
      booking_id: result.insertId
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: "Booking failed" });
  } finally {
    conn.release();
  }
});

app.listen(3000, () => console.log("Server running"));
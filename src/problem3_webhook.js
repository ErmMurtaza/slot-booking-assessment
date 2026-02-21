const express = require("express");
const pool = require("./db");

const app = express();
app.use(express.json());

/**
 * Idempotent webhook handler
 */
app.post("/payment/webhook", async (req, res) => {
  const { gateway_event_id, booking_id, amount, status } = req.body;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // check duplicate event
    const [existing] = await conn.query(
      `SELECT id FROM webhook_events
       WHERE gateway_event_id = ?
       FOR UPDATE`,
      [gateway_event_id]
    );

    if (existing.length > 0) {
      await conn.rollback();
      return res.json({ message: "Event already processed" });
    }

    // store webhook event
    await conn.query(
      `INSERT INTO webhook_events (gateway_event_id, payload, processed)
       VALUES (?, ?, TRUE)`,
      [gateway_event_id, JSON.stringify(req.body)]
    );

    // upsert payment
    await conn.query(
      `INSERT INTO payments
       (booking_id, amount, status, gateway_event_id)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [booking_id, amount, status, gateway_event_id]
    );

    // update booking if payment success
    if (status === "success") {
      await conn.query(
        `UPDATE bookings
         SET status = 'confirmed'
         WHERE id = ?`,
        [booking_id]
      );
    }

    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: "Webhook failed" });
  } finally {
    conn.release();
  }
});

app.listen(3001, () => console.log("Webhook server running"));
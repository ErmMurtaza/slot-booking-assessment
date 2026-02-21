const pool = require("./db");

/**
 * Cancel booking with refund rules
 */
async function cancelBooking(bookingId) {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // lock booking
    const [rows] = await conn.query(
      `SELECT status FROM bookings
       WHERE id = ?
       FOR UPDATE`,
      [bookingId]
    );

    if (!rows.length) throw new Error("Booking not found");

    const bookingStatus = rows[0].status;

    if (bookingStatus === "cancelled") {
      throw new Error("Already cancelled");
    }

    // determine refund %
    let refundPercent = bookingStatus === "pending" ? 100 : 50;

    // get payment
    const [payments] = await conn.query(
      `SELECT id, amount FROM payments
       WHERE booking_id = ?
       AND status = 'success'
       FOR UPDATE`,
      [bookingId]
    );

    if (payments.length) {
      const refundAmount =
        (payments[0].amount * refundPercent) / 100;

      await conn.query(
        `UPDATE payments
         SET status = 'refunded'
         WHERE id = ?`,
        [payments[0].id]
      );

      console.log("Refund amount:", refundAmount);
    }

    // cancel booking
    await conn.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = ?`,
      [bookingId]
    );

    await conn.commit();
    return { success: true };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { cancelBooking };
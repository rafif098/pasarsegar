const express = require('express');
const payment = require('../services/payment');

const router = express.Router();

// Webhook Midtrans: tanpa login, keasliannya dicek lewat signature
router.post('/notification', async (req, res) => {
  if (!payment.verifySignature(req.body)) {
    return res.status(403).json({ success: false, message: 'Signature tidak valid.' });
  }
  try {
    const result = await payment.applyStatus(req.body);
    if (result === 'amount_mismatch') {
      console.error('Nominal notifikasi tidak cocok:', req.body.order_id);
      return res.status(400).json({ success: false, message: 'Nominal tidak cocok.' });
    }
    return res.json({ success: true, result });
  } catch (err) {
    console.error('Notifikasi pembayaran error:', err);
    return res.status(500).json({ success: false });
  }
});

module.exports = router;

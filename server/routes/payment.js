const express = require('express');

module.exports = (db) => {
  const router = express.Router();

  // Create PayPal order (placeholder - integrate with actual PayPal API)
  router.post('/create-paypal-order', (req, res) => {
    const { request_id, amount = 19 } = req.body;

    if (!request_id) {
      return res.status(400).json({ error: 'Request ID is required' });
    }

    // Verify support request exists
    const supportRequest = db.prepare('SELECT * FROM support_requests WHERE id = ?').get(request_id);
    if (!supportRequest) {
      return res.status(404).json({ error: 'Support request not found' });
    }

    // In production, integrate with PayPal API here
    // For now, create a mock order
    const mockOrderId = `ORDER-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Store payment record
    const result = db.prepare(`
      INSERT INTO payments (request_id, paypal_order_id, amount, status)
      VALUES (?, ?, ?, 'pending')
    `).run(request_id, mockOrderId, amount);

    res.json({
      success: true,
      order_id: mockOrderId,
      amount: amount,
      currency: 'USD',
      // In production, include PayPal approval URL
      approval_url: `https://www.paypal.com/checkoutnow?token=${mockOrderId}`,
      payment_id: result.lastInsertRowid
    });
  });

  // Capture PayPal order (placeholder)
  router.post('/capture-paypal-order', (req, res) => {
    const { order_id } = req.body;

    if (!order_id) {
      return res.status(400).json({ error: 'Order ID is required' });
    }

    // Find payment record
    const payment = db.prepare('SELECT * FROM payments WHERE paypal_order_id = ?').get(order_id);
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // In production, verify with PayPal API and capture payment
    // For now, mark as completed
    db.prepare('UPDATE payments SET status = ? WHERE id = ?').run('completed', payment.id);
    db.prepare("UPDATE support_requests SET payment_status = 'paid' WHERE id = ?").run(payment.request_id);

    res.json({
      success: true,
      message: 'Payment captured successfully',
      payment_id: payment.id
    });
  });

  // Get payment status
  router.get('/status/:payment_id', (req, res) => {
    const { payment_id } = req.params;
    const payment = db.prepare(`
      SELECT p.*, sr.name, sr.email 
      FROM payments p 
      JOIN support_requests sr ON p.request_id = sr.id
      WHERE p.id = ?
    `).get(payment_id);

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({
      id: payment.id,
      status: payment.status,
      amount: payment.amount,
      paypal_order_id: payment.paypal_order_id,
      created_at: payment.created_at
    });
  });

  // Webhook handler for PayPal (placeholder)
  router.post('/paypal-webhook', (req, res) => {
    const event = req.body;
    
    // In production, verify webhook signature from PayPal
    // Process different event types
    if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      const orderId = event.resource.supplementary_data.related_ids.order_id;
      db.prepare('UPDATE payments SET status = ? WHERE paypal_order_id = ?').run('completed', orderId);
    }

    res.json({ success: true });
  });

  return router;
};
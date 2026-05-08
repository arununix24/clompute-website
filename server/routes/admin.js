const express = require('express');
const jwt = require('jsonwebtoken');

module.exports = (db) => {
  const router = express.Router();

  // Middleware to verify admin authentication
  const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'clompute-jwt-secret-2024');
      const session = db.prepare('SELECT * FROM sessions WHERE session_token = ? AND expires_at > datetime("now")').get(token);
      
      if (!session) {
        return res.status(401).json({ error: 'Invalid session' });
      }

      req.user = decoded;
      next();
    } catch (e) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  // Get dashboard statistics
  router.get('/stats', verifyToken, (req, res) => {
    const supportRequests = db.prepare('SELECT COUNT(*) as count FROM support_requests').get().count;
    const pendingRequests = db.prepare("SELECT COUNT(*) as count FROM support_requests WHERE status = 'pending'").get().count;
    const completedRequests = db.prepare("SELECT COUNT(*) as count FROM support_requests WHERE status = 'completed'").get().count;
    const totalRevenue = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed'").get().total;
    const postsCount = db.prepare('SELECT COUNT(*) as count FROM posts').get().count;
    const publishedPosts = db.prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'published'").get().count;

    res.json({
      supportRequests,
      pendingRequests,
      completedRequests,
      totalRevenue,
      postsCount,
      publishedPosts
    });
  });

  // Get all support requests
  router.get('/support-requests', verifyToken, (req, res) => {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM support_requests';
    let countQuery = 'SELECT COUNT(*) as total FROM support_requests';
    const params = [];

    if (status) {
      query += ' WHERE status = ?';
      countQuery += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const requests = db.prepare(query).all(...params);
    const total = db.prepare(countQuery).get(status ? status : []).total;

    res.json({
      requests,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  });

  // Update support request status
  router.patch('/support-requests/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const { status, session_id } = req.body;

    const updateFields = [];
    const params = [];

    if (status) {
      updateFields.push('status = ?');
      params.push(status);
    }
    if (session_id) {
      updateFields.push('session_id = ?');
      params.push(session_id);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(id);
    db.prepare(`UPDATE support_requests SET ${updateFields.join(', ')} WHERE id = ?`).run(...params);

    res.json({ success: true, message: 'Request updated successfully' });
  });

  // Get single support request
  router.get('/support-requests/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const request = db.prepare('SELECT * FROM support_requests WHERE id = ?').get(id);
    
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(request);
  });

  // Get all payments
  router.get('/payments', verifyToken, (req, res) => {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, sr.name, sr.email 
      FROM payments p 
      JOIN support_requests sr ON p.request_id = sr.id
    `;
    let countQuery = 'SELECT COUNT(*) as total FROM payments';
    const params = [];

    if (status) {
      query += ' WHERE p.status = ?';
      countQuery += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const payments = db.prepare(query).all(...params);
    const total = db.prepare(countQuery).get(status ? status : []).total;

    res.json({
      payments,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  });

  // Update payment status
  router.patch('/payments/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    db.prepare('UPDATE payments SET status = ? WHERE id = ?').run(status, id);

    // Update support request payment status if completed
    if (status === 'completed') {
      const payment = db.prepare('SELECT request_id FROM payments WHERE id = ?').get(id);
      if (payment) {
        db.prepare("UPDATE support_requests SET payment_status = 'paid' WHERE id = ?").run(payment.request_id);
      }
    }

    res.json({ success: true, message: 'Payment updated successfully' });
  });

  return router;
};
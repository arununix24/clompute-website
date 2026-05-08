const express = require('express');

module.exports = (db) => {
  const router = express.Router();

  // Submit support request
  router.post('/request', (req, res) => {
    const { name, email, country, issue_description, consent_given } = req.body;

    if (!name || !email || !country || !issue_description) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!consent_given) {
      return res.status(400).json({ error: 'Consent is required to proceed' });
    }

    try {
      const result = db.prepare(`
        INSERT INTO support_requests (name, email, country, issue_description, consent_given)
        VALUES (?, ?, ?, ?, ?)
      `).run(name, email, country, issue_description, consent_given ? 1 : 0);

      res.json({
        success: true,
        message: 'Support request submitted successfully. We will review and contact you shortly.',
        request_id: result.lastInsertRowid
      });
    } catch (error) {
      console.error('Error submitting support request:', error);
      res.status(500).json({ error: 'Failed to submit request' });
    }
  });

  // Get support request by ID (for tracking)
  router.get('/request/:id', (req, res) => {
    const { id } = req.params;
    const request = db.prepare('SELECT * FROM support_requests WHERE id = ?').get(id);
    
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json({
      id: request.id,
      status: request.status,
      payment_status: request.payment_status,
      created_at: request.created_at
    });
  });

  return router;
};
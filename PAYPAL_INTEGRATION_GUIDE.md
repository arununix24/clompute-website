# PayPal Integration Guide for Clompute

This guide will help you integrate real PayPal payments into your Clompute website.

## Current Status

The current implementation uses a **mock PayPal integration** that creates order IDs but doesn't process real payments. To accept actual payments, follow these steps:

## Step 1: Get PayPal API Credentials

1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/)
2. Log in with your PayPal account
3. Go to **Apps & Credentials**
4. Create a new app (or use an existing one)
5. Copy your **Client ID** and **Client Secret**

## Step 2: Install PayPal SDK

In your project directory:

```bash
cd clompute-website
npm install @paypal/checkout-server-sdk
```

## Step 3: Update Environment Variables

Edit your `.env` file:

```env
# PayPal Configuration
PAYPAL_CLIENT_ID=your_actual_client_id_here
PAYPAL_CLIENT_SECRET=your_actual_client_secret_here
PAYPAL_MODE=live  # Change from 'sandbox' to 'live' for production
```

## Step 4: Update Payment Routes

Replace the contents of `server/routes/payment.js` with this PayPal-integrated version:

```javascript
const express = require('express');
const paypal = require('@paypal/checkout-server-sdk');

module.exports = (db) => {
  const router = express.Router();

  // PayPal environment setup
  function getPayPalEnvironment() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    const mode = process.env.PAYPAL_MODE || 'sandbox';
    
    if (mode === 'live') {
      return new paypal.core.LiveEnvironment(clientId, clientSecret);
    } else {
      return new paypal.core.SandboxEnvironment(clientId, clientSecret);
    }
  }

  // Create PayPal order
  router.post('/create-paypal-order', async (req, res) => {
    const { request_id, amount = 19 } = req.body;

    if (!request_id) {
      return res.status(400).json({ error: 'Request ID is required' });
    }

    // Verify support request exists
    const supportRequest = db.prepare('SELECT * FROM support_requests WHERE id = ?').get(request_id);
    if (!supportRequest) {
      return res.status(404).json({ error: 'Support request not found' });
    }

    try {
      const environment = getPayPalEnvironment();
      const client = new paypal.core.PayPalHttpClient(environment);

      const request = new paypal.orders.OrdersCreateRequest();
      request.requestBody({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: 'USD',
            value: amount.toFixed(2)
          },
          description: 'Remote IT Support Session'
        }]
      });

      const response = await client.execute(request);
      const orderId = response.result.id;

      // Store payment record
      const result = db.prepare(`
        INSERT INTO payments (request_id, paypal_order_id, amount, status)
        VALUES (?, ?, ?, 'pending')
      `).run(request_id, orderId, amount);

      res.json({
        success: true,
        order_id: orderId,
        amount: amount,
        currency: 'USD',
        approval_url: response.result.links.find(link => link.rel === 'approve')?.href,
        payment_id: result.lastInsertRowid
      });
    } catch (error) {
      console.error('PayPal API Error:', error);
      res.status(500).json({ error: 'Failed to create PayPal order' });
    }
  });

  // Capture PayPal order
  router.post('/capture-paypal-order', async (req, res) => {
    const { order_id } = req.body;

    if (!order_id) {
      return res.status(400).json({ error: 'Order ID is required' });
    }

    try {
      const environment = getPayPalEnvironment();
      const client = new paypal.core.PayPalHttpClient(environment);

      const request = new paypal.orders.OrdersCaptureRequest(order_id);
      request.requestBody({});

      const response = await client.execute(request);

      if (response.result.status === 'COMPLETED') {
        // Find payment record
        const payment = db.prepare('SELECT * FROM payments WHERE paypal_order_id = ?').get(order_id);
        if (payment) {
          // Update payment status
          db.prepare('UPDATE payments SET status = ? WHERE id = ?').run('completed', payment.id);
          db.prepare("UPDATE support_requests SET payment_status = 'paid' WHERE id = ?").run(payment.request_id);

          res.json({
            success: true,
            message: 'Payment captured successfully',
            payment_id: payment.id,
            status: 'COMPLETED'
          });
        } else {
          res.status(404).json({ error: 'Payment record not found' });
        }
      } else {
        res.status(400).json({ error: 'Payment not completed' });
      }
    } catch (error) {
      console.error('PayPal Capture Error:', error);
      res.status(500).json({ error: 'Failed to capture payment' });
    }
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

  // Webhook handler for PayPal
  router.post('/paypal-webhook', express.raw({type: 'application/json'}), (req, res) => {
    const eventType = req.headers['paypal-transmission-type'];
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    
    // In production, verify webhook signature here
    // For now, process the event
    
    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      const data = JSON.parse(req.body.toString());
      const orderId = data.resource.supplementary_data?.related_ids?.order_id;
      
      if (orderId) {
        db.prepare('UPDATE payments SET status = ? WHERE paypal_order_id = ?').run('completed', orderId);
      }
    }

    res.json({ success: true });
  });

  return router;
};
```

## Step 5: Update Contact Page Payment Flow

The current contact form submits a request but doesn't handle payment. You'll need to:

1. After a support request is submitted, redirect to a payment page
2. Create a payment page that calls the PayPal API
3. Handle the PayPal checkout flow

Example payment page (`public/payment.html`):

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payment - Clompute</title>
    <link rel="stylesheet" href="/css/style.css">
    <script src="https://www.paypal.com/sdk/js?client-id=YOUR_CLIENT_ID&currency=USD"></script>
</head>
<body>
    <header>
        <div class="container">
            <nav>
                <a href="/" class="logo">Clo<span>mpute</span></a>
            </nav>
        </div>
    </header>

    <section class="page-header">
        <div class="container">
            <h1>Complete Your Payment</h1>
            <p>Secure payment for your remote support session</p>
        </div>
    </section>

    <section>
        <div class="container">
            <div class="contact-form">
                <h3 style="text-align: center; margin-bottom: 20px;">Payment Details</h3>
                <div id="paymentInfo" style="text-align: center; margin-bottom: 30px;">
                    <p><strong>Service:</strong> Remote IT Support Session</p>
                    <p><strong>Amount:</strong> $19.00 USD</p>
                </div>
                
                <div id="paypal-button-container"></div>
                
                <div id="paymentStatus" style="margin-top: 20px;"></div>
            </div>
        </div>
    </section>

    <script>
        // Get request ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const requestId = urlParams.get('request_id');

        if (!requestId) {
            document.getElementById('paymentStatus').innerHTML = '<div class="alert alert-error">No request ID found. Please submit a support request first.</div>';
        }

        paypal.Buttons({
            createOrder: function(data, actions) {
                return fetch('/api/payment/create-paypal-order', {
                    method: 'post',
                    headers: {
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        request_id: parseInt(requestId),
                        amount: 19
                    })
                }).then(function(res) {
                    return res.json();
                }).then(function(data) {
                    return data.order_id;
                });
            },
            onApprove: function(data, actions) {
                return fetch('/api/payment/capture-paypal-order', {
                    method: 'post',
                    headers: {
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        order_id: data.orderID
                    })
                }).then(function(res) {
                    return res.json();
                }).then(function(data) {
                    document.getElementById('paymentStatus').innerHTML = `
                        <div class="alert alert-success">
                            <h3>Payment Successful!</h3>
                            <p>Your payment has been processed. We will contact you shortly to schedule your support session.</p>
                        </div>
                    `;
                    document.getElementById('paypal-button-container').style.display = 'none';
                });
            },
            onError: function(err) {
                document.getElementById('paymentStatus').innerHTML = `
                    <div class="alert alert-error">
                        <h3>Payment Error</h3>
                        <p>An error occurred during payment. Please try again.</p>
                    </div>
                `;
            }
        }).render('#paypal-button-container');
    </script>
</body>
</html>
```

## Step 6: Update Contact Form to Redirect to Payment

Modify `public/contact.html` to redirect to the payment page after successful submission:

```javascript
// In the form submission success handler
if (response.ok && result.success) {
    // Redirect to payment page with request ID
    window.location.href = `/payment.html?request_id=${result.request_id}`;
}
```

## Testing

### Sandbox Testing
1. Use sandbox credentials from PayPal Developer Dashboard
2. Use sandbox test accounts for payments
3. Test the full flow: submit request → payment → confirmation

### Live Testing
1. Change `PAYPAL_MODE=sandbox` to `PAYPAL_MODE=live` in `.env`
2. Use live PayPal credentials
3. Test with a small real payment first

## Important Notes

- **Webhooks**: Set up webhooks in PayPal Dashboard for automatic payment status updates
- **Security**: Always verify webhook signatures in production
- **Error Handling**: Add proper error handling and user feedback
- **Refunds**: Implement refund functionality through PayPal API if needed
- **Receipts**: Send email receipts using nodemailer after successful payment

## Need Help?

- [PayPal Developer Documentation](https://developer.paypal.com/docs/)
- [PayPal Checkout Integration Guide](https://developer.paypal.com/docs/checkout/)
- [PayPal Node.js SDK](https://github.com/paypal/Checkout-NodeJS-SDK)

## Current Mock Implementation

The current implementation in `server/routes/payment.js` creates mock orders without processing real payments. This is fine for development and testing, but you'll need to follow the steps above to accept real payments.
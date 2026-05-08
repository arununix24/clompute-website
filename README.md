# Clompute - Independent Cloud & Remote IT Support Website

A professional, high-converting website for Clompute, an independent remote IT support provider.

## Features

- **Professional Design**: Clean, modern blue and white color scheme
- **Responsive**: Works on all devices (desktop, tablet, mobile)
- **SEO Optimized**: Proper meta tags and semantic HTML
- **Admin Panel**: Full-featured admin dashboard
- **Payment Integration**: PayPal API ready (placeholder implementation)
- **Blog/Posts Management**: Create, edit, and publish posts
- **Support Request System**: Customer support request forms
- **GDPR Compliant**: Privacy policy and data protection features

## Pages

1. **Home** - Main landing page with hero section, services overview, and CTAs
2. **Services** - Detailed service offerings (Office 365, Azure, Cloud, etc.)
3. **Pricing** - Transparent pricing with Standard ($19) and Extended ($29) sessions
4. **About Us** - Company information, mission, and values
5. **Contact** - Support request form with consent checkbox
6. **Privacy Policy** - GDPR-compliant privacy policy
7. **Terms of Service** - Complete terms and conditions
8. **Disclaimer** - Independent provider disclaimer and trademark notices
9. **Admin Panel** - Password-protected admin dashboard

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: SQLite (better-sqlite3)
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Security**: Helmet, bcryptjs
- **Frontend**: Vanilla HTML, CSS, JavaScript

## Installation

1. Navigate to the project directory:
   ```bash
   cd clompute-website
   ```

2. Install dependencies (already done):
   ```bash
   npm install
   ```

3. Configure environment variables in `.env`:
   - Update `SESSION_SECRET` and `JWT_SECRET` for production
   - Add PayPal credentials for payment processing
   - Configure SMTP for email notifications

4. Start the server:
   ```bash
   npm start
   ```

5. Access the website:
   - Main website: http://localhost:3000
   - Admin panel: http://localhost:3000/admin.html

## Default Admin Credentials

- **Username**: admin
- **Password**: admin123

**Important**: Change these credentials immediately after first login in a production environment.

## Admin Panel Features

### Dashboard
- Overview statistics (requests, revenue, posts)
- Quick access to all sections

### Support Requests
- View all customer support requests
- Filter by status (pending/completed)
- Update request status
- View detailed request information

### Payments
- View all payment transactions
- Filter by status
- Mark payments as completed
- PayPal order tracking

### Posts/Blog
- Create new posts
- Edit existing posts
- Rich text editor with formatting options
- Upload featured images
- Publish or save as draft
- Delete posts

## Payment Integration

The payment system is set up with a placeholder implementation. To integrate with actual PayPal:

1. Get PayPal API credentials from [PayPal Developer](https://developer.paypal.com/)
2. Update `.env` with your `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`
3. Modify `server/routes/payment.js` to use the PayPal SDK:
   ```javascript
   const paypal = require('@paypal/checkout-server-sdk');
   ```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Admin logout
- `GET /api/auth/verify` - Verify authentication token

### Support
- `POST /api/support/request` - Submit support request
- `GET /api/support/request/:id` - Get request status

### Admin (Requires Authentication)
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/support-requests` - List all requests
- `PATCH /api/admin/support-requests/:id` - Update request
- `GET /api/admin/payments` - List all payments
- `PATCH /api/admin/payments/:id` - Update payment

### Payments
- `POST /api/payment/create-paypal-order` - Create PayPal order
- `POST /api/payment/capture-paypal-order` - Capture payment
- `GET /api/payment/status/:payment_id` - Get payment status

### Posts
- `GET /api/posts` - Get published posts
- `GET /api/posts/:slug` - Get single post
- `POST /api/posts` - Create new post (admin only)
- `PUT /api/posts/:id` - Update post (admin only)
- `DELETE /api/posts/:id` - Delete post (admin only)

## Security Features

- **HTTPS Ready**: Configure SSL in production
- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based auth
- **Helmet.js**: Security headers
- **CORS Protection**: Configured for specific origins
- **Input Validation**: Server-side validation on all forms
- **CSRF Protection**: Session-based protection

## Compliance Notes

- **Independent Provider**: All pages clearly state we are not affiliated with Microsoft, Apple, or Google
- **No Scare Tactics**: Professional, trustworthy content without fear-mongering
- **Transparent Pricing**: Clear pricing displayed on all relevant pages
- **Consent-Based**: Explicit consent required before any remote access
- **GDPR Compliant**: Privacy policy, data deletion rights, cookie notice

## Customization

### Colors
Edit CSS variables in `public/css/style.css`:
```css
:root {
  --primary-color: #0066cc;
  --secondary-color: #00a3e0;
  --accent-color: #00cc66;
}
```

### Content
All page content is in the HTML files in the `public/` directory. Edit directly to customize.

### Pricing
Update pricing in:
- `public/pricing.html` - Display prices
- `server/routes/payment.js` - API pricing

## Support

For technical support or questions about this website, contact:
- Email: support@clompute.com

## License

ISC License - See LICENSE file for details.

---

© 2024 Clompute. All rights reserved.
# Admin Panel Access Guide

## Quick Start

1. **Start the server**:
   ```bash
   cd clompute-website
   npm start
   ```

2. **Access the admin panel**:
   - Open your web browser
   - Go to: `http://localhost:3000/admin.html`

3. **Login with default credentials**:
   - **Username**: `admin`
   - **Password**: `admin123`

## Troubleshooting

If you're having trouble logging in, try these steps:

### 1. Verify Server is Running
Make sure you see this message in your terminal:
```
Clompute website running on http://localhost:3000
Admin panel: http://localhost:3000/admin.html
```

### 2. Check Database
The admin user should be created automatically on first run. To verify:

```bash
cd clompute-website
node -e "const db = require('better-sqlite3')('database.sqlite'); console.log(db.prepare('SELECT username, email FROM users WHERE username = ?').get('admin'));"
```

You should see:
```
{ username: 'admin', email: 'admin@clompute.com' }
```

### 3. Test Login API
Use the test page at: `http://localhost:3000/test-login.html`

Enter:
- Username: `admin`
- Password: `admin123`
- Click "Login"

If you see a success message with a token, the API is working correctly.

### 4. Clear Browser Cache
Sometimes browser cache can cause issues:
- Press `Ctrl + Shift + Delete` (Windows) or `Cmd + Shift + Delete` (Mac)
- Clear cached images and files
- Refresh the admin page

### 5. Check Browser Console
Open browser developer tools (F12) and check the Console for any errors. Common issues:
- CORS errors (shouldn't happen on localhost)
- Network errors (server might not be running)
- JavaScript errors (report these)

### 6. Reset Admin Password
If you've changed the password and forgotten it, you can reset it:

```bash
cd clompute-website
node -e "const db = require('better-sqlite3')('database.sqlite'); const bcrypt = require('bcryptjs'); const hash = bcrypt.hashSync('admin123', 10); db.prepare('UPDATE users SET password = ? WHERE username = ?').run(hash, 'admin'); console.log('Password reset to admin123');"
```

## Alternative Access Methods

### Using curl (Command Line)
Test the login API directly:

**PowerShell**:
```powershell
$body = @{username='admin'; password='admin123'} | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -Body $body -ContentType "application/json"
```

**Bash/Linux**:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Using Postman or Insomnia
1. Create a new POST request to `http://localhost:3000/api/auth/login`
2. Set header: `Content-Type: application/json`
3. Set body (raw JSON):
   ```json
   {
     "username": "admin",
     "password": "admin123"
   }
   ```
4. Click Send

Expected response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@clompute.com"
  }
}
```

## Common Issues and Solutions

### Issue: "Login failed" or "Invalid credentials"
**Solution**: Make sure you're using exactly `admin` and `admin123` (case-sensitive).

### Issue: Page shows but login button does nothing
**Solution**: 
1. Check browser console for JavaScript errors
2. Make sure JavaScript is enabled
3. Try a different browser

### Issue: "Cannot POST /api/auth/login"
**Solution**: Server might not be running. Start it with `npm start`.

### Issue: Database errors
**Solution**: Delete `database.sqlite` and restart the server to recreate it:
```bash
cd clompute-website
del database.sqlite  # Windows
# or
rm database.sqlite   # Mac/Linux
npm start
```

## Security Note

**IMPORTANT**: The default credentials (`admin`/`admin123`) are for development only. In production:

1. Change the admin password immediately
2. Use strong, unique passwords
3. Enable HTTPS
4. Set proper `SESSION_SECRET` and `JWT_SECRET` in `.env`
5. Restrict access to the admin panel

## Next Steps After Login

Once logged in, you'll see the admin dashboard with:
- **Dashboard**: Overview statistics
- **Support Requests**: View and manage customer requests
- **Payments**: Track payments
- **Posts/Blog**: Create and manage blog posts

## Need More Help?

If you're still having trouble, check:
1. The main README.md file
2. Browser console for errors
3. Server terminal for error messages

You can also test the API endpoints directly to isolate the issue.
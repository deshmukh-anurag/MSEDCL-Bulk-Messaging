# Create First Admin User

After signing up with your email, you need to manually promote yourself to admin.

## Method 1: Using Prisma Studio (Recommended)

```bash
cd bulk-messaging
wasp db studio
```

1. Open `User` table
2. Find your user by email
3. Edit the record:
   - Set `role` to `ADMIN`
   - Set `isApproved` to `true`
   - Set `approvedAt` to current date/time
4. Save

## Method 2: Using SQL Query

```bash
cd bulk-messaging
wasp db studio
# Then in the query tab:
```

```sql
UPDATE "User" 
SET 
  role = 'ADMIN', 
  "isApproved" = true, 
  "approvedAt" = NOW()
WHERE email = 'your-email@example.com';
```

Replace `your-email@example.com` with your actual email address.

## Verify Admin Status

After setting yourself as admin, login and visit:
- Dashboard should show "👨‍💼 Admin" badge
- "Admin Panel" button should appear
- `/admin` route should be accessible

## Next Steps

Once you're admin:
1. Go to http://localhost:3000/admin
2. You'll see pending user approvals
3. Approve or reject users as needed

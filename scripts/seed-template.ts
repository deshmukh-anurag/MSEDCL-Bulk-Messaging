/**
 * Script to seed database with a test template
 * Run this after logging in to create your first template
 */

// This is a manual SQL query to insert a template
// Run this in your database client or through Prisma Studio

/*
INSERT INTO "Template" (name, content, variables, "userId", "createdAt", "updatedAt") 
VALUES (
  'Billing Reminder',
  'Hello {{name}}, your bill of Rs.{{amount}} is due on {{dueDate}}. Please pay via our portal. Thank you!',
  '["name", "amount", "dueDate"]',
  1,  -- Replace with your actual user ID
  NOW(),
  NOW()
);
*/

console.log(`
To create a test template, you have two options:

OPTION 1: Via Prisma Studio
1. Run: wasp db studio
2. Open the Template table
3. Click "Add record"
4. Fill in:
   - name: "Billing Reminder"
   - content: "Hello {{name}}, your bill of Rs.{{amount}} is due on {{dueDate}}. Please pay via our portal."
   - variables: ["name", "amount", "dueDate"]
   - userId: <your user id>

OPTION 2: Via SQL (after finding your user ID)
1. Run: wasp db studio
2. Go to User table and copy your ID
3. Run the SQL query above with your user ID

OPTION 3: Via the app (coming soon)
We'll add a template creation UI in the dashboard.
`);

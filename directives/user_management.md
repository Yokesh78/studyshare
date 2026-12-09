# User Management — Standard Operating Procedure

## Goal
Handle user registration, authentication, and role-based access control for students, teachers, and administrators.

## Inputs
- Registration: name, register number, email, password, department
- Login: email, password
- Role management: admin-controlled role changes

## Process

### Registration Flow
1. Student fills registration form
2. Validate all fields:
   - Name: required, 2-100 characters
   - Register number: required, unique
   - Email: required, valid format, unique
   - Password: required, minimum 6 characters
   - Confirm password: must match
   - Department: required, from valid department list
3. Hash password with werkzeug.security.generate_password_hash
4. Create User record with role = 'student'
5. Auto-login with Flask-Login login_user
6. Redirect to dashboard

### Login Flow
1. User enters email and password
2. Query User by email
3. Verify password with check_password_hash
4. If valid: login_user, redirect to dashboard
5. If invalid: flash "Invalid email or password", stay on login page

### Logout Flow
1. Call logout_user
2. Redirect to login page

### Role Management (Admin only)
1. Admin views user list
2. Admin can toggle user role between student and teacher
3. Admin role cannot be changed via this interface

## Edge Cases
- Duplicate email → "That email is already registered"
- Duplicate register number → "That register number is already taken"
- Wrong password → Generic "Invalid email or password" (don't reveal which)
- Session expired → Redirect to login with "Please sign in to continue"
- Unauthorized access → Redirect based on role

## Access Control
| Route | Student | Teacher | Admin |
|-------|---------|---------|-------|
| Dashboard | ✓ | ✓ | ✓ |
| Browse | ✓ | ✓ | ✓ |
| Download | ✓ | ✓ | ✓ |
| Upload | ✓ | ✓ | ✓ |
| Rate/Favourite | ✓ | ✓ | ✓ |
| Admin Panel | ✗ | ✗ | ✓ |
| Approve/Reject | ✗ | ✗ | ✓ |

## Tools
- `execution/auth.py` → authentication routes
- `flask_login` → session management
- `werkzeug.security` → password hashing

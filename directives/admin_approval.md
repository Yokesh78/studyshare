# Admin Approval — Standard Operating Procedure

## Goal
Enable administrators to review, approve, or reject uploaded study materials before they become visible to all students.

## Inputs
- Admin user (role = 'admin')
- Pending material records (status = 'pending')

## Process

### Step 1: Review Queue
- Query all materials where status = 'pending', ordered by upload_date (oldest first)
- Display: title, uploader name, upload date, file type, description preview

### Step 2: Review Material
- Admin views material details and can preview the file metadata
- Admin decides: Approve or Reject

### Step 3a: Approve
- Set material.status = 'approved'
- Commit to database
- Flash: "Material '{title}' has been approved"
- Material becomes visible in browse, search, and download

### Step 3b: Reject
- Set material.status = 'rejected'
- Commit to database
- Flash: "Material '{title}' has been rejected"
- Material remains invisible to students

### Step 4: Delete (optional)
- Admin can delete inappropriate materials
- Remove file from disk (`static/uploads/`)
- Delete database record
- Flash: "Material deleted"

## Edge Cases
- Material already approved/rejected → Skip, flash info
- File missing from disk → Delete record, flash warning
- Non-admin tries to access → 403 redirect to dashboard
- Empty queue → Show "All caught up" message

## Tools
- `execution/admin.py` → approval route handlers
- `os.remove()` → file deletion

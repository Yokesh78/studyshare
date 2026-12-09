# Upload Study Material — Standard Operating Procedure

## Goal
Handle the complete lifecycle of a study material upload from file selection to admin notification.

## Inputs
- Authenticated user (student or teacher)
- File (PDF, PPT, PPTX, DOC, DOCX — max 50MB)
- Metadata: title, subject, unit, description

## Process

### Step 1: Client-Side Validation
- Check file type against allowed extensions
- Check file size < 50MB
- Validate all required fields are filled

### Step 2: File Processing
- Generate unique filename: `{uuid}_{secure_filename}`
- Save file to `static/uploads/` directory
- Calculate file size in bytes

### Step 3: Database Record
- Create Material record with:
  - title, description from form
  - subject_id from selected subject
  - file_path = saved filename
  - file_type = extension (pdf, ppt, doc)
  - file_size = calculated size
  - uploaded_by = current_user.id
  - status = 'pending'
  - unit = selected unit number

### Step 4: User Feedback
- Flash success message: "Your material has been uploaded and is pending review"
- Redirect to dashboard

## Edge Cases
- File too large → Flash error, redirect back to form
- Invalid file type → Flash error with allowed types
- Duplicate filename → UUID prefix prevents conflicts
- Upload directory missing → Create on app startup
- Database error → Rollback, delete uploaded file, flash error

## Tools
- `execution/materials.py` → upload route handler
- `werkzeug.utils.secure_filename` → filename sanitization
- `uuid.uuid4()` → unique prefix generation

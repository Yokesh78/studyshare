# Search Materials — Standard Operating Procedure

## Goal
Enable students to find study materials using keywords, filters, and sorting options with fast, relevant results.

## Inputs
- Search query string (keywords)
- Optional filters: department, semester, file type
- Sort preference: relevance, date, downloads, rating

## Process

### Step 1: Parse Query
- Extract search query from ?q= parameter
- Sanitize input (strip whitespace, limit length)
- If empty query, show browse page instead

### Step 2: Execute Search
- Search across Material.title, Material.description using SQL LIKE with wildcards
- Join with Subject table to also search Subject.name
- Filter: status = 'approved' only
- Apply optional filters (department, semester, file_type)

### Step 3: Sort Results
- Relevance: title matches first, then description matches
- Date: ORDER BY upload_date DESC
- Downloads: ORDER BY download_count DESC
- Rating: computed average_rating (requires join with ratings)

### Step 4: Return Results
- HTML page: render search_results.html with material list
- API endpoint (/api): return JSON array for live search

### Step 5: Live Search (API)
- Called via JavaScript fetch with debounced input
- Returns JSON: [{id, title, subject_name, department_name, file_type, download_count, upload_date}]
- Results rendered client-side with staggered animation

## Edge Cases
- No results → "No materials match your search. Try different keywords."
- Special characters in query → Escape for SQL LIKE
- Very long query → Truncate to 200 characters
- API rate limiting → Debounce on client side (300ms)

## Tools
- `execution/search.py` → search route handlers
- `static/js/search.js` → client-side live search

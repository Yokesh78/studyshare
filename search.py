from flask import Blueprint, render_template, request, jsonify
from sqlalchemy import or_
from models import db, Material, Subject, Department

search = Blueprint('search', __name__, url_prefix='/search')

def get_search_results():
    q = request.args.get('q', '').strip()
    
    # Support both single and multi-value filters from query parameters
    department_ids = request.args.getlist('department') or ([request.args.get('department_id')] if request.args.get('department_id') else [])
    semesters = request.args.getlist('semester')
    file_types = request.args.getlist('type') or ([request.args.get('file_type')] if request.args.get('file_type') else [])
    sort_by = request.args.get('sort') or request.args.get('sort_by', 'relevance')
    
    query = Material.query.join(Subject).join(Department).filter(Material.status == 'approved')
    
    if q:
        search_filter = or_(
            Material.title.ilike(f'%{q}%'),
            Material.description.ilike(f'%{q}%'),
            Subject.name.ilike(f'%{q}%')
        )
        query = query.filter(search_filter)
        
    if department_ids:
        valid_dept_ids = []
        for d in department_ids:
            try:
                valid_dept_ids.append(int(d))
            except (ValueError, TypeError):
                pass
        if valid_dept_ids:
            query = query.filter(Subject.department_id.in_(valid_dept_ids))
        
    if semesters:
        valid_sems = []
        for s in semesters:
            try:
                valid_sems.append(int(s))
            except (ValueError, TypeError):
                pass
        if valid_sems:
            query = query.filter(Subject.semester.in_(valid_sems))
        
    if file_types:
        cleaned_types = [t.lower() for t in file_types if t]
        if cleaned_types:
            query = query.filter(Material.file_type.in_(cleaned_types))
        
    if sort_by == 'newest' or sort_by == 'date':
        query = query.order_by(Material.upload_date.desc())
    elif sort_by == 'downloads':
        query = query.order_by(Material.download_count.desc())
        
    materials = query.all()
    if sort_by == 'rating':
        materials.sort(key=lambda m: m.average_rating, reverse=True)
        
    return materials

@search.route('/')
def search_page():
    q = request.args.get('q', '').strip()
    materials = get_search_results()
    departments = Department.query.all()
    
    filters = {
        'sort': request.args.get('sort') or request.args.get('sort_by', 'relevance'),
        'types': request.args.getlist('type') or ([request.args.get('file_type')] if request.args.get('file_type') else []),
        'semesters': request.args.getlist('semester'),
        'departments': request.args.getlist('department') or ([request.args.get('department_id')] if request.args.get('department_id') else [])
    }
        
    return render_template('materials/search_results.html', 
                           materials=materials, 
                           departments=departments,
                           query=q,
                           q=q,
                           filters=filters)

@search.route('/api')
def search_api():
    materials = get_search_results()
    
    results = []
    for m in materials:
        results.append({
            'id': m.id,
            'title': m.title,
            'subject_name': m.subject.name,
            'department_name': m.subject.department.name,
            'file_type': m.file_type,
            'download_count': m.download_count,
            'upload_date': m.upload_date.strftime('%Y-%m-%d'),
            'average_rating': round(m.average_rating, 1)
        })
        
    return jsonify(results)

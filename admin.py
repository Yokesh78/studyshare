import os
from functools import wraps
from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app
from flask_login import login_required, current_user
from models import db, User, Department, Subject, Material

admin = Blueprint('admin', __name__, url_prefix='/admin')

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated or current_user.role != 'admin':
            flash('Admin access required to view this page.', 'danger')
            return redirect(url_for('dashboard'))
        return f(*args, **kwargs)
    return decorated_function

@admin.route('/')
@admin_required
def admin_dashboard():
    pending_count = Material.query.filter_by(status='pending').count()
    users_count = User.query.count()
    materials_count = Material.query.filter_by(status='approved').count()
    downloads_count = db.session.query(db.func.sum(Material.download_count)).scalar() or 0
    
    recent_uploads = Material.query.order_by(Material.upload_date.desc()).limit(10).all()
    
    return render_template('admin/dashboard.html', 
                           pending_count=pending_count,
                           total_users=users_count,
                           total_materials=materials_count,
                           total_downloads=downloads_count,
                           recent_uploads=recent_uploads)

@admin.route('/approvals')
@admin_required
def approvals():
    pending_materials = Material.query.filter_by(status='pending').all()
    return render_template('admin/approvals.html', pending_materials=pending_materials, materials=pending_materials)

@admin.route('/approve/<int:id>', methods=['POST'])
@admin_required
def approve(id):
    material = Material.query.get_or_404(id)
    material.status = 'approved'
    db.session.commit()
    flash(f'Material "{material.title}" approved.', 'success')
    return redirect(url_for('admin.approvals'))

@admin.route('/reject/<int:id>', methods=['POST'])
@admin_required
def reject(id):
    material = Material.query.get_or_404(id)
    material.status = 'rejected'
    db.session.commit()
    flash(f'Material "{material.title}" rejected.', 'info')
    return redirect(url_for('admin.approvals'))

@admin.route('/subjects')
@admin_required
def manage_subjects():
    departments = Department.query.all()
    all_subjects = Subject.query.all()
    return render_template('admin/manage_subjects.html', departments=departments, subjects=all_subjects)

@admin.route('/add-department', methods=['POST'])
@admin_required
def add_department():
    name = request.form.get('name')
    code = request.form.get('code')
    
    if name and code:
        dept = Department(name=name, code=code.upper())
        db.session.add(dept)
        db.session.commit()
        flash(f'Department "{name}" added.', 'success')
    return redirect(url_for('admin.manage_subjects'))

@admin.route('/add-subject', methods=['POST'])
@admin_required
def add_subject():
    name = request.form.get('name')
    department_id = request.form.get('department_id')
    semester = request.form.get('semester')
    
    if name and department_id and semester:
        subj = Subject(name=name, department_id=int(department_id), semester=int(semester))
        db.session.add(subj)
        db.session.commit()
        flash(f'Subject "{name}" added.', 'success')
    return redirect(url_for('admin.manage_subjects'))

@admin.route('/delete-material/<int:id>', methods=['POST'])
@admin_required
def delete_material(id):
    material = Material.query.get_or_404(id)
    title = material.title
    try:
        file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], material.file_path)
        if os.path.exists(file_path):
            os.remove(file_path)
    except Exception:
        pass
        
    db.session.delete(material)
    db.session.commit()
    flash(f'Material "{title}" deleted.', 'info')
    return redirect(request.referrer or url_for('admin.admin_dashboard'))

@admin.route('/users')
@admin_required
def users():
    all_users = User.query.all()
    return render_template('admin/dashboard.html', users=all_users)

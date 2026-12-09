from flask import Blueprint, render_template, request, redirect, url_for, flash
from flask_login import login_user, logout_user, login_required, current_user
from models import db, User, Department

auth = Blueprint('auth', __name__, url_prefix='/auth')

@auth.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
        
    if request.method == 'POST':
        email = request.form.get('email', '').strip()
        password = request.form.get('password', '')
        
        user = User.query.filter_by(email=email).first()
        
        if not user or not user.check_password(password):
            flash('Invalid email or password. Please verify your credentials.', 'danger')
            return redirect(url_for('auth.login'))
            
        login_user(user)
        flash(f'Welcome back, {user.name}!', 'success')
        return redirect(url_for('dashboard'))
        
    return render_template('auth/login.html')

@auth.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
        
    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        email = request.form.get('email', '').strip()
        register_number = request.form.get('register_number', '').strip()
        password = request.form.get('password', '')
        confirm_password = request.form.get('confirm_password', '')
        department_val = request.form.get('department') or request.form.get('department_id')
        
        # Determine department name
        dept_name = department_val
        if department_val and department_val.isdigit():
            d = Department.query.get(int(department_val))
            if d:
                dept_name = d.name
        
        user_exists = User.query.filter_by(email=email).first()
        if user_exists:
            flash('An account with that email address already exists.', 'danger')
            return redirect(url_for('auth.register'))
            
        if password != confirm_password:
            flash('Passwords do not match. Please re-enter your password.', 'danger')
            return redirect(url_for('auth.register'))
            
        new_user = User(
            name=name, 
            email=email, 
            register_number=register_number,
            department=dept_name or 'Computer Science and Engineering',
            role='student'
        )
        new_user.set_password(password)
        
        db.session.add(new_user)
        db.session.commit()
        
        login_user(new_user)
        flash('Account created successfully! Welcome to StudyShare.', 'success')
        return redirect(url_for('dashboard'))
        
    departments = Department.query.all()
    return render_template('auth/register.html', departments=departments)

@auth.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been signed out.', 'info')
    return redirect(url_for('auth.login'))

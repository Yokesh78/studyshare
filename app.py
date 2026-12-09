import os
from flask import Flask, render_template, redirect, url_for, request, flash
from flask_login import LoginManager, current_user, login_required
from config import Config
from models import db, User, Material, Subject, Department, Notification, QuizAttempt, DoubtCluster, QuestionPaper

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Initialize extensions
    db.init_app(app)
    
    login_manager = LoginManager()
    login_manager.login_view = 'auth.login'
    login_manager.init_app(app)
    
    @login_manager.user_loader
    def load_user(user_id):
        return User.query.get(int(user_id))
        
    # Register Blueprints
    from auth import auth as auth_bp
    from materials import materials as materials_bp
    from search import search as search_bp
    from admin import admin as admin_bp
    from ai_assistant import ai_assistant as ai_bp
    from quiz import quiz as quiz_bp
    from pyq import pyq as pyq_bp
    from academic_intelligence import academic_intelligence as intel_bp
    from collaborative import collaborative as collab_bp
    from notifications import notifications_bp
    
    app.register_blueprint(auth_bp)
    app.register_blueprint(materials_bp)
    app.register_blueprint(search_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(quiz_bp)
    app.register_blueprint(pyq_bp)
    app.register_blueprint(intel_bp)
    app.register_blueprint(collab_bp)
    app.register_blueprint(notifications_bp)
    
    # Context Processor for Universal Template Variables
    @app.context_processor
    def inject_global_vars():
        unread_count = 0
        if current_user.is_authenticated:
            unread_count = Notification.query.filter_by(user_id=current_user.id, is_read=False).count()
        return {'unread_notifications_count': unread_count}

    # Create upload directory if it doesn't exist
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    
    # Ensure database is created
    with app.app_context():
        os.makedirs(os.path.join(app.root_path, 'instance'), exist_ok=True)
        db.create_all()
        try:
            from sqlalchemy import text
            with db.engine.connect() as conn:
                cols = [r[1] for r in conn.execute(text("PRAGMA table_info(materials)")).fetchall()]
                if 'is_verified' not in cols:
                    conn.execute(text("ALTER TABLE materials ADD COLUMN is_verified BOOLEAN DEFAULT 0"))
                    conn.commit()
                if 'file_hash' not in cols:
                    conn.execute(text("ALTER TABLE materials ADD COLUMN file_hash VARCHAR(64)"))
                    conn.commit()
        except Exception:
            pass
        
    @app.route('/')
    def index():
        if current_user.is_authenticated:
            return redirect(url_for('dashboard'))
        return render_template('landing.html')

    @app.route('/landing')
    def landing():
        return render_template('landing.html')
        
    @app.route('/dashboard')
    @login_required
    def dashboard():
        # Department specific materials
        recent_materials = []
        if current_user.department:
            user_dept = Department.query.filter_by(name=current_user.department).first()
            if not user_dept:
                user_dept = Department.query.filter_by(code=current_user.department).first()
                
            if user_dept:
                recent_materials = Material.query.join(Subject).filter(
                    Subject.department_id == user_dept.id, 
                    Material.status == 'approved'
                ).order_by(Material.upload_date.desc()).limit(8).all()
        
        if not recent_materials:
            recent_materials = Material.query.filter_by(status='approved').order_by(Material.upload_date.desc()).limit(8).all()
            
        trending_materials = Material.query.filter_by(status='approved').order_by(Material.download_count.desc()).limit(8).all()
        user_uploads = Material.query.filter_by(uploaded_by=current_user.id).order_by(Material.upload_date.desc()).all()
        
        # Student Quiz & Activity Stats
        student_attempts = QuizAttempt.query.filter_by(user_id=current_user.id).all()
        total_quizzes = len(student_attempts)
        avg_quiz_score = round(sum(a.percentage for a in student_attempts) / max(1, total_quizzes), 1) if student_attempts else 0.0

        # Doubt clusters for department
        active_doubts = DoubtCluster.query.order_by(DoubtCluster.updated_at.desc()).limit(4).all()

        # Admin & Teacher statistics
        pending_count = 0
        total_users = 0
        total_materials = 0
        total_downloads = 0
        total_pyqs = QuestionPaper.query.count()
        if current_user.role in ['admin', 'teacher']:
            pending_count = Material.query.filter_by(status='pending').count()
            total_users = User.query.count()
            total_materials = Material.query.filter_by(status='approved').count()
            total_downloads = db.session.query(db.func.sum(Material.download_count)).scalar() or 0
        
        return render_template('dashboard.html',
                               recent_materials=recent_materials,
                               trending_materials=trending_materials,
                               favourites=current_user.favourites,
                               user_uploads=user_uploads,
                               pending_count=pending_count,
                               total_users=total_users,
                               total_materials=total_materials,
                               total_downloads=total_downloads,
                               total_quizzes=total_quizzes,
                               avg_quiz_score=avg_quiz_score,
                               active_doubts=active_doubts,
                               total_pyqs=total_pyqs)

    @app.route('/profile')
    @login_required
    def profile():
        user_materials = Material.query.filter_by(uploaded_by=current_user.id).all()
        user_attempts = QuizAttempt.query.filter_by(user_id=current_user.id).order_by(QuizAttempt.completed_at.desc()).all()
        total_downloads = sum(m.download_count for m in user_materials)
        return render_template('profile.html', 
                               user_materials=user_materials, 
                               user_attempts=user_attempts,
                               total_downloads=total_downloads)
                               
    return app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True, port=5000)

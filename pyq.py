import os
from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app, send_from_directory
from flask_login import login_required, current_user
from werkzeug.utils import secure_filename
from models import db, Subject, Department, QuestionPaper, ExamQuestion
from services.intelligence_engine import IntelligenceEngine
from services.document_processor import DocumentProcessor

pyq = Blueprint('pyq', __name__, url_prefix='/pyq')

@pyq.route('/subject/<int:subject_id>')
@login_required
def subject_intelligence(subject_id):
    subject = Subject.query.get_or_404(subject_id)
    papers = QuestionPaper.query.filter_by(subject_id=subject.id, status='approved').order_by(QuestionPaper.year.desc()).all()

    # Collect all questions across papers for this subject
    all_questions = []
    for p in papers:
        all_questions.extend(p.questions)

    analytics = IntelligenceEngine.compute_pyq_analytics(all_questions)

    return render_template('pyq/intelligence.html', 
                           subject=subject, 
                           papers=papers, 
                           analytics=analytics)

@pyq.route('/all')
@login_required
def all_papers():
    departments = Department.query.all()
    dept_id = request.args.get('department')
    semester = request.args.get('semester')

    query = QuestionPaper.query.join(Subject).filter(QuestionPaper.status == 'approved')
    if dept_id:
        try:
            query = query.filter(Subject.department_id == int(dept_id))
        except ValueError:
            pass
    if semester:
        try:
            query = query.filter(Subject.semester == int(semester))
        except ValueError:
            pass

    papers = query.order_by(QuestionPaper.year.desc()).all()
    subjects = Subject.query.all()

    return render_template('pyq/list.html', papers=papers, departments=departments, subjects=subjects)

@pyq.route('/upload', methods=['GET', 'POST'])
@login_required
def upload_pyq():
    if request.method == 'POST':
        subject_id = request.form.get('subject_id')
        year = request.form.get('year')
        exam_term = request.form.get('exam_term', 'Semester End Examination')
        file = request.files.get('file')

        if not file or not file.filename:
            flash('Please select an examination question paper file.', 'danger')
            return redirect(request.url)

        subject = Subject.query.get_or_404(subject_id)
        filename = secure_filename(f"PYQ_{subject.name[:10]}_{year}_{file.filename}")
        upload_folder = current_app.config['UPLOAD_FOLDER']
        file_path = os.path.join(upload_folder, filename)
        file.save(file_path)

        new_paper = QuestionPaper(
            subject_id=subject.id,
            title=f"{subject.name} — {exam_term} {year}",
            year=int(year),
            exam_term=exam_term,
            file_path=filename,
            uploaded_by=current_user.id,
            status='approved'
        )
        db.session.add(new_paper)
        db.session.flush()

        # Extract questions automatically
        pages = DocumentProcessor.extract_text_from_pdf(file_path)
        full_text = "\n".join(p['text'] for p in pages if p['text'])
        extracted_questions = IntelligenceEngine.extract_and_analyze_pyq(full_text, subject_name=subject.name)

        for q in extracted_questions:
            eq = ExamQuestion(
                paper_id=new_paper.id,
                question_text=q['question_text'],
                unit=q['unit'],
                topic=q['topic'],
                marks=q['marks'],
                repetition_count=1
            )
            db.session.add(eq)

        db.session.commit()
        flash(f'Question paper for {subject.name} ({year}) uploaded and analyzed with {len(extracted_questions)} questions extracted!', 'success')
        return redirect(url_for('pyq.subject_intelligence', subject_id=subject.id))

    subjects = Subject.query.all()
    departments = Department.query.all()
    return render_template('pyq/upload.html', subjects=subjects, departments=departments)

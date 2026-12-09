from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from models import db, Subject, Department, Material, QuestionPaper, ResourceGapRequirement, TrustScore, Doubt, DoubtCluster, Notification
from services.intelligence_engine import IntelligenceEngine

academic_intelligence = Blueprint('academic_intelligence', __name__, url_prefix='/intelligence')

# ==============================================================================
# Module D: Resource Gap Detector
# ==============================================================================
@academic_intelligence.route('/coverage')
@login_required
def coverage_dashboard():
    departments = Department.query.all()
    selected_dept_id = request.args.get('department_id')
    selected_semester = request.args.get('semester')

    query = Subject.query
    if selected_dept_id:
        try:
            query = query.filter_by(department_id=int(selected_dept_id))
        except ValueError:
            pass
    if selected_semester:
        try:
            query = query.filter_by(semester=int(selected_semester))
        except ValueError:
            pass

    subjects = query.all()
    coverage_data = []

    for subj in subjects:
        materials = subj.materials
        pyqs = subj.question_papers
        unit_analyses = []
        
        for u in range(1, 6):
            gap_info = IntelligenceEngine.calculate_unit_gap(materials, pyqs, unit_number=u)
            unit_analyses.append(gap_info)

        avg_subject_coverage = round(sum(u['coverage_percentage'] for u in unit_analyses) / 5)
        coverage_data.append({
            'subject': subj,
            'avg_coverage': avg_subject_coverage,
            'units': unit_analyses
        })

    return render_template('intelligence/coverage.html', 
                           coverage_data=coverage_data, 
                           departments=departments,
                           selected_dept_id=selected_dept_id,
                           selected_semester=selected_semester)

# ==============================================================================
# Module E: Trust Score & Quality Verification
# ==============================================================================
@academic_intelligence.route('/trust/<int:material_id>')
@login_required
def trust_score_view(material_id):
    material = Material.query.get_or_404(material_id)
    if not material.trust_score:
        score_val, breakdown = IntelligenceEngine.calculate_trust_score(material)
        import json
        ts = TrustScore(
            material_id=material.id,
            overall_score=score_val,
            verification_score=breakdown['verification']['score'],
            readability_score=breakdown['readability']['score'],
            completeness_score=breakdown['completeness']['score'],
            feedback_score=breakdown['feedback']['score'],
            duplicate_score=breakdown['duplicate_penalty'],
            breakdown_json=json.dumps(breakdown)
        )
        db.session.add(ts)
        db.session.commit()
    
    return render_template('intelligence/trust_score.html', material=material, trust=material.trust_score)

@academic_intelligence.route('/verify/<int:material_id>', methods=['POST'])
@login_required
def toggle_verification(material_id):
    if current_user.role not in ['admin', 'teacher']:
        flash('Only faculty or administrators can verify study materials.', 'danger')
        return redirect(url_for('materials.material_detail', id=material_id))

    material = Material.query.get_or_404(material_id)
    material.is_verified = not material.is_verified

    # Recalculate trust score
    score_val, breakdown = IntelligenceEngine.calculate_trust_score(material)
    import json
    if not material.trust_score:
        material.trust_score = TrustScore(material_id=material.id)
    
    material.trust_score.overall_score = score_val
    material.trust_score.verification_score = breakdown['verification']['score']
    material.trust_score.readability_score = breakdown['readability']['score']
    material.trust_score.completeness_score = breakdown['completeness']['score']
    material.trust_score.feedback_score = breakdown['feedback']['score']
    material.trust_score.duplicate_score = breakdown['duplicate_penalty']
    material.trust_score.breakdown_json = json.dumps(breakdown)

    # Notify uploader
    status_text = "Verified" if material.is_verified else "Unverified"
    notif = Notification(
        user_id=material.uploaded_by,
        title=f"Material Verification Update: {material.title[:30]}",
        message=f"Your uploaded material has been marked as {status_text} by {current_user.name}.",
        link=url_for('materials.material_detail', id=material.id)
    )
    db.session.add(notif)
    db.session.commit()

    flash(f'Material has been successfully marked as {status_text}!', 'success')
    return redirect(url_for('materials.material_detail', id=material.id))

# ==============================================================================
# Module I: Doubts & Doubt Clustering
# ==============================================================================
@academic_intelligence.route('/doubts/<int:subject_id>')
@login_required
def doubts_view(subject_id):
    subject = Subject.query.get_or_404(subject_id)
    clusters = DoubtCluster.query.filter_by(subject_id=subject.id).order_by(DoubtCluster.updated_at.desc()).all()
    all_subjects = Subject.query.all()
    return render_template('intelligence/doubts.html', subject=subject, clusters=clusters, all_subjects=all_subjects)

@academic_intelligence.route('/doubts/ask', methods=['POST'])
@login_required
def ask_doubt():
    subject_id = request.form.get('subject_id')
    unit = int(request.form.get('unit', 1))
    question_text = request.form.get('question_text', '').strip()

    if not question_text:
        flash('Please enter your academic doubt question.', 'warning')
        return redirect(request.referrer or url_for('dashboard'))

    subject = Subject.query.get_or_404(subject_id)

    # Simple semantic grouping
    first_word = question_text.split()[0].capitalize() if question_text.split() else "General"
    cluster = DoubtCluster.query.filter_by(subject_id=subject.id, unit=unit).filter(DoubtCluster.topic_name.ilike(f'%{first_word}%')).first()
    
    if not cluster:
        cluster = DoubtCluster(
            subject_id=subject.id,
            unit=unit,
            topic_name=f"{first_word} Concept Inquiry",
            doubt_count=1
        )
        db.session.add(cluster)
        db.session.flush()
    else:
        cluster.doubt_count += 1

    doubt = Doubt(
        user_id=current_user.id,
        subject_id=subject.id,
        unit=unit,
        question_text=question_text,
        cluster_id=cluster.id
    )
    db.session.add(doubt)
    db.session.commit()

    flash('Your question has been submitted and clustered for faculty response!', 'success')
    return redirect(url_for('academic_intelligence.doubts_view', subject_id=subject.id))

@academic_intelligence.route('/doubts/reply/<int:cluster_id>', methods=['POST'])
@login_required
def reply_doubt(cluster_id):
    if current_user.role not in ['teacher', 'admin']:
        flash('Only faculty or admins can post official explanations to clustered doubts.', 'danger')
        return redirect(request.referrer)

    cluster = DoubtCluster.query.get_or_404(cluster_id)
    reply_text = request.form.get('reply_text', '').strip()
    if reply_text:
        cluster.teacher_response = reply_text
        cluster.answered_by = current_user.id
        db.session.commit()
        flash('Official faculty explanation posted!', 'success')

    return redirect(url_for('academic_intelligence.doubts_view', subject_id=cluster.subject_id))

# ==============================================================================
# Module J: Cross-Document Concept Finder
# ==============================================================================
@academic_intelligence.route('/concepts')
@login_required
def concept_map():
    concept_graph = IntelligenceEngine.get_curriculum_concept_graph()
    return render_template('intelligence/concept_map.html', concepts=concept_graph)

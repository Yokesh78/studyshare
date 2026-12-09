import os
import uuid
import json
from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app, send_file, jsonify
from flask_login import login_required, current_user
from werkzeug.utils import secure_filename
from models import db, Department, Subject, Material, Rating, Favourite, DocumentChunk, TrustScore, OCRRecord
from services.document_processor import DocumentProcessor
from services.intelligence_engine import IntelligenceEngine

materials = Blueprint('materials', __name__, url_prefix='/materials')

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in current_app.config['ALLOWED_EXTENSIONS']

@materials.route('/browse')
def browse():
    departments = Department.query.all()
    return render_template('materials/browse.html', departments=departments)

@materials.route('/browse/<int:dept_id>')
def browse_department(dept_id):
    department = Department.query.get_or_404(dept_id)
    return render_template('materials/browse.html', department=department)

@materials.route('/browse/<int:dept_id>/<int:semester>')
def browse_semester(dept_id, semester):
    department = Department.query.get_or_404(dept_id)
    subjects = Subject.query.filter_by(department_id=dept_id, semester=semester).all()
    return render_template('materials/browse.html', department=department, semester=semester, subjects=subjects)

@materials.route('/browse/<int:dept_id>/<int:semester>/<int:subject_id>')
def browse_subject(dept_id, semester, subject_id):
    department = Department.query.get_or_404(dept_id)
    subject = Subject.query.get_or_404(subject_id)
    unit = request.args.get('unit', type=int)
    
    query = Material.query.filter_by(subject_id=subject_id, status='approved')
    if unit:
        query = query.filter_by(unit=unit)
        
    mats = query.all()
    return render_template('materials/browse.html', 
                           department=department, 
                           semester=semester, 
                           current_subject=subject, 
                           materials=mats,
                           current_unit=unit)

@materials.route('/material/<int:id>')
def material_detail(id):
    material = Material.query.get_or_404(id)
    
    user_rating = None
    is_favourited = False
    
    if current_user.is_authenticated:
        user_rating = Rating.query.filter_by(material_id=id, user_id=current_user.id).first()
        is_favourited = Favourite.query.filter_by(material_id=id, user_id=current_user.id).first() is not None

    # Ensure trust score is computed
    if not material.trust_score:
        score_val, breakdown = IntelligenceEngine.calculate_trust_score(material)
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
        
    return render_template('materials/detail.html', 
                           material=material, 
                           user_rating=user_rating, 
                           is_favourited=is_favourited,
                           ratings=material.ratings)

@materials.route('/view/<int:id>')
@login_required
def view_material(id):
    material = Material.query.get_or_404(id)
    return render_template('materials/viewer.html', material=material)

@materials.route('/serve/<int:id>')
@login_required
def serve_file(id):
    material = Material.query.get_or_404(id)
    file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], material.file_path)
    if not os.path.exists(file_path):
        os.makedirs(current_app.config['UPLOAD_FOLDER'], exist_ok=True)
        with open(file_path, 'w') as f:
            f.write(f"StudyShare Material: {material.title}\nDescription: {material.description}")
            
    return send_file(file_path, as_attachment=False)

@materials.route('/upload', methods=['GET', 'POST'])
@login_required
def upload():
    if request.method == 'POST':
        title = request.form.get('title')
        description = request.form.get('description')
        subject_id = request.form.get('subject_id')
        unit = request.form.get('unit')
        
        if 'file' not in request.files:
            flash('No file attached. Please select a file to upload.', 'danger')
            return redirect(request.url)
            
        file = request.files['file']
        if file.filename == '':
            flash('No file selected.', 'danger')
            return redirect(request.url)
            
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else 'pdf'
            unique_filename = f"{uuid.uuid4().hex}_{filename}"
            upload_dir = current_app.config['UPLOAD_FOLDER']
            os.makedirs(upload_dir, exist_ok=True)
            file_path = os.path.join(upload_dir, unique_filename)
            file.save(file_path)
            
            # Module G: Duplicate Hash & Quality Detection
            file_hash = DocumentProcessor.calculate_file_hash(file_path)
            existing_all = Material.query.all()
            is_dup, matched_mat = DocumentProcessor.check_duplicate(file_hash, existing_all)

            new_material = Material(
                title=title or filename,
                description=description,
                subject_id=int(subject_id) if subject_id else 1,
                file_path=unique_filename,
                file_type=ext,
                file_size=os.path.getsize(file_path),
                uploaded_by=current_user.id,
                unit=int(unit) if unit else None,
                status='approved' if current_user.role in ['admin', 'teacher'] else 'pending',
                is_verified=True if current_user.role in ['admin', 'teacher'] else False,
                file_hash=file_hash
            )
            db.session.add(new_material)
            db.session.flush()

            # Module A: Text Extraction & Chunking
            pages = DocumentProcessor.extract_text_from_pdf(file_path)
            raw_chunks = DocumentProcessor.chunk_document(pages)
            full_text = " ".join(p['text'] for p in pages if p['text'])

            for c in raw_chunks:
                chunk = DocumentChunk(
                    material_id=new_material.id,
                    chunk_index=c['chunk_index'],
                    page_number=c['page_number'],
                    content=c['content'],
                    token_count=c['token_count']
                )
                db.session.add(chunk)

            # Module E: Readability & Trust Score Calculation
            readability_score, _ = DocumentProcessor.analyze_readability(full_text)
            overall_trust, breakdown = IntelligenceEngine.calculate_trust_score(
                new_material, 
                readability_score=readability_score, 
                is_duplicate=is_dup
            )
            ts = TrustScore(
                material_id=new_material.id,
                overall_score=overall_trust,
                verification_score=breakdown['verification']['score'],
                readability_score=breakdown['readability']['score'],
                completeness_score=breakdown['completeness']['score'],
                feedback_score=breakdown['feedback']['score'],
                duplicate_score=breakdown['duplicate_penalty'],
                breakdown_json=json.dumps(breakdown)
            )
            db.session.add(ts)

            # Module F: OCR Record for Scanned / Image Notes
            if ext in ['png', 'jpg', 'jpeg'] or (ext == 'pdf' and len(full_text) < 100):
                ocr_res = DocumentProcessor.process_ocr(file_path)
                ocr_rec = OCRRecord(
                    material_id=new_material.id,
                    extracted_text=ocr_res['text'],
                    is_handwritten=ocr_res['is_handwritten'],
                    confidence_score=ocr_res['confidence']
                )
                db.session.add(ocr_rec)

            db.session.commit()
            
            if is_dup:
                flash(f'Notice: This file appears to be identical to "{matched_mat.title}". Uploaded for administrative review.', 'warning')
            elif current_user.role in ['admin', 'teacher']:
                flash('Material uploaded, verified, and AI document assistant initialized!', 'success')
            else:
                flash('Material uploaded successfully! Sent to faculty for curriculum review.', 'success')
            return redirect(url_for('materials.material_detail', id=new_material.id))
        else:
            flash('Unsupported file format. Please upload PDF, PPT, PPTX, DOC, or image files.', 'danger')
            return redirect(request.url)
            
    departments = Department.query.all()
    subjects = Subject.query.all()
    subjects_by_dept = {}
    for s in subjects:
        if s.department_id not in subjects_by_dept:
            subjects_by_dept[s.department_id] = []
        subjects_by_dept[s.department_id].append({
            'id': s.id,
            'name': s.name,
            'semester': s.semester
        })
    return render_template('materials/upload.html', departments=departments, subjects=subjects, subjects_by_dept=subjects_by_dept)

@materials.route('/ocr/<int:id>')
@login_required
def ocr_view(id):
    material = Material.query.get_or_404(id)
    if not material.ocr_record:
        file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], material.file_path)
        ocr_res = DocumentProcessor.process_ocr(file_path)
        ocr_rec = OCRRecord(
            material_id=material.id,
            extracted_text=ocr_res['text'],
            is_handwritten=ocr_res['is_handwritten'],
            confidence_score=ocr_res['confidence']
        )
        db.session.add(ocr_rec)
        db.session.commit()

    return render_template('materials/ocr_view.html', material=material, ocr=material.ocr_record)

@materials.route('/ocr/correct/<int:id>', methods=['POST'])
@login_required
def ocr_correct(id):
    material = Material.query.get_or_404(id)
    corrected_text = request.form.get('corrected_text', '').strip()
    if corrected_text and material.ocr_record:
        material.ocr_record.extracted_text = corrected_text
        material.ocr_record.manually_corrected = True
        material.ocr_record.corrected_by = current_user.id
        db.session.commit()
        flash('OCR transcription successfully updated and corrected!', 'success')

    return redirect(url_for('materials.ocr_view', id=material.id))

@materials.route('/download/<int:id>')
@login_required
def download(id):
    material = Material.query.get_or_404(id)
    material.download_count += 1
    db.session.commit()
    
    file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], material.file_path)
    if not os.path.exists(file_path):
        os.makedirs(current_app.config['UPLOAD_FOLDER'], exist_ok=True)
        with open(file_path, 'w') as f:
            f.write(f"StudyShare Material: {material.title}\nDescription: {material.description}\nSubject: {material.subject.name}")
            
    return send_file(file_path, as_attachment=True, download_name=f"{material.title}.{material.file_type}")

@materials.route('/rate/<int:id>', methods=['POST'])
@login_required
def rate(id):
    score = None
    comment = ''
    if request.is_json:
        data = request.get_json() or {}
        score = data.get('score')
        comment = data.get('comment', '')
    else:
        score = request.form.get('score')
        comment = request.form.get('comment', '')
        
    if not score or not (1 <= int(score) <= 5):
        if request.is_json:
            return jsonify({'error': 'Invalid score'}), 400
        flash('Score must be between 1 and 5.', 'danger')
        return redirect(url_for('materials.material_detail', id=id))
        
    material = Material.query.get_or_404(id)
    
    rating = Rating.query.filter_by(material_id=id, user_id=current_user.id).first()
    if rating:
        rating.score = int(score)
        rating.comment = comment
    else:
        rating = Rating(material_id=id, user_id=current_user.id, score=int(score), comment=comment)
        db.session.add(rating)
        
    # Recalculate trust score with new rating feedback
    score_val, breakdown = IntelligenceEngine.calculate_trust_score(material)
    if material.trust_score:
        material.trust_score.overall_score = score_val
        material.trust_score.feedback_score = breakdown['feedback']['score']
        material.trust_score.breakdown_json = json.dumps(breakdown)

    db.session.commit()
    
    if request.is_json:
        return jsonify({'success': True, 'average_rating': material.average_rating})
    flash('Thank you for rating this material!', 'success')
    return redirect(url_for('materials.material_detail', id=id))

@materials.route('/favourite/<int:id>', methods=['POST'])
@login_required
def favourite(id):
    fav = Favourite.query.filter_by(material_id=id, user_id=current_user.id).first()
    
    if fav:
        db.session.delete(fav)
        is_favourited = False
        msg = 'Removed from your favourites.'
    else:
        new_fav = Favourite(material_id=id, user_id=current_user.id)
        db.session.add(new_fav)
        is_favourited = True
        msg = 'Added to your favourites.'
        
    db.session.commit()
    
    if request.is_json:
        return jsonify({'success': True, 'is_favourited': is_favourited})
    flash(msg, 'success')
    return redirect(request.referrer or url_for('materials.material_detail', id=id))

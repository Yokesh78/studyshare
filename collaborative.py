from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from models import db, Material, CollaborativeAnnotation, Notification

collaborative = Blueprint('collaborative', __name__, url_prefix='/collaborate')

@collaborative.route('/<int:material_id>')
@login_required
def study_room(material_id):
    material = Material.query.get_or_404(material_id)
    annotations = CollaborativeAnnotation.query.filter_by(
        material_id=material.id, 
        status='active'
    ).order_by(CollaborativeAnnotation.upvotes.desc(), CollaborativeAnnotation.created_at.desc()).all()
    
    return render_template('collaborative/study_room.html', material=material, annotations=annotations)

@collaborative.route('/annotate/<int:material_id>', methods=['POST'])
@login_required
def add_annotation(material_id):
    material = Material.query.get_or_404(material_id)
    page_number = int(request.form.get('page_number', 1))
    annotation_type = request.form.get('annotation_type', 'explanation')
    selected_text = request.form.get('selected_text', '').strip()
    content = request.form.get('content', '').strip()

    if not content:
        flash('Please enter note or explanation content.', 'warning')
        return redirect(url_for('collaborative.study_room', material_id=material.id))

    annotation = CollaborativeAnnotation(
        material_id=material.id,
        user_id=current_user.id,
        page_number=page_number,
        selected_text=selected_text,
        annotation_type=annotation_type,
        content=content,
        status='active'
    )
    db.session.add(annotation)

    # Notify uploader
    if material.uploaded_by != current_user.id:
        notif = Notification(
            user_id=material.uploaded_by,
            title=f"New Annotation on {material.title[:25]}",
            message=f"{current_user.name} added a {annotation_type} on Page {page_number}.",
            link=url_for('collaborative.study_room', material_id=material.id)
        )
        db.session.add(notif)

    db.session.commit()
    flash('Collaborative margin note added!', 'success')
    return redirect(url_for('collaborative.study_room', material_id=material.id))

@collaborative.route('/upvote/<int:annotation_id>', methods=['POST'])
@login_required
def upvote(annotation_id):
    annotation = CollaborativeAnnotation.query.get_or_404(annotation_id)
    annotation.upvotes += 1
    db.session.commit()
    return jsonify({'success': True, 'upvotes': annotation.upvotes})

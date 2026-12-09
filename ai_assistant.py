import json
import os
from flask import Blueprint, render_template, request, jsonify, redirect, url_for, flash, current_app
from flask_login import login_required, current_user
from models import db, Material, DocumentChunk, AIChatSession, AIChatMessage
from services.document_processor import DocumentProcessor
from services.ai_engine import AIEngine

ai_assistant = Blueprint('ai_assistant', __name__, url_prefix='/ai')

def ensure_material_chunks(material):
    """Ensure document text is extracted and chunked."""
    if material.chunks:
        return material.chunks

    full_path = os.path.join(current_app.config['UPLOAD_FOLDER'], material.file_path)
    if not os.path.exists(full_path):
        return []

    pages = DocumentProcessor.extract_text_from_pdf(full_path)
    raw_chunks = DocumentProcessor.chunk_document(pages)

    created_chunks = []
    for c in raw_chunks:
        chunk = DocumentChunk(
            material_id=material.id,
            chunk_index=c['chunk_index'],
            page_number=c['page_number'],
            content=c['content'],
            token_count=c['token_count']
        )
        db.session.add(chunk)
        created_chunks.append(chunk)

    db.session.commit()
    return created_chunks

@ai_assistant.route('/assistant/<int:material_id>')
@login_required
def assistant_view(material_id):
    material = Material.query.get_or_404(material_id)
    ensure_material_chunks(material)
    
    # Get or create chat session
    session = AIChatSession.query.filter_by(
        material_id=material.id, 
        user_id=current_user.id
    ).first()
    
    if not session:
        session = AIChatSession(material_id=material.id, user_id=current_user.id)
        db.session.add(session)
        db.session.commit()

    return render_template('ai/assistant.html', material=material, session=session)

@ai_assistant.route('/chat/<int:material_id>', methods=['POST'])
@login_required
def chat(material_id):
    material = Material.query.get_or_404(material_id)
    chunks = ensure_material_chunks(material)

    data = request.get_json() or {}
    question = data.get('question', '').strip()
    if not question:
        return jsonify({'error': 'Please provide a valid question.'}), 400

    session = AIChatSession.query.filter_by(
        material_id=material.id, 
        user_id=current_user.id
    ).first()
    
    if not session:
        session = AIChatSession(material_id=material.id, user_id=current_user.id)
        db.session.add(session)
        db.session.commit()

    # Record student question
    user_msg = AIChatMessage(
        session_id=session.id,
        role='user',
        content=question
    )
    db.session.add(user_msg)
    db.session.commit()

    # Generate grounded response
    result = AIEngine.ask_document(question, chunks, document_title=material.title)

    # Record assistant answer with citations
    ai_msg = AIChatMessage(
        session_id=session.id,
        role='assistant',
        content=result['answer'],
        citations_json=json.dumps(result['citations'])
    )
    db.session.add(ai_msg)
    db.session.commit()

    return jsonify({
        'answer': result['answer'],
        'citations': result['citations'],
        'is_grounded': result['is_grounded'],
        'provider': result['provider'],
        'message_id': ai_msg.id
    })

@ai_assistant.route('/history/<int:material_id>')
@login_required
def history(material_id):
    session = AIChatSession.query.filter_by(
        material_id=material_id, 
        user_id=current_user.id
    ).first()
    
    if not session:
        return jsonify({'messages': []})

    messages = []
    for m in session.messages:
        messages.append({
            'id': m.id,
            'role': m.role,
            'content': m.content,
            'citations': m.citations,
            'created_at': m.created_at.strftime('%I:%M %p')
        })

    return jsonify({'messages': messages})

@ai_assistant.route('/history/<int:material_id>', methods=['DELETE'])
@login_required
def clear_history(material_id):
    session = AIChatSession.query.filter_by(
        material_id=material_id, 
        user_id=current_user.id
    ).first()
    
    if session:
        db.session.delete(session)
        db.session.commit()
        
    return jsonify({'success': True, 'message': 'Chat history cleared successfully.'})

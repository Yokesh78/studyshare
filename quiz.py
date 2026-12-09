import json
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from models import db, Material, Quiz, QuizQuestion, QuizAttempt, QuizAnswer
from ai_assistant import ensure_material_chunks
from services.ai_engine import AIEngine

quiz = Blueprint('quiz', __name__, url_prefix='/quiz')

@quiz.route('/generate/<int:material_id>', methods=['GET'])
@login_required
def generate_view(material_id):
    material = Material.query.get_or_404(material_id)
    return render_template('quiz/generate.html', material=material)

@quiz.route('/create/<int:material_id>', methods=['POST'])
@login_required
def create_quiz(material_id):
    material = Material.query.get_or_404(material_id)
    chunks = ensure_material_chunks(material)

    difficulty = request.form.get('difficulty', 'medium')
    try:
        num_questions = int(request.form.get('num_questions', 5))
    except ValueError:
        num_questions = 5

    generated_questions = AIEngine.generate_quiz(
        chunks, 
        document_title=material.title, 
        num_questions=num_questions, 
        difficulty=difficulty
    )

    if not generated_questions:
        flash('Could not extract sufficient concept statements from this document to generate questions. Please ensure the document has readable text.', 'warning')
        return redirect(url_for('materials.material_detail', id=material.id))

    new_quiz = Quiz(
        material_id=material.id,
        created_by=current_user.id,
        title=f"Practice Quiz: {material.title}",
        difficulty=difficulty,
        num_questions=len(generated_questions)
    )
    db.session.add(new_quiz)
    db.session.flush()

    for q in generated_questions:
        question_obj = QuizQuestion(
            quiz_id=new_quiz.id,
            question_text=q['question_text'],
            question_type=q['question_type'],
            options_json=json.dumps(q['options']),
            correct_answer=q['correct_answer'],
            explanation=q['explanation']
        )
        db.session.add(question_obj)

    db.session.commit()
    flash(f"Successfully generated a {len(generated_questions)}-question quiz!", 'success')
    return redirect(url_for('quiz.take_quiz', quiz_id=new_quiz.id))

@quiz.route('/take/<int:quiz_id>')
@login_required
def take_quiz(quiz_id):
    quiz_obj = Quiz.query.get_or_404(quiz_id)
    return render_template('quiz/take.html', quiz=quiz_obj)

@quiz.route('/submit/<int:quiz_id>', methods=['POST'])
@login_required
def submit_quiz(quiz_id):
    quiz_obj = Quiz.query.get_or_404(quiz_id)
    questions = quiz_obj.questions

    score = 0
    attempt = QuizAttempt(
        quiz_id=quiz_obj.id,
        user_id=current_user.id,
        score=0,
        total_questions=len(questions)
    )
    db.session.add(attempt)
    db.session.flush()

    for q in questions:
        user_ans = request.form.get(f'question_{q.id}', '').strip()
        is_correct = False
        
        if q.question_type == 'mcq' or q.question_type == 'true_false':
            if user_ans.lower() == q.correct_answer.strip().lower():
                is_correct = True
                score += 1
        elif q.question_type == 'fill_blank':
            # Case-insensitive partial tolerance
            clean_correct = q.correct_answer.strip().lower()
            clean_user = user_ans.lower()
            if clean_correct in clean_user or clean_user in clean_correct and len(clean_user) >= 3:
                is_correct = True
                score += 1

        ans_obj = QuizAnswer(
            attempt_id=attempt.id,
            question_id=q.id,
            user_answer=user_ans or "No answer provided",
            is_correct=is_correct,
            explanation=q.explanation
        )
        db.session.add(ans_obj)

    attempt.score = score
    db.session.commit()

    return redirect(url_for('quiz.results', attempt_id=attempt.id))

@quiz.route('/results/<int:attempt_id>')
@login_required
def results(attempt_id):
    attempt = QuizAttempt.query.get_or_404(attempt_id)
    if attempt.user_id != current_user.id and current_user.role != 'admin':
        flash('Unauthorized to view this quiz attempt.', 'danger')
        return redirect(url_for('dashboard'))

    return render_template('quiz/results.html', attempt=attempt)

@quiz.route('/history')
@login_required
def history():
    attempts = QuizAttempt.query.filter_by(user_id=current_user.id).order_by(QuizAttempt.completed_at.desc()).all()
    total_quizzes = len(attempts)
    avg_score = round(sum(a.percentage for a in attempts) / max(1, total_quizzes), 1) if attempts else 0.0
    return render_template('quiz/history.html', attempts=attempts, total_quizzes=total_quizzes, avg_score=avg_score)

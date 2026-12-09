from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import json

db = SQLAlchemy()

# ==============================================================================
# Core User & Curriculum Models (Preserved from StudyShare 1.0)
# ==============================================================================

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    department = db.Column(db.String(50))
    role = db.Column(db.String(20), default='student')  # 'student', 'teacher', 'admin'
    register_number = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)


class Department(db.Model):
    __tablename__ = 'departments'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    code = db.Column(db.String(10), unique=True, nullable=False)
    
    subjects = db.relationship('Subject', backref='department', lazy=True)


class Subject(db.Model):
    __tablename__ = 'subjects'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'), nullable=False)
    semester = db.Column(db.Integer, nullable=False)
    
    materials = db.relationship('Material', backref='subject', lazy=True)
    question_papers = db.relationship('QuestionPaper', backref='subject', lazy=True)
    gap_requirements = db.relationship('ResourceGapRequirement', backref='subject', lazy=True)
    doubts = db.relationship('Doubt', backref='subject', lazy=True)
    doubt_clusters = db.relationship('DoubtCluster', backref='subject', lazy=True)


class Material(db.Model):
    __tablename__ = 'materials'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_type = db.Column(db.String(10))
    file_size = db.Column(db.Integer)
    uploaded_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='pending')  # 'pending', 'approved', 'rejected'
    download_count = db.Column(db.Integer, default=0)
    unit = db.Column(db.Integer)
    is_verified = db.Column(db.Boolean, default=False)
    file_hash = db.Column(db.String(64))  # MD5/SHA256 for duplicate detection

    uploader = db.relationship('User', backref=db.backref('materials', lazy=True))
    ratings = db.relationship('Rating', backref='material', lazy=True, cascade="all, delete-orphan")
    favourites = db.relationship('Favourite', backref='material', lazy=True, cascade="all, delete-orphan")
    chunks = db.relationship('DocumentChunk', backref='material', lazy=True, cascade="all, delete-orphan")
    quizzes = db.relationship('Quiz', backref='material', lazy=True, cascade="all, delete-orphan")
    chat_sessions = db.relationship('AIChatSession', backref='material', lazy=True, cascade="all, delete-orphan")
    annotations = db.relationship('CollaborativeAnnotation', backref='material', lazy=True, cascade="all, delete-orphan")
    trust_score = db.relationship('TrustScore', backref='material', uselist=False, cascade="all, delete-orphan")
    ocr_record = db.relationship('OCRRecord', backref='material', uselist=False, cascade="all, delete-orphan")

    @property
    def average_rating(self):
        if not self.ratings:
            return 0.0
        return sum(r.score for r in self.ratings) / len(self.ratings)

    @property
    def trust_score_val(self):
        if self.trust_score:
            return self.trust_score.overall_score
        return 75 if self.status == 'approved' else 50


class Rating(db.Model):
    __tablename__ = 'ratings'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    score = db.Column(db.Integer, nullable=False)
    comment = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('ratings', lazy=True))

    __table_args__ = (db.UniqueConstraint('material_id', 'user_id', name='uq_rating'),)


class Favourite(db.Model):
    __tablename__ = 'favourites'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    user = db.relationship('User', backref=db.backref('favourites', lazy=True))

    __table_args__ = (db.UniqueConstraint('material_id', 'user_id', name='uq_favourite'),)


# ==============================================================================
# Module A & F: Document Processing, Chunks & OCR
# ==============================================================================

class DocumentChunk(db.Model):
    __tablename__ = 'document_chunks'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False)
    chunk_index = db.Column(db.Integer, nullable=False)
    page_number = db.Column(db.Integer, default=1)
    content = db.Column(db.Text, nullable=False)
    token_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class OCRRecord(db.Model):
    __tablename__ = 'ocr_records'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), unique=True, nullable=False)
    extracted_text = db.Column(db.Text, nullable=False)
    is_handwritten = db.Column(db.Boolean, default=False)
    confidence_score = db.Column(db.Float, default=85.0)
    manually_corrected = db.Column(db.Boolean, default=False)
    corrected_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ==============================================================================
# Module A: AI Document Assistant & Conversations
# ==============================================================================

class AIChatSession(db.Model):
    __tablename__ = 'ai_chat_sessions'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('chat_sessions', lazy=True))
    messages = db.relationship('AIChatMessage', backref='session', lazy=True, cascade="all, delete-orphan", order_by="AIChatMessage.created_at")


class AIChatMessage(db.Model):
    __tablename__ = 'ai_chat_messages'
    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('ai_chat_sessions.id'), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # 'user', 'assistant'
    content = db.Column(db.Text, nullable=False)
    citations_json = db.Column(db.Text)  # JSON string of [{page_number: int, snippet: str}]
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    @property
    def citations(self):
        if self.citations_json:
            try:
                return json.loads(self.citations_json)
            except Exception:
                return []
        return []


# ==============================================================================
# Module B: Automatic Quiz Generator & Student Performance
# ==============================================================================

class Quiz(db.Model):
    __tablename__ = 'quizzes'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    difficulty = db.Column(db.String(20), default='medium')  # 'easy', 'medium', 'hard'
    num_questions = db.Column(db.Integer, default=5)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    creator = db.relationship('User', backref=db.backref('created_quizzes', lazy=True))
    questions = db.relationship('QuizQuestion', backref='quiz', lazy=True, cascade="all, delete-orphan")
    attempts = db.relationship('QuizAttempt', backref='quiz', lazy=True, cascade="all, delete-orphan")


class QuizQuestion(db.Model):
    __tablename__ = 'quiz_questions'
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    question_type = db.Column(db.String(30), default='mcq')  # 'mcq', 'true_false', 'fill_blank', 'short_answer'
    options_json = db.Column(db.Text)  # JSON array for MCQ choices
    correct_answer = db.Column(db.Text, nullable=False)
    explanation = db.Column(db.Text)

    @property
    def options(self):
        if self.options_json:
            try:
                return json.loads(self.options_json)
            except Exception:
                return []
        return []


class QuizAttempt(db.Model):
    __tablename__ = 'quiz_attempts'
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    score = db.Column(db.Integer, nullable=False)
    total_questions = db.Column(db.Integer, nullable=False)
    completed_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('quiz_attempts', lazy=True))
    answers = db.relationship('QuizAnswer', backref='attempt', lazy=True, cascade="all, delete-orphan")

    @property
    def percentage(self):
        if self.total_questions > 0:
            return round((self.score / self.total_questions) * 100, 1)
        return 0.0


class QuizAnswer(db.Model):
    __tablename__ = 'quiz_answers'
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('quiz_attempts.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('quiz_questions.id'), nullable=False)
    user_answer = db.Column(db.Text)
    is_correct = db.Column(db.Boolean, default=False)
    explanation = db.Column(db.Text)

    question = db.relationship('QuizQuestion')


# ==============================================================================
# Module C: Question Paper Intelligence (PYQs)
# ==============================================================================

class QuestionPaper(db.Model):
    __tablename__ = 'question_papers'
    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    year = db.Column(db.Integer, nullable=False)
    exam_term = db.Column(db.String(50), default='Semester End Exam')  # e.g., 'Nov/Dec', 'Apr/May'
    file_path = db.Column(db.String(500), nullable=False)
    uploaded_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='approved')

    uploader = db.relationship('User', backref=db.backref('uploaded_pyqs', lazy=True))
    questions = db.relationship('ExamQuestion', backref='paper', lazy=True, cascade="all, delete-orphan")


class ExamQuestion(db.Model):
    __tablename__ = 'exam_questions'
    id = db.Column(db.Integer, primary_key=True)
    paper_id = db.Column(db.Integer, db.ForeignKey('question_papers.id'), nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    unit = db.Column(db.Integer)
    topic = db.Column(db.String(100))
    marks = db.Column(db.Integer, default=10)
    repetition_count = db.Column(db.Integer, default=1)
    cluster_tag = db.Column(db.String(100))


# ==============================================================================
# Module D & E: Resource Gap Detector & Trust Scores
# ==============================================================================

class ResourceGapRequirement(db.Model):
    __tablename__ = 'resource_gap_requirements'
    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    unit = db.Column(db.Integer, nullable=False)
    min_notes = db.Column(db.Integer, default=2)
    min_pyqs = db.Column(db.Integer, default=1)
    min_verified = db.Column(db.Integer, default=1)


class TrustScore(db.Model):
    __tablename__ = 'trust_scores'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), unique=True, nullable=False)
    overall_score = db.Column(db.Integer, default=80)  # 0 to 100
    verification_score = db.Column(db.Integer, default=20)  # Max 30
    readability_score = db.Column(db.Integer, default=20)   # Max 20
    completeness_score = db.Column(db.Integer, default=20)  # Max 20
    feedback_score = db.Column(db.Integer, default=20)      # Max 20
    duplicate_score = db.Column(db.Integer, default=0)      # 0 or negative penalty
    breakdown_json = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @property
    def breakdown(self):
        if self.breakdown_json:
            try:
                return json.loads(self.breakdown_json)
            except Exception:
                return {}
        return {}


# ==============================================================================
# Module H: Collaborative Notes & Annotations
# ==============================================================================

class CollaborativeAnnotation(db.Model):
    __tablename__ = 'collaborative_annotations'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    page_number = db.Column(db.Integer, default=1)
    selected_text = db.Column(db.Text)
    annotation_type = db.Column(db.String(30), default='explanation')  # 'explanation', 'comment', 'report_error', 'correction'
    content = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), default='active')  # 'active', 'flagged', 'resolved'
    upvotes = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('annotations', lazy=True))


# ==============================================================================
# Module I: Doubts & Doubt Clustering
# ==============================================================================

class DoubtCluster(db.Model):
    __tablename__ = 'doubt_clusters'
    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    topic_name = db.Column(db.String(150), nullable=False)
    unit = db.Column(db.Integer, default=1)
    doubt_count = db.Column(db.Integer, default=1)
    teacher_response = db.Column(db.Text)
    answered_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    teacher = db.relationship('User', foreign_keys=[answered_by])
    doubts = db.relationship('Doubt', backref='cluster', lazy=True)


class Doubt(db.Model):
    __tablename__ = 'doubts'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    unit = db.Column(db.Integer, default=1)
    question_text = db.Column(db.Text, nullable=False)
    cluster_id = db.Column(db.Integer, db.ForeignKey('doubt_clusters.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('doubts', lazy=True))


# ==============================================================================
# Module J: Cross-Document Concept Finder & Knowledge Graph
# ==============================================================================

class ConceptNode(db.Model):
    __tablename__ = 'concept_nodes'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.Text)
    subjects_json = db.Column(db.Text)  # JSON array of subject names
    materials_json = db.Column(db.Text) # JSON array of material IDs

    @property
    def subjects(self):
        if self.subjects_json:
            try:
                return json.loads(self.subjects_json)
            except Exception:
                return []
        return []

    @property
    def materials(self):
        if self.materials_json:
            try:
                return json.loads(self.materials_json)
            except Exception:
                return []
        return []


class ConceptLink(db.Model):
    __tablename__ = 'concept_links'
    id = db.Column(db.Integer, primary_key=True)
    source_id = db.Column(db.Integer, db.ForeignKey('concept_nodes.id'), nullable=False)
    target_id = db.Column(db.Integer, db.ForeignKey('concept_nodes.id'), nullable=False)
    relationship_type = db.Column(db.String(50), default='prerequisite')  # 'prerequisite', 'application', 'related'
    strength = db.Column(db.Float, default=1.0)

    source = db.relationship('ConceptNode', foreign_keys=[source_id], backref=db.backref('outgoing_links', lazy=True))
    target = db.relationship('ConceptNode', foreign_keys=[target_id], backref=db.backref('incoming_links', lazy=True))


# ==============================================================================
# Notifications
# ==============================================================================

class Notification(db.Model):
    __tablename__ = 'notifications'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    link = db.Column(db.String(250))
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('notifications', lazy=True, order_by="desc(Notification.created_at)"))

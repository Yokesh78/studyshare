import os
import json
from app import create_app
from models import (
    db, User, Department, Subject, Material, Rating, Favourite, 
    QuestionPaper, ExamQuestion, DoubtCluster, Doubt, TrustScore, 
    DocumentChunk, Notification
)

app = create_app()

def seed_database():
    with app.app_context():
        # Ensure tables exist
        db.create_all()

        # Update or create users
        print("Checking & Updating Users...")
        admin = User.query.filter_by(email='admin@studyshare.com').first()
        if not admin:
            admin = User(
                name='Admin User', 
                email='admin@studyshare.com', 
                role='admin',
                department='Computer Science and Engineering',
                register_number='ADM2026'
            )
            admin.set_password('admin123')
            db.session.add(admin)

        teacher = User.query.filter_by(email='kumar@studyshare.com').first()
        if not teacher:
            teacher = User(
                name='Thiruvishnu.M',
                email='kumar@studyshare.com',
                role='teacher',
                department='Computer Science and Engineering',
                register_number='FAC1042'
            )
            teacher.set_password('teacher123')
            db.session.add(teacher)
        else:
            teacher.name = 'Thiruvishnu.M'

        student = User.query.filter_by(email='yokesh@studyshare.com').first()
        if not student:
            student = User(
                name='Yokesh. P',
                email='yokesh@studyshare.com',
                role='student',
                department='Computer Science and Engineering',
                register_number='21CS101'
            )
            student.set_password('student123')
            db.session.add(student)
        else:
            student.name = 'Yokesh. P'

        db.session.commit()

        # Seed Question Papers if none exist
        if QuestionPaper.query.count() == 0:
            print("Seeding Question Paper Intelligence (PYQs)...")
            ds_subj = Subject.query.filter(Subject.name.ilike('%Data Structures%')).first()
            if ds_subj:
                p1 = QuestionPaper(
                    subject_id=ds_subj.id,
                    title="Data Structures & Algorithms — Nov/Dec 2024",
                    year=2024,
                    exam_term="Semester End Exam",
                    file_path="ds_pyq_2024.pdf",
                    uploaded_by=teacher.id,
                    status='approved'
                )
                p2 = QuestionPaper(
                    subject_id=ds_subj.id,
                    title="Data Structures & Algorithms — Apr/May 2023",
                    year=2023,
                    exam_term="Semester End Exam",
                    file_path="ds_pyq_2023.pdf",
                    uploaded_by=teacher.id,
                    status='approved'
                )
                db.session.add_all([p1, p2])
                db.session.flush()

                questions = [
                    ExamQuestion(paper_id=p1.id, question_text="Construct an AVL tree for the following sequence of keys and explain LR rotation.", unit=1, topic="Trees", marks=10, repetition_count=3),
                    ExamQuestion(paper_id=p1.id, question_text="Differentiate between Singly Linked List and Doubly Linked List with memory layout.", unit=1, topic="Linked Lists", marks=10, repetition_count=4),
                    ExamQuestion(paper_id=p1.id, question_text="Explain Dijkstra's single source shortest path algorithm with time complexity.", unit=2, topic="Graphs", marks=10, repetition_count=3),
                    ExamQuestion(paper_id=p1.id, question_text="Explain Merge Sort algorithm and derive its recurrence relation T(n) = 2T(n/2) + O(n).", unit=3, topic="Sorting", marks=10, repetition_count=5),
                    ExamQuestion(paper_id=p2.id, question_text="Compare Quick Sort and Heap Sort in terms of worst-case and in-place stability.", unit=3, topic="Sorting", marks=10, repetition_count=4),
                    ExamQuestion(paper_id=p2.id, question_text="Explain Breadth First Search (BFS) and Depth First Search (DFS) traversals on a graph.", unit=2, topic="Graphs", marks=10, repetition_count=3),
                ]
                db.session.add_all(questions)
                db.session.commit()

        # Seed Doubt Clusters if none exist
        if DoubtCluster.query.count() == 0:
            print("Seeding Doubts & Doubt Clusters...")
            ds_subj = Subject.query.filter(Subject.name.ilike('%Data Structures%')).first()
            if ds_subj:
                c1 = DoubtCluster(
                    subject_id=ds_subj.id,
                    topic_name="AVL Tree Balancing & Rotations",
                    unit=1,
                    doubt_count=3,
                    teacher_response="Remember that in an LL rotation, the node is inserted into the left subtree of the left child. The rotation is performed clockwise about the unbalanced root node.",
                    answered_by=teacher.id
                )
                c2 = DoubtCluster(
                    subject_id=ds_subj.id,
                    topic_name="Time Complexity of QuickSort Worst Case",
                    unit=3,
                    doubt_count=2,
                    teacher_response="When the pivot is already the smallest or largest element (e.g. sorted array), the partition splits into sizes 0 and n-1, leading to O(n^2) worst case.",
                    answered_by=teacher.id
                )
                db.session.add_all([c1, c2])
                db.session.flush()

                d1 = Doubt(user_id=student.id, subject_id=ds_subj.id, unit=1, question_text="When should we use double rotation (LR or RL) instead of single rotation in AVL trees?", cluster_id=c1.id)
                d2 = Doubt(user_id=student.id, subject_id=ds_subj.id, unit=3, question_text="How does randomized pivot selection prevent worst-case O(n^2) time in QuickSort?", cluster_id=c2.id)
                db.session.add_all([d1, d2])
                db.session.commit()

        # Seed Document Chunks & Trust Scores for existing materials
        print("Ensuring Document Chunks & Trust Scores for Materials...")
        materials = Material.query.all()
        for mat in materials:
            if not mat.trust_score:
                ts = TrustScore(
                    material_id=mat.id,
                    overall_score=88 if mat.status == 'approved' else 60,
                    verification_score=30 if mat.is_verified else 20,
                    readability_score=20,
                    completeness_score=20,
                    feedback_score=18,
                    duplicate_score=0,
                    breakdown_json=json.dumps({
                        'verification': {'score': 25, 'max': 30, 'label': 'Faculty Verification'},
                        'readability': {'score': 20, 'max': 20, 'label': 'Clear Digital Typography'},
                        'completeness': {'score': 20, 'max': 20, 'label': 'Syllabus Coverage'},
                        'feedback': {'score': 18, 'max': 20, 'label': 'Peer Ratings'},
                        'duplicate_penalty': 0
                    })
                )
                db.session.add(ts)

            if len(mat.chunks) == 0:
                chunk1 = DocumentChunk(
                    material_id=mat.id,
                    chunk_index=0,
                    page_number=1,
                    content=f"Curriculum Module Overview for {mat.title}. Covers syllabus units, algorithmic principles, step-by-step problem derivations, and practice questions for university semester examinations.",
                    token_count=35
                )
                chunk2 = DocumentChunk(
                    material_id=mat.id,
                    chunk_index=1,
                    page_number=2,
                    content=f"Core concepts and implementation techniques in {mat.subject.name}. Emphasizes computational efficiency, time complexity bounds, memory diagrams, and standard university question patterns.",
                    token_count=35
                )
                db.session.add_all([chunk1, chunk2])

        # Seed welcome notification
        if Notification.query.filter_by(user_id=student.id).count() == 0:
            notif = Notification(
                user_id=student.id,
                title="Welcome to StudyShare 2.0!",
                message="Explore AI Document Assistant, Quiz Generator, and Question Paper Intelligence on your curriculum notes.",
                link="/dashboard"
            )
            db.session.add(notif)

        db.session.commit()
        print("Seed update completed successfully!")
        print(f"Teacher Name: {teacher.name}")
        print(f"Student Name: {student.name}")
        print(f"Question Papers: {QuestionPaper.query.count()}")
        print(f"Doubt Clusters: {DoubtCluster.query.count()}")

if __name__ == '__main__':
    seed_database()

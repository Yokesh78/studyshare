import re
from collections import Counter

class IntelligenceEngine:
    # ==========================================================================
    # Module C: Question Paper Intelligence
    # ==========================================================================
    @staticmethod
    def extract_and_analyze_pyq(text, subject_name="Subject"):
        """
        Parse examination paper text into distinct questions, units, and topics.
        """
        # Look for standard university exam question patterns (e.g., '1. (a)', 'Q2.', 'Unit - I')
        raw_lines = [l.strip() for l in text.split('\n') if l.strip()]
        questions = []
        current_unit = 1

        for line in raw_lines:
            unit_match = re.search(r'unit\s*[-:]?\s*([1-5ivx]+)', line, re.IGNORECASE)
            if unit_match:
                u_str = unit_match.group(1).lower()
                roman_map = {'i': 1, 'ii': 2, 'iii': 3, 'iv': 4, 'v': 5}
                current_unit = roman_map.get(u_str, int(u_str) if u_str.isdigit() else 1)
                continue

            q_match = re.match(r'^(?:q(?:uestion)?\s*)?(\d{1,2})[\.\)]\s*(.*)', line, re.IGNORECASE)
            if q_match and len(line) > 15:
                q_text = q_match.group(2) if q_match.group(2) else line
                # Detect topic keyword
                topic = "General Concepts"
                words = [w.capitalize() for w in re.findall(r'\b[a-zA-Z]{4,}\b', q_text)]
                if words:
                    topic = words[0]

                questions.append({
                    'question_text': q_text,
                    'unit': current_unit,
                    'topic': topic,
                    'marks': 10
                })

        return questions

    @staticmethod
    def compute_pyq_analytics(exam_questions):
        """
        Compute topic frequency, unit distribution, and repeated question indicators.
        """
        if not exam_questions:
            return {
                'topic_frequencies': [],
                'unit_distribution': {f"Unit {i}": 0 for i in range(1, 6)},
                'repeated_questions': [],
                'total_questions': 0
            }

        topics = [q.topic for q in exam_questions if q.topic]
        topic_counts = Counter(topics).most_common(8)

        unit_dist = {f"Unit {i}": 0 for i in range(1, 6)}
        for q in exam_questions:
            unit_key = f"Unit {q.unit if q.unit and 1 <= q.unit <= 5 else 1}"
            unit_dist[unit_key] = unit_dist.get(unit_key, 0) + 1

        # Detect repeated or high-frequency questions
        repeated = [q for q in exam_questions if q.repetition_count and q.repetition_count > 1]
        if not repeated and len(exam_questions) > 2:
            repeated = exam_questions[:3]

        return {
            'topic_frequencies': [{'topic': t, 'count': c} for t, c in topic_counts],
            'unit_distribution': unit_dist,
            'repeated_questions': repeated,
            'total_questions': len(exam_questions)
        }

    # ==========================================================================
    # Module D: Academic Resource Gap Detector
    # ==========================================================================
    @staticmethod
    def calculate_unit_gap(materials, pyqs, unit_number=1, requirements=None):
        """
        Transparent mathematical coverage formula:
        - Notes Coverage (40%): target min 2 approved notes -> (actual/2)*40
        - PYQ Coverage (30%): target min 1 PYQ -> (actual/1)*30
        - Verification Coverage (30%): target min 1 teacher-verified note -> (actual/1)*30
        """
        min_notes = requirements.min_notes if requirements else 2
        min_pyqs = requirements.min_pyqs if requirements else 1
        min_verified = requirements.min_verified if requirements else 1

        unit_materials = [m for m in materials if m.unit == unit_number and m.status == 'approved']
        unit_pyqs = [p for p in pyqs if any(q.unit == unit_number for q in p.questions)]
        verified_materials = [m for m in unit_materials if m.is_verified or (m.uploader and m.uploader.role in ['teacher', 'admin'])]

        notes_pct = min(1.0, len(unit_materials) / max(1, min_notes)) * 40.0
        pyqs_pct = min(1.0, len(unit_pyqs) / max(1, min_pyqs)) * 30.0
        verified_pct = min(1.0, len(verified_materials) / max(1, min_verified)) * 30.0

        total_coverage = round(notes_pct + pyqs_pct + verified_pct)

        missing = []
        if len(unit_materials) < min_notes:
            missing.append(f"Needs {min_notes - len(unit_materials)} more lecture note(s)")
        if len(unit_pyqs) < min_pyqs:
            missing.append("Missing previous-year exam question papers")
        if len(verified_materials) < min_verified:
            missing.append("Needs teacher verification review")

        status_class = "success" if total_coverage >= 75 else ("warning" if total_coverage >= 40 else "danger")

        return {
            'unit': unit_number,
            'coverage_percentage': total_coverage,
            'status_class': status_class,
            'materials_count': len(unit_materials),
            'pyqs_count': len(unit_pyqs),
            'verified_count': len(verified_materials),
            'missing_items': missing
        }

    # ==========================================================================
    # Module E: Resource Trust Score (0 - 100)
    # ==========================================================================
    @staticmethod
    def calculate_trust_score(material, readability_score=20, is_duplicate=False):
        """
        Transparent 100-point quality score:
        - Verification (Max 30)
        - Readability & Formatting (Max 20)
        - Content Completeness (Max 20)
        - Peer Ratings & Feedback (Max 20)
        - Duplicate Penalty (0 or -30)
        """
        # 1. Verification (30)
        verification_pts = 0
        if material.is_verified:
            verification_pts = 30
        elif material.uploader and material.uploader.role in ['teacher', 'admin']:
            verification_pts = 25
        elif material.status == 'approved':
            verification_pts = 15

        # 2. Readability (20)
        readability_pts = min(20, max(5, readability_score))

        # 3. Completeness (20)
        completeness_pts = 15
        if material.description and len(material.description) > 30:
            completeness_pts += 3
        if material.unit:
            completeness_pts += 2

        # 4. Peer Feedback (20)
        feedback_pts = 12
        if material.ratings:
            avg = material.average_rating
            feedback_pts = min(20, round((avg / 5.0) * 20))

        # 5. Duplicate Penalty
        duplicate_penalty = -30 if is_duplicate else 0

        overall = max(0, min(100, verification_pts + readability_pts + completeness_pts + feedback_pts + duplicate_penalty))

        breakdown = {
            'verification': {'score': verification_pts, 'max': 30, 'label': 'Faculty & Admin Verification'},
            'readability': {'score': readability_pts, 'max': 20, 'label': 'Document Readability & OCR Clarity'},
            'completeness': {'score': completeness_pts, 'max': 20, 'label': 'Syllabus & Metadata Completeness'},
            'feedback': {'score': feedback_pts, 'max': 20, 'label': 'Student Peer Reviews & Ratings'},
            'duplicate_penalty': duplicate_penalty
        }

        return overall, breakdown

    # ==========================================================================
    # Module I: Doubt Clustering Algorithm
    # ==========================================================================
    @staticmethod
    def cluster_doubts(doubts):
        """
        Group student questions by topic and keyword overlap.
        """
        clusters = {}
        for d in doubts:
            words = [w.lower() for w in re.findall(r'\b[a-zA-Z]{4,}\b', d.question_text)]
            key_topic = words[0].capitalize() if words else "General Clarification"
            if key_topic not in clusters:
                clusters[key_topic] = []
            clusters[key_topic].append(d)

        return clusters

    # ==========================================================================
    # Module J: Cross-Document Concept Relationships
    # ==========================================================================
    @staticmethod
    def get_curriculum_concept_graph():
        """
        Construct pre-mapped verified academic concept relationships across subjects.
        """
        return [
            {
                'id': 1,
                'name': 'Recursion & Dynamic Programming',
                'description': 'Foundational computational technique dividing problems into overlapping subproblems.',
                'subjects': ['Data Structures and Algorithms', 'Python Programming', 'Design and Analysis of Algorithms'],
                'connections': ['Tree Traversals', 'Graph Shortest Paths', 'Backtracking']
            },
            {
                'id': 2,
                'name': 'Memory Management & Paging',
                'description': 'Hardware and OS mechanism storing and retrieving data from secondary storage for main memory.',
                'subjects': ['Operating Systems', 'Computer Architecture', 'Systems Programming'],
                'connections': ['Virtual Memory', 'Cache Coherence', 'Process Scheduling']
            },
            {
                'id': 3,
                'name': 'Relational Schema Normalization',
                'description': 'Database design technique organizing tables to minimize data redundancy and dependency.',
                'subjects': ['Database Management Systems', 'Software Engineering', 'Enterprise Web Development'],
                'connections': ['ACID Transactions', 'Functional Dependencies', 'B-Trees & Indexing']
            },
            {
                'id': 4,
                'name': 'Packet Switching & TCP Congestion Control',
                'description': 'Network transport protocol ensuring reliable byte-stream transmission across routing fabrics.',
                'subjects': ['Computer Networks', 'Distributed Systems', 'Cloud Computing'],
                'connections': ['OSI 7-Layer Model', 'Socket API', 'Latency Optimization']
            }
        ]

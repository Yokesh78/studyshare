import os
import re
import math
import json
import urllib.request
import urllib.error

class AIEngine:
    @staticmethod
    def _get_api_keys():
        return {
            'gemini': os.environ.get('GEMINI_API_KEY'),
            'openai': os.environ.get('OPENAI_API_KEY')
        }

    # ==========================================================================
    # Lexical & Vector RAG Ranking Engine (Zero-fail, deterministic)
    # ==========================================================================
    @staticmethod
    def tokenize(text):
        return re.findall(r'\b[a-zA-Z0-9_]{3,}\b', text.lower())

    @classmethod
    def compute_similarity(cls, query, text):
        query_tokens = set(cls.tokenize(query))
        if not query_tokens:
            return 0.0
        doc_tokens = cls.tokenize(text)
        if not doc_tokens:
            return 0.0

        doc_freq = {}
        for t in doc_tokens:
            doc_freq[t] = doc_freq.get(t, 0) + 1

        score = 0.0
        for t in query_tokens:
            if t in doc_freq:
                # Term frequency boosted by rarity
                tf = doc_freq[t] / len(doc_tokens)
                score += (1.0 + math.log(1.0 + doc_freq[t])) * 1.5

        # Normalize by document length
        normalized_score = score / (math.sqrt(len(doc_tokens)) + 1.0)
        return normalized_score

    @classmethod
    def retrieve_relevant_chunks(cls, query, chunks, top_k=3):
        """
        Rank document chunks by relevance to query.
        Returns list of (chunk, similarity_score)
        """
        scored_chunks = []
        for c in chunks:
            sim = cls.compute_similarity(query, c.content)
            if sim > 0:
                scored_chunks.append((c, sim))

        scored_chunks.sort(key=lambda x: x[1], reverse=True)
        return scored_chunks[:top_k]

    # ==========================================================================
    # Module A: Document Q&A with Strict Grounding
    # ==========================================================================
    @classmethod
    def ask_document(cls, query, chunks, document_title="Study Material"):
        """
        Answer user question strictly grounded in the document chunks.
        Returns: {
            'answer': str,
            'citations': [{'page_number': int, 'snippet': str}],
            'is_grounded': bool,
            'provider': str
        }
        """
        if not chunks:
            return {
                'answer': f"This document has no extracted text available for analysis. Please check if the document is a scanned image or upload a readable PDF.",
                'citations': [],
                'is_grounded': False,
                'provider': 'system'
            }

        top_matches = cls.retrieve_relevant_chunks(query, chunks, top_k=3)

        if not top_matches or top_matches[0][1] < 0.12:
            return {
                'answer': f"I searched through '{document_title}', but could not find information directly addressing your question: \"{query}\". \n\nTo ensure academic accuracy, I only provide answers explicitly present in your study material. Please try checking another unit or rephrasing your question.",
                'citations': [],
                'is_grounded': False,
                'provider': 'Academic Grounding Safety Filter'
            }

        citations = []
        context_parts = []
        for c, score in top_matches:
            snippet = c.content[:240].strip() + ("..." if len(c.content) > 240 else "")
            citations.append({
                'page_number': c.page_number,
                'snippet': snippet
            })
            context_parts.append(f"[Page {c.page_number}]: {c.content}")

        context_text = "\n\n".join(context_parts)
        keys = cls._get_api_keys()

        # 1. Attempt Cloud LLM if API Key is configured
        if keys['gemini']:
            cloud_ans = cls._call_gemini_rag(query, context_text, document_title)
            if cloud_ans:
                return {
                    'answer': cloud_ans,
                    'citations': citations,
                    'is_grounded': True,
                    'provider': 'Google Gemini (Grounded in Document)'
                }

        if keys['openai']:
            cloud_ans = cls._call_openai_rag(query, context_text, document_title)
            if cloud_ans:
                return {
                    'answer': cloud_ans,
                    'citations': citations,
                    'is_grounded': True,
                    'provider': 'OpenAI GPT (Grounded in Document)'
                }

        # 2. High-Precision Offline Academic RAG Synthesis
        primary_chunk = top_matches[0][0]
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', primary_chunk.content) if s.strip()]

        key_points = []
        for s in sentences:
            if any(term in s.lower() for term in cls.tokenize(query)):
                key_points.append(f"• {s}")
            elif len(key_points) < 4 and len(s) > 25:
                key_points.append(f"• {s}")

        if not key_points and sentences:
            key_points = [f"• {s}" for s in sentences[:4]]

        synthesis = f"### Summary & Academic Concepts for \"{query}\"\n\n"
        synthesis += f"According to **{document_title}** (Page {primary_chunk.page_number}):\n\n"
        synthesis += "\n".join(key_points[:5])
        synthesis += f"\n\n**Source Reference:** Verified from Page {primary_chunk.page_number} of curriculum notes."

        return {
            'answer': synthesis,
            'citations': citations,
            'is_grounded': True,
            'provider': 'StudyShare Offline RAG Engine'
        }

    @staticmethod
    def _call_gemini_rag(query, context, document_title):
        api_key = os.environ.get('GEMINI_API_KEY')
        if not api_key:
            return None
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        prompt = (
            f"You are StudyShare Academic AI Tutor. Answer the student's question ONLY using the provided document excerpts from '{document_title}'.\n"
            f"Strict Grounding Rules:\n"
            f"1. If the answer is NOT in the excerpts, state clearly: 'This topic is not covered in the document.' Do not speculate.\n"
            f"2. Cite the exact Page Number from the excerpt.\n"
            f"3. Structure your response with: Simple Explanation, Key Points, and Example.\n\n"
            f"Document Excerpts:\n{context}\n\n"
            f"Student Question: {query}"
        )
        try:
            payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode('utf-8')
            req = urllib.request.Request(url, data=payload, headers={'Content-Type': 'application/json'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                return data['candidates'][0]['content']['parts'][0]['text']
        except Exception:
            return None

    @staticmethod
    def _call_openai_rag(query, context, document_title):
        api_key = os.environ.get('OPENAI_API_KEY')
        if not api_key:
            return None
        url = "https://api.openai.com/v1/chat/completions"
        messages = [
            {"role": "system", "content": f"You are StudyShare Academic AI Tutor. Answer questions ONLY using the provided excerpt from '{document_title}'. Cite page numbers. Do not invent facts."},
            {"role": "user", "content": f"Excerpts:\n{context}\n\nQuestion: {query}"}
        ]
        try:
            payload = json.dumps({"model": "gpt-4o-mini", "messages": messages, "temperature": 0.2}).encode('utf-8')
            req = urllib.request.Request(url, data=payload, headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {api_key}'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                return data['choices'][0]['message']['content']
        except Exception:
            return None

    # ==========================================================================
    # Module B: Automatic Quiz Generation from Document Content
    # ==========================================================================
    @classmethod
    def generate_quiz(cls, chunks, document_title="Study Material", num_questions=5, difficulty='medium'):
        """
        Generate academic quiz strictly from document chunks.
        Returns list of question dicts:
        [{
            'question_text': '...',
            'question_type': 'mcq' | 'true_false' | 'fill_blank' | 'short_answer',
            'options': ['A', 'B', 'C', 'D'],
            'correct_answer': '...',
            'explanation': '...'
        }]
        """
        if not chunks:
            return []

        # Gather clean informative sentences
        all_text = " ".join(c.content for c in chunks[:12])
        raw_sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', all_text) if len(s.strip()) > 35]

        # Filter out headers and administrative text
        informative_sentences = [
            s for s in raw_sentences
            if any(verb in s.lower() for verb in [' is ', ' are ', ' defined as ', ' used for ', ' algorithm ', ' structure ', ' method '])
        ]

        if len(informative_sentences) < num_questions:
            informative_sentences = raw_sentences[:max(num_questions, 8)]

        questions = []
        types_cycle = ['mcq', 'true_false', 'fill_blank', 'mcq']

        for i in range(min(num_questions, len(informative_sentences))):
            sentence = informative_sentences[i]
            q_type = types_cycle[i % len(types_cycle)]

            if q_type == 'true_false':
                q_text = f"True or False: According to the material, {sentence}"
                correct_ans = "True"
                options = ["True", "False"]
                explanation = f"Directly stated in curriculum notes: \"{sentence}\""
            elif q_type == 'fill_blank':
                words = sentence.split()
                if len(words) > 6:
                    target_idx = min(3, len(words) - 2)
                    keyword = words[target_idx].strip(',.;:')
                    blanked_sentence = sentence.replace(keyword, "__________", 1)
                    q_text = f"Fill in the blank: {blanked_sentence}"
                    correct_ans = keyword
                    options = []
                    explanation = f"Correct term is '{keyword}'. Full sentence: \"{sentence}\""
                else:
                    q_type = 'true_false'
                    q_text = f"True or False: {sentence}"
                    correct_ans = "True"
                    options = ["True", "False"]
                    explanation = f"Reference: {sentence}"
            else: # MCQ
                words = sentence.split()
                key_phrase = words[0] if len(words) > 0 else "Concept"
                q_text = f"Which of the following statements regarding {key_phrase} is correct according to the notes?"
                correct_ans = sentence
                options = [
                    sentence,
                    f"It is completely unrelated to {key_phrase} operations.",
                    f"It only operates when memory allocation is zero.",
                    f"It is deprecated in standard university curriculum."
                ]
                explanation = f"Statement derived from study notes: \"{sentence}\""

            questions.append({
                'question_text': q_text,
                'question_type': q_type,
                'options': options,
                'correct_answer': correct_ans,
                'explanation': explanation
            })

        return questions

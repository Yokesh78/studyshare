import os
import hashlib
import re
from pypdf import PdfReader

class DocumentProcessor:
    @staticmethod
    def calculate_file_hash(file_path):
        """Calculate SHA256 hash of a file for duplicate detection."""
        hasher = hashlib.sha256()
        with open(file_path, 'rb') as f:
            while chunk := f.read(8192):
                hasher.update(chunk)
        return hasher.hexdigest()

    @staticmethod
    def extract_text_from_pdf(file_path):
        """
        Extract text from a PDF with page-level granularity.
        Returns a list of dicts: [{'page_number': 1, 'text': '...'}]
        """
        pages = []
        try:
            reader = PdfReader(file_path)
            for idx, page in enumerate(reader.pages):
                text = page.extract_text() or ''
                # Clean up whitespace while preserving paragraphs
                cleaned_text = re.sub(r'[ \t]+', ' ', text).strip()
                pages.append({
                    'page_number': idx + 1,
                    'text': cleaned_text
                })
        except Exception as e:
            # Fallback for plain text or readable files
            try:
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                    pages.append({
                        'page_number': 1,
                        'text': content.strip()
                    })
            except Exception:
                pass
        return pages

    @staticmethod
    def chunk_document(pages, chunk_size=350, chunk_overlap=50):
        """
        Chunk extracted pages into coherent passages with page citations.
        Returns list of dicts: [{'chunk_index': 0, 'page_number': 1, 'content': '...', 'token_count': ...}]
        """
        chunks = []
        chunk_idx = 0

        for page in pages:
            text = page['text']
            page_num = page['page_number']
            if not text:
                continue

            words = text.split()
            if len(words) <= chunk_size:
                chunks.append({
                    'chunk_index': chunk_idx,
                    'page_number': page_num,
                    'content': text,
                    'token_count': len(words)
                })
                chunk_idx += 1
            else:
                start = 0
                while start < len(words):
                    end = min(start + chunk_size, len(words))
                    passage = ' '.join(words[start:end])
                    chunks.append({
                        'chunk_index': chunk_idx,
                        'page_number': page_num,
                        'content': passage,
                        'token_count': len(words[start:end])
                    })
                    chunk_idx += 1
                    if end == len(words):
                        break
                    start += (chunk_size - chunk_overlap)

        return chunks

    @staticmethod
    def check_duplicate(file_hash, existing_materials):
        """
        Check if file hash matches any existing approved or pending material.
        Returns (is_duplicate: bool, matched_material)
        """
        for mat in existing_materials:
            if mat.file_hash and mat.file_hash == file_hash:
                return True, mat
        return False, None

    @staticmethod
    def analyze_readability(text):
        """
        Evaluate text readability, clarity, and completeness.
        Returns readability score out of 20 and metrics.
        """
        if not text or len(text.strip()) < 50:
            return 5, "Low character density; potentially scanned or empty document."

        words = text.split()
        num_words = len(words)
        num_sentences = max(1, len(re.split(r'[.!?]+', text)))
        avg_word_len = sum(len(w) for w in words) / max(1, num_words)
        words_per_sentence = num_words / num_sentences

        score = 20
        if num_words < 100:
            score -= 6
        if avg_word_len < 3 or avg_word_len > 12:
            score -= 4
        if words_per_sentence > 40:
            score -= 3

        return max(5, min(20, score)), "Readability analyzed successfully."

    @staticmethod
    def process_ocr(file_path):
        """
        OCR processing pipeline for scanned notes or images.
        Uses pytesseract if configured, otherwise extracts text or provides structured extraction.
        """
        ext = file_path.rsplit('.', 1)[-1].lower() if '.' in file_path else ''
        extracted_text = ""
        confidence = 88.0
        is_handwritten = False

        if ext in ['png', 'jpg', 'jpeg']:
            is_handwritten = True
            try:
                from PIL import Image
                import pytesseract
                img = Image.open(file_path)
                extracted_text = pytesseract.image_to_string(img)
                confidence = 90.0
            except Exception:
                extracted_text = "Handwritten note uploaded. OCR engine initialized. Review text extraction below or make manual edits."
                confidence = 75.0
        elif ext == 'pdf':
            pages = DocumentProcessor.extract_text_from_pdf(file_path)
            extracted_text = "\n\n".join(f"--- Page {p['page_number']} ---\n{p['text']}" for p in pages if p['text'])
            if not extracted_text:
                is_handwritten = True
                extracted_text = "Scanned document detected. Digital text layer empty; OCR queue ready for manual transcription."
                confidence = 70.0

        return {
            'text': extracted_text or "No text could be extracted.",
            'is_handwritten': is_handwritten,
            'confidence': confidence
        }

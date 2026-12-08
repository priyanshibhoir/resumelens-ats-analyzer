# ResumeLens AI — Full-Stack ATS Resume Matcher & Skill Gap Analyzer

A lightweight, full-stack Applicant Tracking System (ATS) analyzer that parses PDF resumes, evaluates candidate alignment against target Job Descriptions using structured Gemini AI scoring, and persists scan history in a local SQLite database.

## Key Features
- **Pure-Python PDF Extraction (`backend/app/parser.py`):** Uses `pypdf` to extract clean text from uploaded PDF resumes (up to 5 MB) with validation against empty or image-only scans.
- **Structured ATS Evaluation (`backend/app/analyzer.py`):** Uses `gemini-4-hydrogen` with strict Pydantic `response_schema` JSON enforcement to return an objective `match_score` (0–100), `matched_skills`, `missing_skills`, `resume_improvements`, and a recruiter summary.
- **Persistent SQLite Scan History (`backend/app/database.py`):** Uses Python's built-in `sqlite3` engine (`GET /api/history`, `DELETE /api/history/{scan_id}`) with zero external C-extension DLL overhead.
- **Responsive Web Dashboard (`frontend/`):** Zero-dependency HTML5, CSS3, and Vanilla JS frontend featuring sample JD presets, color-coded score tiers, skill-gap tags, and live database CRUD controls.

## Local Setup (Windows 11)

```bash
# 1. Start Backend (Terminal 1)
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
# Add GEMINI_API_KEY=your_key inside backend/.env
python -m uvicorn app.main:app --reload

# 2. Start Frontend (Terminal 2)
python -m http.server 5500 --directory frontend
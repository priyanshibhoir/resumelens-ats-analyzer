```markdown
# Engineering & Presentation Log — ResumeLens AI

## Day 1 — Backend API, PDF Parsing & Database Architecture
- **Built:**
  - Created FastAPI multipart upload endpoint (`POST /api/analyze`) accepting PDF resumes (`pypdf`) and Job Descriptions.
  - Designed Pydantic `ATSAnalysisResult` schema enforced via `gemini-4-hydrogen` structured JSON output.
  - Implemented full CRUD scan history endpoints (`GET /api/history`, `DELETE /api/history/{scan_id}`).
- **Challenges & Fixes:**
  - *Windows Application Control DLL Block:* SQLAlchemy's compiled Cython binary (`_collections_cy.pyd`) was blocked by Windows 11 Smart App Control. Refactored `database.py` and `main.py` to use Python's signed built-in `sqlite3` module with parameterized SQL queries, eliminating external DLLs and reducing RAM usage.

## Day 2 — Frontend Dashboard, End-to-End Testing & GitHub Release
- **Built:**
  - Built zero-dependency HTML5/CSS3/JS dashboard (`frontend/`) with `FormData` PDF upload, sample JD fillers, matched vs. missing skill chips, and live SQLite history deletion.
  - Verified end-to-end PDF parsing and ATS scoring on a real B.Sc. IT student resume, confirming accurate gap detection and actionable bullet rewrites.
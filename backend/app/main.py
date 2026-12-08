import json
import sqlite3
from datetime import datetime, timezone
from typing import List
from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db, get_db
from app.schemas import FullScanResponse, ScanRecordOut
from app.parser import extract_text_from_pdf
from app.analyzer import evaluate_resume

init_db()

app = FastAPI(
    title="AI Resume Matcher & ATS Analyzer",
    description="Full-stack ATS resume evaluator with PDF parsing, Gemini structured scoring, and SQLite scan history.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health_check():
    return {"status": "online", "service": "AI Resume Matcher & ATS Analyzer"}


@app.post("/api/analyze", response_model=FullScanResponse)
async def analyze_resume(
    job_title: str = Form(..., min_length=2, max_length=150),
    job_description: str = Form(..., min_length=20, max_length=10000),
    resume_file: UploadFile = File(...),
    db: sqlite3.Connection = Depends(get_db),
):
    if not resume_file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF resumes are supported.")

    file_bytes = await resume_file.read()
    if len(file_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF file size must be under 5 MB.")

    resume_text = extract_text_from_pdf(file_bytes)
    if len(resume_text) < 50:
        raise HTTPException(
            status_code=400,
            detail="Could not extract readable text from this PDF. Please upload a text-based PDF (not a scanned image).",
        )

    try:
        analysis = evaluate_resume(resume_text, job_title, job_description)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ATS analysis failed: {str(e)}")

    created_at = datetime.now(timezone.utc).isoformat()
    cursor = db.execute(
        """
        INSERT INTO scan_records (
            candidate_filename, job_title, match_score, matched_skills, missing_skills, summary, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            resume_file.filename,
            job_title,
            analysis.match_score,
            json.dumps(analysis.matched_skills),
            json.dumps(analysis.missing_skills),
            analysis.summary,
            created_at,
        ),
    )
    db.commit()

    return FullScanResponse(
        scan_id=cursor.lastrowid,
        candidate_filename=resume_file.filename,
        job_title=job_title,
        analysis=analysis,
    )


@app.get("/api/history", response_model=List[ScanRecordOut])
def get_scan_history(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute(
        "SELECT * FROM scan_records ORDER BY id DESC LIMIT 20"
    ).fetchall()
    return [
        ScanRecordOut(
            id=row["id"],
            candidate_filename=row["candidate_filename"],
            job_title=row["job_title"],
            match_score=row["match_score"],
            matched_skills=json.loads(row["matched_skills"]),
            missing_skills=json.loads(row["missing_skills"]),
            summary=row["summary"],
            created_at=datetime.fromisoformat(row["created_at"]),
        )
        for row in rows
    ]


@app.delete("/api/history/{scan_id}")
def delete_scan_record(scan_id: int, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.execute("DELETE FROM scan_records WHERE id = ?", (scan_id,))
    db.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Scan record not found.")
    return {"deleted": True, "scan_id": scan_id}
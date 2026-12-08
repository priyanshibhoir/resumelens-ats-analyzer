from datetime import datetime
from typing import List
from pydantic import BaseModel, Field


class ATSAnalysisResult(BaseModel):
    match_score: int = Field(
        ..., ge=0, le=100, description="Overall ATS compatibility & skill match score (0-100)."
    )
    matched_skills: List[str] = Field(
        ..., description="Key technical and domain skills present in both the resume and JD."
    )
    missing_skills: List[str] = Field(
        ..., description="Important keywords, tools, or qualifications from the JD missing in the resume."
    )
    resume_improvements: List[str] = Field(
        ..., description="3-5 concrete, actionable bullet rewrites or additions to boost ATS ranking."
    )
    summary: str = Field(
        ..., description="Concise 2-3 sentence recruiter-style evaluation of candidate fit."
    )


class ScanRecordOut(BaseModel):
    id: int
    candidate_filename: str
    job_title: str
    match_score: int
    matched_skills: List[str]
    missing_skills: List[str]
    summary: str
    created_at: datetime

    class Config:
        from_attributes = True


class FullScanResponse(BaseModel):
    scan_id: int
    candidate_filename: str
    job_title: str
    analysis: ATSAnalysisResult
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime
from app.database import Base


class ScanRecord(Base):
    __tablename__ = "scan_records"

    id = Column(Integer, primary_key=True, index=True)
    candidate_filename = Column(String(255), nullable=False)
    job_title = Column(String(255), nullable=False)
    match_score = Column(Integer, nullable=False)
    matched_skills = Column(Text, nullable=False)   # Stored as JSON string
    missing_skills = Column(Text, nullable=False)   # Stored as JSON string
    summary = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
const API_BASE = 'http://127.0.0.1:8000';

const atsForm = document.getElementById('ats-form');
const jobTitleInput = document.getElementById('job-title');
const resumeFileInput = document.getElementById('resume-file');
const jdInput = document.getElementById('job-description');
const jdCount = document.getElementById('jd-count');
const analyzeBtn = document.getElementById('analyze-btn');
const errorBox = document.getElementById('error-box');
const resultsPanel = document.getElementById('results-panel');
const historyList = document.getElementById('history-list');
const historyEmpty = document.getElementById('history-empty');

const SAMPLE_JDS = {
  python: {
    title: 'Python Backend Developer Intern',
    jd: 'Looking for a Software Engineering Intern skilled in Python, FastAPI or Flask, REST APIs, SQL (SQLite/PostgreSQL), Git, and JSON schema validation. Experience integrating LLM APIs, writing clean modular code, and deploying cloud services is a strong plus.',
  },
  fullstack: {
    title: 'Full-Stack Web Developer Intern',
    jd: 'Seeking a Full-Stack Intern proficient in HTML5, CSS3, JavaScript/TypeScript, React, Python or Node.js REST backends, and relational databases (MySQL/PostgreSQL). Candidates should understand Git workflows, responsive UI design, and API error handling.',
  },
};

document.getElementById('sample-python').addEventListener('click', () => {
  jobTitleInput.value = SAMPLE_JDS.python.title;
  jdInput.value = SAMPLE_JDS.python.jd;
  updateCount();
});

document.getElementById('sample-fullstack').addEventListener('click', () => {
  jobTitleInput.value = SAMPLE_JDS.fullstack.title;
  jdInput.value = SAMPLE_JDS.fullstack.jd;
  updateCount();
});

function updateCount() {
  jdCount.textContent = `${jdInput.value.length.toLocaleString()} / 10,000 chars`;
}
jdInput.addEventListener('input', updateCount);

function renderTags(container, items, className, emptyText) {
  container.innerHTML = '';
  if (!items || items.length === 0) {
    container.innerHTML = `<span class="muted-text">${emptyText}</span>`;
    return;
  }
  items.forEach((skill) => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = skill;
    container.appendChild(span);
  });
}

function renderResults(data) {
  const { analysis, job_title, candidate_filename } = data;
  const score = analysis.match_score;

  const banner = document.getElementById('score-banner');
  let tier = 'LOW';
  let label = 'Needs Tailoring';
  if (score >= 75) {
    tier = 'HIGH';
    label = 'Strong ATS Match';
  } else if (score >= 50) {
    tier = 'MEDIUM';
    label = 'Moderate Match';
  }

  banner.className = `verdict-banner ${tier}`;
  document.getElementById('result-job-title').textContent = job_title;
  document.getElementById('result-filename').textContent = `Analyzed File: ${candidate_filename}`;
  document.getElementById('match-score').textContent = String(score);
  document.getElementById('fit-label').textContent = label;
  document.getElementById('recruiter-summary').textContent = analysis.summary;

  renderTags(
    document.getElementById('matched-skills'),
    analysis.matched_skills,
    'tag-match',
    'No direct skill matches found.'
  );
  renderTags(
    document.getElementById('missing-skills'),
    analysis.missing_skills,
    'tag-miss',
    'No major keyword gaps detected!'
  );

  const list = document.getElementById('improvements-list');
  list.innerHTML = '';
  analysis.resume_improvements.forEach((tip) => {
    const li = document.createElement('li');
    li.textContent = tip;
    list.appendChild(li);
  });

  resultsPanel.classList.remove('hidden');
}

async function fetchHistory() {
  try {
    const res = await fetch(`${API_BASE}/api/history`);
    if (!res.ok) return;
    const records = await res.json();

    historyList.innerHTML = '';
    if (records.length === 0) {
      historyEmpty.classList.remove('hidden');
      return;
    }
    historyEmpty.classList.add('hidden');

    records.forEach((rec) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      const dateStr = new Date(rec.created_at).toLocaleDateString();
      li.innerHTML = `
        <div class="history-info">
          <span class="history-title">${rec.job_title}</span>
          <span class="history-sub">${rec.candidate_filename} • ${dateStr}</span>
        </div>
        <div class="history-actions">
          <span class="score-pill">${rec.match_score}/100</span>
          <button type="button" class="del-btn" data-id="${rec.id}">Delete</button>
        </div>
      `;
      historyList.appendChild(li);
    });

    document.querySelectorAll('.del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await fetch(`${API_BASE}/api/history/${id}`, { method: 'DELETE' });
        fetchHistory();
      });
    });
  } catch {
    // Ignore if backend is offline
  }
}

document.getElementById('refresh-history-btn').addEventListener('click', fetchHistory);

atsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.classList.add('hidden');

  const file = resumeFileInput.files[0];
  if (!file) {
    errorBox.textContent = 'Please choose a PDF resume file.';
    errorBox.classList.remove('hidden');
    return;
  }

  const formData = new FormData();
  formData.append('job_title', jobTitleInput.value.trim());
  formData.append('job_description', jdInput.value.trim());
  formData.append('resume_file', file);

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Parsing PDF & Scoring...';

  try {
    const res = await fetch(`${API_BASE}/api/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `Server error (${res.status})`);
    }

    const data = await res.json();
    renderResults(data);
    fetchHistory();
  } catch (err) {
    errorBox.textContent =
      err instanceof Error ? err.message : 'Failed to reach FastAPI server on port 8000.';
    errorBox.classList.remove('hidden');
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'Run ATS Match';
  }
});

fetchHistory();
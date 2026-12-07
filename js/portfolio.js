// User Portfolio & Cognitive Analytics Engine
let portfolioData = null;
let cognitiveRadar = null;
let isOwner = false;

document.addEventListener('DOMContentLoaded', async () => {
    initPortfolioRadar();
    await loadPortfolio();
    await loadCommunityMembers();
    setupModalListeners();
});

// Initialize Radar Chart
function initPortfolioRadar() {
    const ctx = document.getElementById('portfolioRadarChart');
    if (!ctx) return;

    cognitiveRadar = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Pattern Logic', 'Working Memory', 'Processing Speed', 'Focus & Attention', 'Problem Solving'],
            datasets: [{
                label: 'Cognitive Trait Level',
                data: [75, 70, 72, 80, 74],
                backgroundColor: 'rgba(79, 70, 229, 0.25)',
                borderColor: '#4f46e5',
                pointBackgroundColor: '#4f46e5',
                pointBorderColor: '#ffffff',
                pointHoverBackgroundColor: '#ffffff',
                pointHoverBorderColor: '#4f46e5',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    angleLines: { color: 'rgba(0, 0, 0, 0.08)' },
                    grid: { color: 'rgba(0, 0, 0, 0.08)' },
                    suggestedMin: 30,
                    suggestedMax: 100,
                    pointLabels: {
                        font: { size: 11, family: "'Segoe UI', sans-serif", weight: '600' }
                    },
                    ticks: { display: false }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

// Fetch user portfolio data
async function loadPortfolio() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('user');
    const token = localStorage.getItem('token');

    let endpoint = '/api/portfolio';
    if (userId) {
        endpoint = `/api/portfolio/${userId}`;
    }

    try {
        const headers = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(endpoint, { headers });
        if (res.status === 401 && !userId) {
            // Not logged in and no user specified -> redirect to auth
            window.location.href = 'auth.html';
            return;
        }

        if (res.ok) {
            const data = await res.json();
            portfolioData = data;
            isOwner = data.isOwner;
            renderPortfolioUI(data);
        }
    } catch (e) {
        console.error('Failed to load portfolio', e);
    }
}

// Render portfolio details
function renderPortfolioUI(data) {
    const { user, portfolio, cognitiveStats, puzzleResults } = data;

    // Header info
    document.getElementById('user-name').textContent = user.name || 'Anonymous User';
    document.getElementById('user-headline').textContent = portfolio.headline || 'NeuroAdaptAI Member';
    document.getElementById('user-email').innerHTML = `<i class="fas fa-envelope"></i> ${user.email}`;
    document.getElementById('user-location').innerHTML = `<i class="fas fa-map-marker-alt"></i> ${portfolio.location || 'Remote / Flexible'}`;
    
    if (user.joinedAt) {
        const date = new Date(user.joinedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
        document.getElementById('user-joined').innerHTML = `<i class="fas fa-calendar-alt"></i> Joined ${date}`;
    }

    // Owner specific buttons
    if (!isOwner) {
        const editBtn = document.getElementById('edit-profile-btn');
        if (editBtn) editBtn.style.display = 'none';
        const addProjBtn = document.getElementById('add-project-btn');
        if (addProjBtn) addProjBtn.style.display = 'none';
    }

    // About section
    document.getElementById('user-about').textContent = portfolio.about || 'No bio provided yet. Add your story and vocational goals!';

    // Projects
    const projectsContainer = document.getElementById('projects-container');
    projectsContainer.innerHTML = '';
    const projects = portfolio.projects || [];
    if (projects.length === 0) {
        projectsContainer.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">No projects added yet. Click "Add Project" to highlight your work.</p>';
    } else {
        projects.forEach((proj, idx) => {
            const tags = Array.isArray(proj.tags) ? proj.tags : (proj.tags || '').split(',').filter(Boolean);
            const card = document.createElement('div');
            card.className = 'project-card';
            card.innerHTML = `
                <div>
                    <h3 style="margin-bottom: 8px; font-size: 1.15rem; color: var(--primary-color);">${proj.title}</h3>
                    <p style="font-size: 0.92rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 12px;">${proj.description}</p>
                    <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 15px;">
                        ${tags.map(t => `<span class="skill-tag" style="font-size: 0.75rem; padding: 3px 8px;">${t.trim()}</span>`).join('')}
                    </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-color); padding-top: 12px;">
                    <div style="display: flex; gap: 10px;">
                        ${proj.url ? `<a href="${proj.url}" target="_blank" class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.8rem;"><i class="fas fa-external-link-alt"></i> Live Demo</a>` : ''}
                        ${proj.github ? `<a href="${proj.github}" target="_blank" class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.8rem;"><i class="fab fa-github"></i> Code</a>` : ''}
                    </div>
                    ${isOwner ? `<button onclick="deleteProject(${idx})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 0.9rem;" title="Delete project"><i class="fas fa-trash"></i></button>` : ''}
                </div>
            `;
            projectsContainer.appendChild(card);
        });
    }

    // Skills
    const skillsContainer = document.getElementById('skills-container');
    skillsContainer.innerHTML = '';
    const rawSkills = portfolio.skills || [];
    if (rawSkills.length === 0) {
        skillsContainer.innerHTML = '<span style="color: var(--text-muted); font-size: 0.85rem;">No skills listed yet.</span>';
    } else {
        rawSkills.forEach(s => {
            const name = typeof s === 'object' ? s.name : s;
            const tag = document.createElement('span');
            tag.className = 'skill-tag';
            tag.innerHTML = `<i class="fas fa-check"></i> ${name}`;
            skillsContainer.appendChild(tag);
        });
    }

    // Badges
    const badgesContainer = document.getElementById('badges-container');
    badgesContainer.innerHTML = '';
    const badges = portfolio.badges || ['Explorer', 'Puzzle Master'];
    badges.forEach(b => {
        const badge = document.createElement('span');
        badge.className = 'badge-pill';
        badge.innerHTML = `<i class="fas fa-award"></i> ${b}`;
        badgesContainer.appendChild(badge);
    });

    // Update Radar Chart & Insights
    const stats = cognitiveStats || {
        workingMemory: 70,
        patternRecognition: 75,
        processingSpeed: 72,
        focusAttention: 80,
        problemSolving: 74
    };

    if (cognitiveRadar) {
        cognitiveRadar.data.datasets[0].data = [
            stats.patternRecognition || 75,
            stats.workingMemory || 70,
            stats.processingSpeed || 72,
            stats.focusAttention || 80,
            stats.problemSolving || 74
        ];
        cognitiveRadar.update();
    }

    // Cognitive Summary Analysis
    const maxTrait = Object.entries(stats).reduce((a, b) => a[1] > b[1] ? a : b);
    const traitNames = {
        workingMemory: 'Working Memory',
        patternRecognition: 'Pattern Recognition & Logic',
        processingSpeed: 'Information Processing Speed',
        focusAttention: 'Sustained Focus & Conflict Resolution',
        problemSolving: 'Systematic Problem Solving'
    };

    document.getElementById('cognitive-summary').innerHTML = `
        <div style="background: #f8fafc; padding: 12px; border-radius: 8px; border-left: 4px solid var(--primary-color);">
            <strong>Top Cognitive Strength:</strong> ${traitNames[maxTrait[0]] || maxTrait[0]} (${maxTrait[1]}% score).
            <p style="margin: 4px 0 0 0; color: var(--text-muted); font-size: 0.85rem;">
                Excels in structured analysis and rapid pattern matching. High suitability for software logic, design review, and data organization.
            </p>
        </div>
    `;

    // Puzzle History
    const historyContainer = document.getElementById('puzzle-history-container');
    const puzzles = puzzleResults || [];
    if (puzzles.length === 0) {
        historyContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; color: var(--text-muted);">
                <i class="fas fa-puzzle-piece" style="font-size: 2rem; color: #cbd5e1; margin-bottom: 8px;"></i>
                <p>No puzzle session recorded yet. Try the puzzle challenges to calibrate your radar metrics!</p>
                <a href="puzzle.html" class="btn btn-primary" style="margin-top: 8px;">Start Assessment</a>
            </div>
        `;
    } else {
        historyContainer.innerHTML = `
            <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem;">
                <thead>
                    <tr style="text-align: left; border-bottom: 2px solid var(--border-color); color: var(--text-muted);">
                        <th style="padding: 8px;">Challenge</th>
                        <th style="padding: 8px;">Outcome</th>
                        <th style="padding: 8px;">Time</th>
                        <th style="padding: 8px;">Score</th>
                    </tr>
                </thead>
                <tbody>
                    ${puzzles.slice().reverse().slice(0, 5).map(p => `
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 10px 8px; font-weight: 500;">${p.category || 'Puzzle'}</td>
                            <td style="padding: 10px 8px;">
                                <span style="color: ${p.correct ? '#10b981' : '#ef4444'}; font-weight: 600;">
                                    <i class="fas ${p.correct ? 'fa-check' : 'fa-times'}"></i> ${p.correct ? 'Passed' : 'Missed'}
                                </span>
                            </td>
                            <td style="padding: 10px 8px; color: var(--text-muted);">${(p.responseTimeMs / 1000).toFixed(1)}s</td>
                            <td style="padding: 10px 8px; font-weight: 600; color: var(--primary-color);">${p.score || (p.correct ? 100 : 0)} pts</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }
}

// Load Community Members
async function loadCommunityMembers() {
    const container = document.getElementById('community-container');
    if (!container) return;

    try {
        const res = await fetch('/api/users');
        if (res.ok) {
            const data = await res.json();
            const users = data.users || [];
            if (users.length === 0) {
                container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">No other members registered yet.</p>';
                return;
            }

            container.innerHTML = users.map(u => `
                <div class="community-card">
                    <div style="width: 38px; height: 38px; border-radius: 50%; background: #e0e7ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; font-weight: 700;">
                        ${u.name.charAt(0).toUpperCase()}
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 600; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            <a href="portfolio.html?user=${u.id}" style="color: var(--text-color); text-decoration: none;">${u.name}</a>
                        </div>
                        <div style="font-size: 0.78rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            ${u.headline}
                        </div>
                    </div>
                    <a href="portfolio.html?user=${u.id}" class="btn btn-secondary" style="padding: 3px 8px; font-size: 0.75rem;">View</a>
                </div>
            `).join('');
        }
    } catch (e) {
        console.error('Failed to load community users', e);
    }
}

// Modal Management & Edit Handlers
function setupModalListeners() {
    // Edit profile form
    const editForm = document.getElementById('edit-profile-form');
    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const headline = document.getElementById('edit-headline').value;
            const location = document.getElementById('edit-location').value;
            const about = document.getElementById('edit-about').value;
            const github = document.getElementById('edit-github').value;
            const linkedin = document.getElementById('edit-linkedin').value;

            const updatedPortfolio = {
                ...(portfolioData?.portfolio || {}),
                headline,
                location,
                about,
                github,
                linkedin
            };

            await savePortfolio(updatedPortfolio);
            closeModals();
        });
    }

    // Add project form
    const addProjForm = document.getElementById('add-project-form');
    if (addProjForm) {
        addProjForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('proj-title').value;
            const description = document.getElementById('proj-desc').value;
            const tags = document.getElementById('proj-tags').value.split(',').map(t => t.trim()).filter(Boolean);
            const url = document.getElementById('proj-url').value;

            const newProject = { title, description, tags, url };
            const existingProjects = portfolioData?.portfolio?.projects || [];
            const updatedPortfolio = {
                ...(portfolioData?.portfolio || {}),
                projects: [...existingProjects, newProject]
            };

            await savePortfolio(updatedPortfolio);
            addProjForm.reset();
            closeModals();
        });
    }

    // Edit skills form
    const editSkillsForm = document.getElementById('edit-skills-form');
    if (editSkillsForm) {
        editSkillsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const inputVal = document.getElementById('edit-skills-input').value;
            const skills = inputVal.split(',').map(s => s.trim()).filter(Boolean);

            const updatedPortfolio = {
                ...(portfolioData?.portfolio || {}),
                skills
            };

            await savePortfolio(updatedPortfolio);
            closeModals();
        });
    }
}

async function savePortfolio(portfolio) {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const res = await fetch('/api/portfolio', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ portfolio })
        });

        if (res.ok) {
            await loadPortfolio();
        } else {
            alert('Failed to save portfolio changes.');
        }
    } catch (e) {
        console.error('Error saving portfolio', e);
    }
}

async function deleteProject(index) {
    if (!confirm('Are you sure you want to remove this project?')) return;
    const projects = (portfolioData?.portfolio?.projects || []).filter((_, i) => i !== index);
    const updatedPortfolio = {
        ...(portfolioData?.portfolio || {}),
        projects
    };
    await savePortfolio(updatedPortfolio);
}

function openEditProfileModal() {
    if (!portfolioData) return;
    const p = portfolioData.portfolio || {};
    document.getElementById('edit-headline').value = p.headline || '';
    document.getElementById('edit-location').value = p.location || '';
    document.getElementById('edit-about').value = p.about || '';
    document.getElementById('edit-github').value = p.github || '';
    document.getElementById('edit-linkedin').value = p.linkedin || '';
    document.getElementById('edit-profile-modal').style.display = 'flex';
}

function openAddProjectModal() {
    document.getElementById('add-project-modal').style.display = 'flex';
}

function openEditSkillsModal() {
    if (!portfolioData) return;
    const current = (portfolioData.portfolio?.skills || []).map(s => typeof s === 'object' ? s.name : s).join(', ');
    document.getElementById('edit-skills-input').value = current;
    document.getElementById('edit-skills-modal').style.display = 'flex';
}

function closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
}

// Close modal on background click
window.onclick = function(event) {
    if (event.target.classList.contains('modal-overlay')) {
        closeModals();
    }
};

// Interactive Cognitive Puzzle Engine for NeuroAdaptAI
let currentCategory = 'patterns';
let challengesData = null;
let currentPuzzleIndex = 0;
let puzzleStartTime = 0;
let timerInterval = null;
let streak = 0;
let totalScore = 0;
let liveRadarChart = null;
let focusActivity = 'visual-search';
let focusDifficulty = 'easy';
let focusTargets = [];
let focusSequence = [];
let focusSequenceAnswer = [];
let focusChoices = [];
let focusSequenceVisible = true;

// Memory Matrix state
let memoryGridSize = 4;
let memoryActiveTiles = [];
let userClickedTiles = [];
let memoryAcceptingInput = false;

// Stroop Challenge state
let stroopIndex = 0;

document.addEventListener('DOMContentLoaded', async () => {
    initLiveRadar();
    await fetchUserStats();
    await loadChallenges();
    switchPuzzle('patterns');
});

// Initialize live Chart.js radar
function initLiveRadar() {
    const ctx = document.getElementById('liveCognitiveRadar');
    if (!ctx) return;

    liveRadarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Pattern Practice', 'Memory Practice', 'Speed Practice', 'Focus Practice', 'Logic Practice'],
            datasets: [{
                label: 'Practice Indicators',
                data: [75, 70, 72, 80, 74],
                backgroundColor: 'rgba(23, 107, 91, 0.16)',
                borderColor: '#176b5b',
                pointBackgroundColor: '#dc7148',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: '#176b5b'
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
                        font: { size: 11, family: "'Segoe UI', sans-serif" }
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

// Fetch user cognitive stats
async function fetchUserStats() {
    const token = localStorage.getItem('token');
    const syncStatus = document.getElementById('user-sync-status');
    if (!token) {
        if (syncStatus) syncStatus.innerHTML = '<i class="fas fa-user-clock"></i> Guest Mode';
        return;
    }

    try {
        const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            if (syncStatus) syncStatus.innerHTML = `<i class="fas fa-check-circle" style="color: #10b981;"></i> Synced (${data.user.name})`;
            updateCognitiveDisplay(data.user.cognitiveStats);
        }
    } catch (e) {
        console.error('Failed to load user profile stats', e);
    }
}

function updateCognitiveDisplay(stats) {
    if (!stats) return;
    const pat = stats.patternRecognition || 75;
    const mem = stats.workingMemory || 70;
    const spd = stats.processingSpeed || 72;
    const foc = stats.focusAttention || 80;
    const log = stats.problemSolving || 74;

    document.getElementById('stat-pat').textContent = pat + '%';
    document.getElementById('stat-mem').textContent = mem + '%';
    document.getElementById('stat-spd').textContent = spd + '%';
    document.getElementById('stat-foc').textContent = foc + '%';
    document.getElementById('stat-log').textContent = log + '%';

    document.getElementById('fill-pat').style.width = pat + '%';
    document.getElementById('fill-mem').style.width = mem + '%';
    document.getElementById('fill-spd').style.width = spd + '%';
    document.getElementById('fill-foc').style.width = foc + '%';
    document.getElementById('fill-log').style.width = log + '%';

    if (liveRadarChart) {
        liveRadarChart.data.datasets[0].data = [pat, mem, spd, foc, log];
        liveRadarChart.update();
    }
}

// Load challenge database
async function loadChallenges() {
    try {
        const res = await fetch('/api/puzzle/challenges');
        const data = await res.json();
        challengesData = data.challenges;
    } catch (e) {
        console.error('Failed to load challenges from server', e);
        // Fallback default challenges
        challengesData = {
            patterns: [
                {
                    id: 'pat-1',
                    title: 'Number & Shape Matrix',
                    category: 'Pattern Recognition',
                    instruction: 'Identify the next symbol or number in the sequence.',
                    sequence: ['2', '4', '8', '16', '?'],
                    options: ['24', '30', '32', '64'],
                    correctIndex: 2,
                    explanation: 'Each number doubles the previous number (16 * 2 = 32).'
                }
            ],
            stroop: [
                { word: 'RED', color: '#3b82f6', colorName: 'BLUE', match: false },
                { word: 'GREEN', color: '#10b981', colorName: 'GREEN', match: true },
                { word: 'YELLOW', color: '#ef4444', colorName: 'RED', match: false }
            ],
            logic: [
                {
                    id: 'log-1',
                    title: 'Logic Flow & Circuit Gate',
                    question: 'If (A AND B) is TRUE, and (NOT C) is TRUE, what must be the state of C?',
                    options: ['TRUE', 'FALSE', 'Indeterminate', 'Same as A'],
                    correctIndex: 1,
                    explanation: 'If NOT C is TRUE, then C must be FALSE.'
                }
            ]
        };
    }
}

// Switch puzzle category
function switchPuzzle(category) {
    currentCategory = category;
    currentPuzzleIndex = 0;
    
    // Update tabs
    document.querySelectorAll('.puzzle-tab-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.querySelector(`.puzzle-tab-btn[onclick*="${category}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    hideFeedback();
    resetTimer();

    const categoryBadge = document.getElementById('category-badge');
    if (category === 'patterns') {
        categoryBadge.innerHTML = '<i class="fas fa-shapes"></i> Pattern Logic';
        renderPatternPuzzle();
    } else if (category === 'memory') {
        categoryBadge.innerHTML = '<i class="fas fa-memory"></i> Memory Matrix';
        renderMemoryPuzzle();
    } else if (category === 'stroop') {
        categoryBadge.innerHTML = '<i class="fas fa-bolt"></i> Stroop Speed & Focus';
        renderStroopPuzzle();
    } else if (category === 'logic') {
        categoryBadge.innerHTML = '<i class="fas fa-code-branch"></i> Logic Deductions';
        renderLogicPuzzle();
    } else if (category === 'concentration') {
        categoryBadge.innerHTML = '<i class="fas fa-compass"></i> Focus Lab · Untimed';
        renderConcentrationPuzzle();
    }
}

function renderConcentrationPuzzle() {
    resetTimer();
    const timerText = document.getElementById('timer-text');
    if (timerText) timerText.textContent = 'Untimed';

    const stage = document.getElementById('game-stage');
    stage.innerHTML = `
        <div>
            <h3>Choose a focus activity</h3>
            <p>Pick a format and pace that suits you. There is no countdown. A first miss is just a chance to adjust and try again.</p>
            <div class="focus-lab-controls">
                <label for="focusActivitySelect">Activity
                    <select id="focusActivitySelect">
                        <option value="visual-search">Visual search</option>
                        <option value="category-sort">Category sort</option>
                        <option value="sequence-recall">Sequence recall</option>
                    </select>
                </label>
                <label for="focusDifficultySelect">Round size
                    <select id="focusDifficultySelect">
                        <option value="easy">Easy</option>
                        <option value="steady">Steady</option>
                        <option value="stretch">Stretch</option>
                    </select>
                </label>
            </div>
            <div id="focusActivityPanel"></div>
            <p id="focusLabStatus" class="focus-lab-status" role="status" aria-live="polite"></p>
        </div>
    `;

    const activitySelect = document.getElementById('focusActivitySelect');
    const difficultySelect = document.getElementById('focusDifficultySelect');
    activitySelect.value = focusActivity;
    difficultySelect.value = focusDifficulty;
    activitySelect.addEventListener('change', () => {
        focusActivity = activitySelect.value;
        renderConcentrationPuzzle();
    });
    difficultySelect.addEventListener('change', () => {
        focusDifficulty = difficultySelect.value;
        renderConcentrationPuzzle();
    });

    renderFocusActivity();
}

function renderFocusActivity() {
    const panel = document.getElementById('focusActivityPanel');
    const status = document.getElementById('focusLabStatus');
    const checkButton = document.createElement('button');
    checkButton.type = 'button';
    checkButton.className = 'btn btn-primary';
    checkButton.textContent = 'Check my answer';
    checkButton.addEventListener('click', checkFocusActivity);

    if (focusActivity === 'visual-search') {
        const sizes = { easy: 9, steady: 16, stretch: 25 };
        const targetCounts = { easy: 1, steady: 2, stretch: 4 };
        const symbols = ['●', '▲', '■', '◆'];
        const target = '◆';
        const cellCount = sizes[focusDifficulty];
        const targetCount = targetCounts[focusDifficulty];
        focusTargets = [];
        while (focusTargets.length < targetCount) {
            const cellIndex = Math.floor(Math.random() * cellCount);
            if (!focusTargets.includes(cellIndex)) focusTargets.push(cellIndex);
        }
        const cells = Array.from({ length: cellCount }, (_, cellIndex) => ({
            cellIndex,
            symbol: focusTargets.includes(cellIndex) ? target : symbols[Math.floor(Math.random() * (symbols.length - 1))]
        }));

        panel.innerHTML = `
            <div class="focus-lab-prompt">Select every diamond in the grid. Use the symbol labels, not color, to find the targets.</div>
            <div class="focus-lab-grid" style="--focus-columns: ${Math.sqrt(cellCount)}" aria-label="Visual search grid"></div>
            <div class="focus-lab-actions"><button type="button" class="focus-lab-reset">Clear selections</button></div>
        `;
        const grid = panel.querySelector('.focus-lab-grid');
        cells.forEach(({ cellIndex, symbol }) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'focus-lab-choice';
            button.textContent = symbol;
            button.dataset.index = String(cellIndex);
            button.setAttribute('aria-label', `Cell ${cellIndex + 1}, ${symbol === target ? 'diamond' : 'distractor'}`);
            button.setAttribute('aria-pressed', 'false');
            button.addEventListener('click', () => {
                button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
            });
            grid.appendChild(button);
        });
        panel.querySelector('.focus-lab-reset').addEventListener('click', () => {
            grid.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', 'false'));
            status.textContent = 'Selections cleared. Take your time.';
        });
        panel.querySelector('.focus-lab-actions').appendChild(checkButton);
        status.textContent = `${targetCount} target${targetCount === 1 ? '' : 's'} in ${cellCount} cells. No timer.`;
        return;
    }

    if (focusActivity === 'category-sort') {
        const itemSets = {
            easy: ['apple', 'pear', 'carrot', 'pencil'],
            steady: ['apple', 'pear', 'carrot', 'notebook', 'banana', 'spoon'],
            stretch: ['apple', 'pear', 'carrot', 'notebook', 'banana', 'spoon', 'grape', 'hammer']
        };
        focusTargets = itemSets[focusDifficulty].filter(item => ['apple', 'pear', 'banana', 'grape'].includes(item));
        focusChoices = [...itemSets[focusDifficulty]].sort(() => Math.random() - 0.5);
        panel.innerHTML = `
            <div class="focus-lab-prompt">Select every fruit. Several answers may be correct.</div>
            <div class="focus-lab-grid" style="--focus-columns: 2" aria-label="Category sorting choices"></div>
            <div class="focus-lab-actions"><button type="button" class="focus-lab-reset">Clear selections</button></div>
        `;
        const grid = panel.querySelector('.focus-lab-grid');
        focusChoices.forEach((item, itemIndex) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'focus-lab-choice';
            button.textContent = item;
            button.dataset.index = String(itemIndex);
            button.setAttribute('aria-pressed', 'false');
            button.addEventListener('click', () => {
                button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
            });
            grid.appendChild(button);
        });
        panel.querySelector('.focus-lab-reset').addEventListener('click', () => {
            grid.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', 'false'));
            status.textContent = 'Selections cleared. Take your time.';
        });
        panel.querySelector('.focus-lab-actions').appendChild(checkButton);
        status.textContent = `${focusChoices.length} choices. Select every fruit, then check.`;
        return;
    }

    const sequenceLengths = { easy: 3, steady: 4, stretch: 5 };
    const symbolOptions = ['●', '▲', '■', '◆', '★', '✚'];
    focusSequence = [...symbolOptions].sort(() => Math.random() - 0.5).slice(0, sequenceLengths[focusDifficulty]);
    focusSequenceAnswer = [];
    focusSequenceVisible = true;
    panel.innerHTML = `
        <div class="focus-lab-prompt">Study the sequence, then hide it when you feel ready. You can reveal it again at any time.</div>
        <div id="focusSequenceDisplay" class="focus-lab-sequence" aria-live="polite"></div>
        <div id="focusSequenceAnswer" class="focus-lab-sequence" aria-label="Your answer"></div>
        <div class="focus-lab-grid" style="--focus-columns: 3" aria-label="Sequence symbols"></div>
        <div class="focus-lab-actions">
            <button type="button" id="focusSequenceToggle">Hide sequence</button>
            <button type="button" id="focusSequenceUndo">Undo last</button>
            <button type="button" class="focus-lab-reset">Clear answer</button>
        </div>
    `;
    const sequenceDisplay = document.getElementById('focusSequenceDisplay');
    const answerDisplay = document.getElementById('focusSequenceAnswer');
    const renderSequence = () => {
        sequenceDisplay.replaceChildren();
        (focusSequenceVisible ? focusSequence : []).forEach(symbol => {
            const item = document.createElement('span');
            item.textContent = symbol;
            sequenceDisplay.appendChild(item);
        });
        sequenceDisplay.setAttribute('aria-label', focusSequenceVisible ? `Sequence: ${focusSequence.join(' ')}` : 'Sequence hidden');
        answerDisplay.replaceChildren();
        focusSequenceAnswer.forEach(symbol => {
            const item = document.createElement('span');
            item.textContent = symbol;
            answerDisplay.appendChild(item);
        });
        status.textContent = `${focusSequenceAnswer.length} of ${focusSequence.length} symbols selected.`;
    };
    const grid = panel.querySelector('.focus-lab-grid');
    symbolOptions.forEach((symbol, symbolIndex) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'focus-lab-choice';
        button.textContent = symbol;
        button.setAttribute('aria-label', `Add ${symbol} to sequence`);
        button.addEventListener('click', () => {
            if (focusSequenceAnswer.length < focusSequence.length) focusSequenceAnswer.push(symbol);
            renderSequence();
        });
        grid.appendChild(button);
    });
    document.getElementById('focusSequenceToggle').addEventListener('click', event => {
        focusSequenceVisible = !focusSequenceVisible;
        event.currentTarget.textContent = focusSequenceVisible ? 'Hide sequence' : 'Show sequence';
        event.currentTarget.setAttribute('aria-expanded', String(focusSequenceVisible));
        renderSequence();
    });
    document.getElementById('focusSequenceUndo').addEventListener('click', () => {
        focusSequenceAnswer.pop();
        renderSequence();
    });
    panel.querySelector('.focus-lab-reset').addEventListener('click', () => {
        focusSequenceAnswer = [];
        renderSequence();
    });
    panel.querySelector('.focus-lab-actions').appendChild(checkButton);
    renderSequence();
}

function checkFocusActivity() {
    const status = document.getElementById('focusLabStatus');
    let isCorrect = false;
    if (focusActivity === 'visual-search') {
        const selected = [...document.querySelectorAll('.focus-lab-grid button[aria-pressed="true"]')]
            .map(button => Number(button.dataset.index));
        isCorrect = selected.length === focusTargets.length && focusTargets.every(index => selected.includes(index));
    } else if (focusActivity === 'category-sort') {
        const selected = [...document.querySelectorAll('.focus-lab-grid button[aria-pressed="true"]')]
            .map(button => focusChoices[Number(button.dataset.index)]);
        isCorrect = selected.length === focusTargets.length && focusTargets.every(item => selected.includes(item));
    } else {
        if (focusSequenceAnswer.length !== focusSequence.length) {
            status.textContent = `Choose ${focusSequence.length - focusSequenceAnswer.length} more symbol${focusSequence.length - focusSequenceAnswer.length === 1 ? '' : 's'} first.`;
            return;
        }
        isCorrect = focusSequence.every((symbol, index) => focusSequenceAnswer[index] === symbol);
    }

    if (!isCorrect) {
        status.textContent = 'Not quite yet. Adjust your choices and try again; there is no time limit.';
        return;
    }

    document.querySelectorAll('.focus-lab-grid button, .focus-lab-actions button').forEach(button => { button.disabled = true; });
    const activityLabels = {
        'visual-search': 'Visual Search',
        'category-sort': 'Category Sort',
        'sequence-recall': 'Sequence Recall'
    };
    handleAnswerResult(true, 'Focus Practice', `focus-${focusActivity}-${focusDifficulty}-${currentPuzzleIndex}`, 0, `You completed ${activityLabels[focusActivity]} at the ${focusDifficulty} round size. You chose the pace and could retry without a timer.`);
}

// Timer helpers
function startTimer() {
    resetTimer();
    puzzleStartTime = performance.now();
    timerInterval = setInterval(() => {
        const elapsed = (performance.now() - puzzleStartTime) / 1000;
        const timerText = document.getElementById('timer-text');
        if (timerText) timerText.textContent = elapsed.toFixed(1) + 's';
    }, 100);
}

function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
    return Math.round(performance.now() - puzzleStartTime);
}

function resetTimer() {
    if (timerInterval) clearInterval(timerInterval);
    const timerText = document.getElementById('timer-text');
    if (timerText) timerText.textContent = '0.0s';
}

// ----------------------------------------------------
// 1. PATTERN RECOGNITION PUZZLE
// ----------------------------------------------------
function renderPatternPuzzle() {
    if (!challengesData?.patterns) return;
    const puzzle = challengesData.patterns[currentPuzzleIndex % challengesData.patterns.length];
    const stage = document.getElementById('game-stage');

    stage.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <h3 style="color: var(--text-color); font-size: 1.3rem; margin-bottom: 6px;">${puzzle.title}</h3>
            <p style="color: var(--text-muted); font-size: 0.95rem;">${puzzle.instruction}</p>
        </div>

        <div class="sequence-display">
            ${puzzle.sequence.map(item => `
                <div class="seq-box ${item === '?' ? 'target' : ''}">${item}</div>
            `).join('')}
        </div>

        <div class="puzzle-options">
            ${puzzle.options.map((opt, idx) => `
                <button class="option-btn" onclick="submitPatternAnswer(${idx}, ${puzzle.correctIndex}, '${puzzle.id}', '${puzzle.explanation.replace(/'/g, "\\'")}')">
                    ${opt}
                </button>
            `).join('')}
        </div>
    `;

    startTimer();
}

async function submitPatternAnswer(selectedIdx, correctIdx, puzzleId, explanation) {
    const elapsedMs = stopTimer();
    const isCorrect = selectedIdx === correctIdx;
    
    // Disable option buttons
    document.querySelectorAll('.option-btn').forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === correctIdx) {
            btn.style.borderColor = '#10b981';
            btn.style.backgroundColor = '#ecfdf5';
            btn.style.color = '#065f46';
        } else if (idx === selectedIdx && !isCorrect) {
            btn.style.borderColor = '#ef4444';
            btn.style.backgroundColor = '#fef2f2';
            btn.style.color = '#991b1b';
        }
    });

    handleAnswerResult(isCorrect, 'Pattern Recognition', puzzleId, elapsedMs, explanation);
}

// ----------------------------------------------------
// 2. MEMORY MATRIX PUZZLE
// ----------------------------------------------------
function renderMemoryPuzzle() {
    const stage = document.getElementById('game-stage');
    userClickedTiles = [];
    memoryAcceptingInput = false;

    stage.innerHTML = `
        <div style="text-align: center; margin-bottom: 15px;">
            <h3 style="color: var(--text-color); font-size: 1.3rem; margin-bottom: 6px;">Spatial Working Memory Matrix</h3>
            <p style="color: var(--text-muted); font-size: 0.95rem;" id="memory-instruction">Watch closely! Memorize the highlighted tiles.</p>
        </div>

        <div class="memory-grid" id="memory-grid">
            ${Array.from({ length: 16 }).map((_, i) => `<div class="grid-tile" data-idx="${i}" onclick="handleTileClick(${i})"></div>`).join('')}
        </div>
    `;

    // Generate 4-5 random tiles
    const tileCount = Math.min(6, 4 + Math.floor(currentPuzzleIndex / 2));
    const indices = [];
    while (indices.length < tileCount) {
        const rand = Math.floor(Math.random() * 16);
        if (!indices.includes(rand)) indices.push(rand);
    }
    memoryActiveTiles = indices;

    // Flash the tiles after a brief delay
    setTimeout(() => {
        memoryActiveTiles.forEach(idx => {
            const tile = document.querySelector(`.grid-tile[data-idx="${idx}"]`);
            if (tile) tile.classList.add('active');
        });

        // Hide after 1.8 seconds
        setTimeout(() => {
            document.querySelectorAll('.grid-tile').forEach(t => t.classList.remove('active'));
            document.getElementById('memory-instruction').textContent = 'Now click all the tiles you just saw!';
            memoryAcceptingInput = true;
            startTimer();
        }, 1800);
    }, 600);
}

function handleTileClick(index) {
    if (!memoryAcceptingInput) return;
    const tile = document.querySelector(`.grid-tile[data-idx="${index}"]`);
    if (!tile || userClickedTiles.includes(index)) return;

    userClickedTiles.push(index);

    if (memoryActiveTiles.includes(index)) {
        tile.classList.add('success');
        // Check if all found
        if (userClickedTiles.filter(i => memoryActiveTiles.includes(i)).length === memoryActiveTiles.length) {
            memoryAcceptingInput = false;
            const elapsedMs = stopTimer();
            handleAnswerResult(true, 'Memory Matrix', `mem-${currentPuzzleIndex}`, elapsedMs, 'Perfect recall! All spatial memory positions identified correctly.');
        }
    } else {
        tile.classList.add('error');
        memoryAcceptingInput = false;
        const elapsedMs = stopTimer();
        // Reveal missed tiles
        memoryActiveTiles.forEach(idx => {
            const t = document.querySelector(`.grid-tile[data-idx="${idx}"]`);
            if (t) t.classList.add('active');
        });
        handleAnswerResult(false, 'Memory Matrix', `mem-${currentPuzzleIndex}`, elapsedMs, 'Spatial recall missed. Regular memory training increases span capacity.');
    }
}

// ----------------------------------------------------
// 3. STROOP SPEED & FOCUS CHALLENGE
// ----------------------------------------------------
function renderStroopPuzzle() {
    if (!challengesData?.stroop) return;
    const stroopItem = challengesData.stroop[stroopIndex % challengesData.stroop.length];
    const stage = document.getElementById('game-stage');

    stage.innerHTML = `
        <div style="text-align: center; margin-bottom: 10px;">
            <h3 style="color: var(--text-color); font-size: 1.3rem; margin-bottom: 6px;">Stroop Cognitive Inhibition Test</h3>
            <p style="color: var(--text-muted); font-size: 0.95rem;">Does the font COLOR match the WORD written?</p>
        </div>

        <div class="stroop-card">
            <div class="stroop-word" style="color: ${stroopItem.color};">${stroopItem.word}</div>
            
            <div class="stroop-buttons">
                <button class="btn btn-primary" style="padding: 14px 35px; font-size: 1.1rem; background: #10b981; border: none;" onclick="submitStroop(true, ${stroopItem.match})">
                    <i class="fas fa-check"></i> Match (YES)
                </button>
                <button class="btn btn-primary" style="padding: 14px 35px; font-size: 1.1rem; background: #ef4444; border: none;" onclick="submitStroop(false, ${stroopItem.match})">
                    <i class="fas fa-times"></i> No Match (NO)
                </button>
            </div>
        </div>
    `;

    startTimer();
}

function submitStroop(userChoice, isMatch) {
    const elapsedMs = stopTimer();
    const isCorrect = userChoice === isMatch;
    const explanation = isMatch 
        ? 'Correct! The word and ink color matched.'
        : 'Correct! The ink color differed from the literal word meaning.';

    handleAnswerResult(isCorrect, 'Stroop Focus', `stroop-${stroopIndex}`, elapsedMs, isCorrect ? explanation : 'Conflict inhibition error. Quick reaction requires selective attention.');
    stroopIndex++;
}

// ----------------------------------------------------
// 4. LOGIC DEDUCTION PUZZLE
// ----------------------------------------------------
function renderLogicPuzzle() {
    if (!challengesData?.logic) return;
    const puzzle = challengesData.logic[currentPuzzleIndex % challengesData.logic.length];
    const stage = document.getElementById('game-stage');

    stage.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <h3 style="color: var(--text-color); font-size: 1.3rem; margin-bottom: 6px;">${puzzle.title}</h3>
            <p style="color: var(--text-muted); font-size: 1.1rem; font-weight: 500; margin-top: 15px;">${puzzle.question}</p>
        </div>

        <div class="puzzle-options" style="max-width: 500px; margin: 25px auto;">
            ${puzzle.options.map((opt, idx) => `
                <button class="option-btn" onclick="submitLogicAnswer(${idx}, ${puzzle.correctIndex}, '${puzzle.id}', '${puzzle.explanation.replace(/'/g, "\\'")}')">
                    ${opt}
                </button>
            `).join('')}
        </div>
    `;

    startTimer();
}

function submitLogicAnswer(selectedIdx, correctIdx, puzzleId, explanation) {
    const elapsedMs = stopTimer();
    const isCorrect = selectedIdx === correctIdx;

    document.querySelectorAll('.option-btn').forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === correctIdx) {
            btn.style.borderColor = '#10b981';
            btn.style.backgroundColor = '#ecfdf5';
            btn.style.color = '#065f46';
        } else if (idx === selectedIdx && !isCorrect) {
            btn.style.borderColor = '#ef4444';
            btn.style.backgroundColor = '#fef2f2';
            btn.style.color = '#991b1b';
        }
    });

    handleAnswerResult(isCorrect, 'Problem Solving', puzzleId, elapsedMs, explanation);
}

// ----------------------------------------------------
// RESULT & SYNC HANDLER
// ----------------------------------------------------
async function handleAnswerResult(isCorrect, category, puzzleId, elapsedMs, explanation) {
    if (isCorrect) {
        streak++;
        const points = Math.max(50, 100 - Math.floor(elapsedMs / 200)) + (streak * 10);
        totalScore += points;
    } else {
        streak = 0;
    }

    document.getElementById('streak-count').textContent = streak;
    document.getElementById('score-count').textContent = totalScore;

    showFeedback(isCorrect, explanation);

    // Sync to backend
    const token = localStorage.getItem('token');
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/api/puzzle/result', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                category,
                puzzleId,
                correct: isCorrect,
                score: isCorrect ? 100 : 0,
                responseTimeMs: elapsedMs,
                round: currentPuzzleIndex + 1
            })
        });

        if (res.ok) {
            const data = await res.json();
            if (data.cognitiveStats) {
                updateCognitiveDisplay(data.cognitiveStats);
            }
        }
    } catch (e) {
        console.error('Error saving puzzle result', e);
    }
}

function showFeedback(isCorrect, message) {
    const banner = document.getElementById('feedback-banner');
    const text = document.getElementById('feedback-text');
    if (!banner || !text) return;

    banner.className = `feedback-banner ${isCorrect ? 'correct' : 'incorrect'}`;
    text.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas ${isCorrect ? 'fa-check-circle' : 'fa-exclamation-circle'}" style="font-size: 1.3rem;"></i>
            <div>
                <div><strong>${isCorrect ? 'Outstanding!' : 'Keep practicing!'}</strong></div>
                <div style="font-size: 0.88rem; font-weight: normal; margin-top: 2px;">${message}</div>
            </div>
        </div>
    `;
    banner.style.display = 'flex';
}

function hideFeedback() {
    const banner = document.getElementById('feedback-banner');
    if (banner) banner.style.display = 'none';
}

function loadNextPuzzle() {
    hideFeedback();
    currentPuzzleIndex++;
    if (currentCategory === 'patterns') renderPatternPuzzle();
    else if (currentCategory === 'memory') renderMemoryPuzzle();
    else if (currentCategory === 'stroop') renderStroopPuzzle();
    else if (currentCategory === 'logic') renderLogicPuzzle();
    else if (currentCategory === 'concentration') renderConcentrationPuzzle();
}

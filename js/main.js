document.addEventListener('DOMContentLoaded', () => {
    const getCurrentAccountId = () => {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null')?.id || 'guest';
        } catch {
            return 'guest';
        }
    };

    const getAccountStorageKey = key => `${key}:${getCurrentAccountId()}`;

    window.neuroAdaptStorage = {
        getItem(key) {
            const scopedKey = getAccountStorageKey(key);
            let value = localStorage.getItem(scopedKey);
            if (value === null && getCurrentAccountId() !== 'guest') {
                value = localStorage.getItem(key);
                if (value !== null) {
                    localStorage.setItem(scopedKey, value);
                    localStorage.removeItem(key);
                }
            }
            return value;
        },
        setItem(key, value) {
            localStorage.setItem(getAccountStorageKey(key), value);
        },
        removeItem(key) {
            localStorage.removeItem(getAccountStorageKey(key));
        },
        key: getAccountStorageKey
    };

    // Accessibility Widget Injection
    const widgetHTML = `
        <button class="access-widget-btn" aria-label="Accessibility options" aria-expanded="false" aria-controls="accessibilityPanel" title="Accessibility options">
            <i class="fas fa-universal-access"></i>
        </button>
        <div class="access-panel" id="accessibilityPanel" role="region" aria-label="Accessibility settings" aria-hidden="true" inert>
            <h3>Accessibility Settings</h3>
            
            <div class="access-option">
                <label>Text Size</label>
                <div class="access-controls" role="group" aria-label="Text size">
                    <button class="access-btn" data-action="text-size" data-value="normal" aria-label="Normal text size" title="Normal text size">A</button>
                    <button class="access-btn" data-action="text-size" data-value="large" aria-label="Large text" title="Large text">A+</button>
                    <button class="access-btn" data-action="text-size" data-value="xlarge" aria-label="Extra large text" title="Extra large text">A++</button>
                </div>
            </div>

            <div class="access-option">
                <label>Theme (Color Contrast)</label>
                <div class="access-controls" role="group" aria-label="Color theme">
                    <button class="access-btn" data-action="theme" data-value="light">Light</button>
                    <button class="access-btn" data-action="theme" data-value="dark">Dark</button>
                    <button class="access-btn" data-action="theme" data-value="high-contrast">High contrast</button>
                </div>
            </div>

            <div class="access-option">
                <label>Dyslexia Friendly Font</label>
                <div class="access-controls" role="group" aria-label="Font style">
                    <button class="access-btn" data-action="font" data-value="standard">Standard</button>
                    <button class="access-btn" data-action="font" data-value="dyslexia">Dyslexia-friendly</button>
                </div>
            </div>

            <div class="access-option">
                <label>Line spacing</label>
                <div class="access-controls" role="group" aria-label="Line spacing">
                    <button class="access-btn" data-action="line-spacing" data-value="normal">Standard</button>
                    <button class="access-btn" data-action="line-spacing" data-value="relaxed">Relaxed</button>
                </div>
            </div>

            <div class="access-option">
                <label>Word spacing</label>
                <div class="access-controls" role="group" aria-label="Word spacing">
                    <button class="access-btn" data-action="word-spacing" data-value="normal">Standard</button>
                    <button class="access-btn" data-action="word-spacing" data-value="wide">Wide</button>
                </div>
            </div>

            <div class="access-option">
                <label>Reading guide</label>
                <div class="access-controls" role="group" aria-label="Reading guide">
                    <button class="access-btn" data-action="reading-guide" data-value="off">Off</button>
                    <button class="access-btn" data-action="reading-guide" data-value="on">On</button>
                </div>
            </div>

            <div class="access-option">
                <label>Focus support</label>
                <div class="access-controls" role="group" aria-label="Focus support">
                    <button class="access-btn" data-action="focus-mode" data-value="off">Standard view</button>
                    <button class="access-btn" data-action="focus-mode" data-value="on">Focus view</button>
                </div>
            </div>

            <div class="access-option">
                <label for="focusTimerStatus">Focus block</label>
                <div class="focus-timer-controls">
                    <strong id="focusTimerStatus" role="status" aria-live="polite">15:00 focus</strong>
                    <button type="button" class="access-action-btn" id="focusTimerToggle">Start</button>
                    <button type="button" class="access-action-btn" id="focusTimerReset">Reset</button>
                </div>
            </div>

            <div class="access-option">
                <label>Read selected text</label>
                <div class="focus-timer-controls">
                    <button type="button" class="access-action-btn" id="readSelectionBtn">Read selection</button>
                    <button type="button" class="access-action-btn" id="stopReadingBtn">Stop</button>
                </div>
                <span id="readingStatus" class="access-help" role="status" aria-live="polite">Select text on the page, then choose Read selection.</span>
            </div>

            <div class="access-option">
                <label>Motion</label>
                <div class="access-controls" role="group" aria-label="Motion preference">
                    <button class="access-btn" data-action="motion" data-value="system">Use device setting</button>
                    <button class="access-btn" data-action="motion" data-value="reduced">Reduce motion</button>
                </div>
            </div>
            
            <div class="access-option">
                <label>Read text under cursor</label>
                <div class="access-controls" role="group" aria-label="Text-to-speech">
                    <button class="access-btn" data-action="tts" data-value="off">Off</button>
                    <button class="access-btn" data-action="tts" data-value="on">On</button>
                </div>
                <span class="access-help">Choose On, then pause your cursor over a heading, paragraph, link, or button to hear it read. Use Read selection for highlighted text.</span>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', widgetHTML);
    const readingGuide = document.createElement('div');
    readingGuide.className = 'reading-guide';
    readingGuide.setAttribute('aria-hidden', 'true');
    document.body.appendChild(readingGuide);

    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    const positionReadingGuide = (x, y) => {
        pointerX = x;
        pointerY = y;
        readingGuide.style.setProperty('--guide-x', `${pointerX}px`);
        readingGuide.style.top = `${pointerY}px`;
    };
    positionReadingGuide(pointerX, pointerY);

    window.addEventListener('pointermove', event => {
        if (document.body.classList.contains('reading-guide-on')) {
            positionReadingGuide(event.clientX, event.clientY);
        }
    }, { passive: true });
    document.addEventListener('focusin', event => {
        if (!document.body.classList.contains('reading-guide-on')) return;
        const bounds = event.target.getBoundingClientRect();
        positionReadingGuide(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    });

    const widgetBtn = document.querySelector('.access-widget-btn');
    const panel = document.querySelector('.access-panel');

    widgetBtn.addEventListener('click', () => {
        panel.classList.toggle('show');
        const isOpen = panel.classList.contains('show');
        widgetBtn.setAttribute('aria-expanded', String(isOpen));
        panel.setAttribute('aria-hidden', String(!isOpen));
        panel.toggleAttribute('inert', !isOpen);
        if (isOpen) panel.querySelector('.access-btn')?.focus();
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && panel.classList.contains('show')) {
            panel.classList.remove('show');
            widgetBtn.setAttribute('aria-expanded', 'false');
            panel.setAttribute('aria-hidden', 'true');
            panel.setAttribute('inert', '');
            widgetBtn.focus();
        }
    });

    // Handle Accessibility Settings
    const accessBtns = document.querySelectorAll('.access-btn');
    
    // Load saved settings
    const defaultSettings = {
            textSize: 'normal',
            theme: 'light',
            font: 'standard',
            lineSpacing: 'normal',
            wordSpacing: 'normal',
            readingGuide: 'off',
            focusMode: 'off',
            motion: 'system',
            tts: 'off'
    };

    const getSettings = () => {
        try {
            return { ...defaultSettings, ...JSON.parse(window.neuroAdaptStorage.getItem('neuroAdaptSettings') || '{}') };
        } catch (err) {
            return { ...defaultSettings };
        }
    };

    const loadSettings = () => {
        const settings = getSettings();
        applySettings(settings);
    };

    const applySettings = (settings) => {
        // Apply text size
        document.body.classList.remove('text-large', 'text-xlarge');
        if (settings.textSize !== 'normal') {
            document.body.classList.add(`text-${settings.textSize}`);
        }

        // Apply theme
        document.documentElement.setAttribute('data-theme', settings.theme);

        // Apply font
        if (settings.font === 'dyslexia') {
            document.body.classList.add('dyslexia-font');
        } else {
            document.body.classList.remove('dyslexia-font');
        }

        document.body.classList.toggle('line-relaxed', settings.lineSpacing === 'relaxed');
        document.body.classList.toggle('word-wide', settings.wordSpacing === 'wide');
        document.body.classList.toggle('reading-guide-on', settings.readingGuide === 'on');
        if (settings.readingGuide === 'on') positionReadingGuide(pointerX, pointerY);
        document.body.classList.toggle('focus-mode', settings.focusMode === 'on');
        document.body.classList.toggle('reduce-motion', settings.motion === 'reduced');

        // Update active states on buttons
        accessBtns.forEach(btn => {
            const action = btn.dataset.action;
            const value = btn.dataset.value;
            
            if (action === 'text-size' && value === settings.textSize) btn.classList.add('active');
            else if (action === 'text-size') btn.classList.remove('active');

            if (action === 'theme' && value === settings.theme) btn.classList.add('active');
            else if (action === 'theme') btn.classList.remove('active');

            if (action === 'font' && value === settings.font) btn.classList.add('active');
            else if (action === 'font') btn.classList.remove('active');
            
            const selectedValue = action === 'line-spacing' ? settings.lineSpacing
                : action === 'word-spacing' ? settings.wordSpacing
                    : action === 'reading-guide' ? settings.readingGuide
                        : action === 'focus-mode' ? settings.focusMode
                : action === 'motion' ? settings.motion
                    : action === 'tts' ? settings.tts : null;
            if (selectedValue !== null && value === selectedValue) btn.classList.add('active');
            else if (selectedValue !== null) btn.classList.remove('active');
        });

        // TTS setup
        if (settings.tts === 'on') {
            enableTTS();
        } else {
            disableTTS();
        }
    };

    accessBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const selectedBtn = e.target.closest('.access-btn');
            if (!selectedBtn) return;
            const action = selectedBtn.dataset.action;
            const value = selectedBtn.dataset.value;
            const settings = getSettings();

            if (action === 'text-size') settings.textSize = value;
            if (action === 'theme') settings.theme = value;
            if (action === 'font') settings.font = value;
            if (action === 'line-spacing') settings.lineSpacing = value;
            if (action === 'word-spacing') settings.wordSpacing = value;
            if (action === 'reading-guide') settings.readingGuide = value;
            if (action === 'focus-mode') settings.focusMode = value;
            if (action === 'motion') settings.motion = value;
            if (action === 'tts') settings.tts = value;

            window.neuroAdaptStorage.setItem('neuroAdaptSettings', JSON.stringify(settings));
            applySettings(settings);
        });
    });

    const focusTimerStatus = document.getElementById('focusTimerStatus');
    const focusTimerToggle = document.getElementById('focusTimerToggle');
    const focusTimerReset = document.getElementById('focusTimerReset');
    let focusTimerSeconds = 15 * 60;
    let focusTimerMode = 'focus';
    let focusTimerInterval = null;

    const renderFocusTimer = () => {
        const minutes = String(Math.floor(focusTimerSeconds / 60)).padStart(2, '0');
        const seconds = String(focusTimerSeconds % 60).padStart(2, '0');
        if (focusTimerStatus) focusTimerStatus.textContent = `${minutes}:${seconds} ${focusTimerMode}`;
    };

    focusTimerToggle.addEventListener('click', () => {
        if (focusTimerInterval) {
            clearInterval(focusTimerInterval);
            focusTimerInterval = null;
            focusTimerToggle.textContent = 'Resume';
            return;
        }
        if (focusTimerSeconds === 0) {
            focusTimerMode = 'focus';
            focusTimerSeconds = 15 * 60;
        }
        focusTimerToggle.textContent = 'Pause';
        focusTimerInterval = setInterval(() => {
            focusTimerSeconds -= 1;
            if (focusTimerSeconds <= 0) {
                focusTimerSeconds = 0;
                clearInterval(focusTimerInterval);
                focusTimerInterval = null;
                focusTimerMode = focusTimerMode === 'focus' ? 'break' : 'focus';
                focusTimerSeconds = focusTimerMode === 'break' ? 5 * 60 : 15 * 60;
                renderFocusTimer();
                focusTimerToggle.textContent = `Start ${focusTimerMode}`;
                return;
            }
            renderFocusTimer();
        }, 1000);
    });

    focusTimerReset.addEventListener('click', () => {
        clearInterval(focusTimerInterval);
        focusTimerInterval = null;
        focusTimerMode = 'focus';
        focusTimerSeconds = 15 * 60;
        focusTimerToggle.textContent = 'Start focus';
        renderFocusTimer();
    });

    document.getElementById('readSelectionBtn').addEventListener('click', () => {
        const selectedText = window.getSelection()?.toString().trim();
        const readingStatus = document.getElementById('readingStatus');
        if (!selectedText) {
            readingStatus.textContent = 'Select some text on the page first.';
            return;
        }
        if (!window.speechSynthesis) {
            readingStatus.textContent = 'Read aloud is not supported in this browser.';
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(selectedText);
        utterance.onend = () => { readingStatus.textContent = 'Finished reading selection.'; };
        utterance.onerror = () => { readingStatus.textContent = 'Could not read the selection aloud.'; };
        readingStatus.textContent = 'Reading selection.';
        window.speechSynthesis.speak(utterance);
    });

    document.getElementById('stopReadingBtn').addEventListener('click', () => {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        document.getElementById('readingStatus').textContent = 'Read aloud stopped.';
    });

    // Simple Text-to-Speech implementation
    let ttsEnabled = false;
    const hoverSpeakSelector = 'h1, h2, h3, h4, h5, h6, p, li, a, button, span, label, th, td, blockquote, summary, dt, dd, figcaption, legend, caption, [role="heading"]';
    let hoverSpeakTimer = null;
    let hoveredSpeakTarget = null;

    const speakHoveredText = (target) => {
        if (target.closest('i, svg, [aria-hidden="true"]')) return;
        const text = target.innerText || target.textContent || '';
        if (!text.trim()) return;
        if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.trim());
        utterance.lang = document.documentElement.lang || 'en-US';
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
    };

    const scheduleHoverSpeech = (target) => {
        if (!ttsEnabled || !target || target === hoveredSpeakTarget) return;
        hoveredSpeakTarget = target;
        clearTimeout(hoverSpeakTimer);
        hoverSpeakTimer = setTimeout(() => speakHoveredText(target), 450);
    };

    const handleHoverSpeech = (event) => {
        const eventTarget = event.target instanceof Element ? event.target : null;
        const target = eventTarget?.closest('i, svg, [aria-hidden="true"]')
            ? eventTarget.closest('a, button')
            : eventTarget?.closest(hoverSpeakSelector);
        scheduleHoverSpeech(target);
    };

    const handleHoverLeave = (event) => {
        if (!(event.target instanceof Element) || !hoveredSpeakTarget || !event.target.contains(hoveredSpeakTarget)) return;
        const nextTarget = event.relatedTarget instanceof Element
            ? event.relatedTarget.closest(hoverSpeakSelector)
            : null;
        if (nextTarget === hoveredSpeakTarget) return;
        clearTimeout(hoverSpeakTimer);
        hoveredSpeakTarget = null;
    };

    const enableTTS = () => {
        ttsEnabled = true;
        document.addEventListener('pointerover', handleHoverSpeech);
        document.addEventListener('pointerout', handleHoverLeave);
        document.addEventListener('focusin', handleHoverSpeech);
    };

    const disableTTS = () => {
        ttsEnabled = false;
        clearTimeout(hoverSpeakTimer);
        hoveredSpeakTarget = null;
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        document.removeEventListener('pointerover', handleHoverSpeech);
        document.removeEventListener('pointerout', handleHoverLeave);
        document.removeEventListener('focusin', handleHoverSpeech);
    };

    loadSettings();

    // --- Frontend ↔ Backend wiring ---
    async function fetchProfile() {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;
            const res = await fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } });
            if (!res.ok) return;
            const data = await res.json();
            const container = document.querySelector('.profiling-container');
            if (container) {
                const el = document.createElement('section');
                el.className = 'profile-summary card';
                const name = document.createElement('h3');
                name.textContent = data.name || 'Your profile';
                const title = document.createElement('p');
                title.className = 'profile-summary-title';
                title.textContent = data.title || 'NeuroAdaptAI Member & Learner';
                const bio = document.createElement('p');
                bio.textContent = data.bio || 'Add a short introduction to your portfolio to personalize this profile.';
                const skills = document.createElement('p');
                skills.className = 'profile-summary-skills';
                skills.textContent = `Skills: ${(data.skills || []).join(', ') || 'Add skills in your portfolio'}`;
                el.append(name, title, bio, skills);
                const first = container.querySelector('.progress-bar-container');
                if (first) container.insertBefore(el, first.nextSibling);
                else container.insertBefore(el, container.firstChild);
            }
        } catch (err) {
            console.error('fetchProfile error', err);
        }
    }

    function getLearningStateKey() {
        let userId = 'guest';
        try {
            userId = JSON.parse(localStorage.getItem('user') || 'null')?.id || userId;
        } catch (err) {
            console.warn('Could not read current user', err);
        }
        return `neuroAdaptLearning:${userId}`;
    }

    function readLearningState() {
        const defaults = { focus: 'all', weeklyGoal: 3, sessionMinutes: 25, completed: [] };
        try {
            const saved = JSON.parse(localStorage.getItem(getLearningStateKey()) || '{}');
            return {
                ...defaults,
                ...saved,
                completed: Array.isArray(saved.completed) ? saved.completed : []
            };
        } catch (err) {
            return defaults;
        }
    }

    function saveLearningState(state) {
        localStorage.setItem(getLearningStateKey(), JSON.stringify(state));
    }

    function getWeekStart() {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
        return date.getTime();
    }

    function matchesLearningFocus(resource, focus) {
        const keywords = {
            communication: /communication|email|inclusive team|meeting|work preferences/i,
            prioritization: /priorit|task|time management|planning|attention|transition/i,
            feedback: /feedback/i,
            professional: /professional|behavior|workplace|self-advocacy|sensory/i,
            leadership: /leadership/i
        };
        return keywords[focus]?.test(`${resource.title} ${resource.description || ''}`) || false;
    }

    function updateLearningDashboard(resources) {
        const state = readLearningState();
        const completedIds = new Set(state.completed.map(item => String(item.id)));
        const completedThisWeek = state.completed.filter(item => item.completedAt >= getWeekStart()).length;
        const nextResource = resources
            .filter(resource => !completedIds.has(String(resource.id)))
            .sort((first, second) => Number(matchesLearningFocus(second, state.focus)) - Number(matchesLearningFocus(first, state.focus)))[0];
        const progress = JSON.parse(window.neuroAdaptStorage.getItem('neuroAdaptProgress') || '{}');

        const employabilityEl = document.getElementById('overallEmployabilityValue');
        const modulesEl = document.getElementById('modulesCompletedValue');
        const paceEl = document.getElementById('learningPaceValue');
        const growthEl = document.getElementById('recentGrowthValue');
        if (employabilityEl) employabilityEl.textContent = progress.employability ? `${progress.employability}%` : '--';
        if (modulesEl) modulesEl.textContent = `${completedIds.size} / ${resources.length}`;
        if (paceEl) paceEl.textContent = `${completedThisWeek} / ${state.weeklyGoal}`;
        if (growthEl) growthEl.textContent = `+${completedThisWeek} this week`;

        const nextTitle = document.getElementById('planNextTitle');
        const nextCopy = document.getElementById('planNextCopy');
        const weeklyProgress = document.getElementById('weeklyGoalProgress');
        const weeklyLabel = document.getElementById('weeklyGoalLabel');
        if (nextTitle) nextTitle.textContent = nextResource ? nextResource.title : 'All modules complete';
        if (nextCopy) {
            nextCopy.textContent = nextResource
                ? `Focus area: ${state.focus === 'all' ? 'your choice' : state.focus}. Suggested study block: ${state.sessionMinutes} minutes.`
                : 'You have completed every module in this learning path.';
        }
        if (weeklyLabel) weeklyLabel.textContent = `${completedThisWeek} of ${state.weeklyGoal} modules this week`;
        if (weeklyProgress) weeklyProgress.style.width = `${Math.min(100, (completedThisWeek / state.weeklyGoal) * 100)}%`;
        return { state, completedIds };
    }

    const learningLessons = {
        1: [
            { title: 'Start with the purpose', copy: 'Before writing, decide what the reader needs to know or do. Put that purpose near the beginning.', example: 'Purpose: ask your teammate to review the draft by Thursday.', practice: 'Write one sentence that states the main reason for an email you need to send.' },
            { title: 'Make the message easy to scan', copy: 'Use a subject that names the topic. Keep each paragraph focused on one idea. Put a request and its due date on their own line.', example: 'Subject: Review needed by Thursday\nCould you review the attached draft by Thursday afternoon?', practice: 'Take a long message and split it into a subject, one key point, and one clear request.' },
            { title: 'Close with the next step', copy: 'Check names, dates, and attachments. Say what happens next, then use a polite closing. A short proofread can prevent confusion.', example: 'I will combine the comments on Friday. Thank you, Maya', practice: 'Before sending a practice email, check: purpose, request, date, and next step.' }
        ],
        2: [
            { title: 'Turn tasks into actions', copy: 'Write each task as a small action that starts with a verb. If a task feels too large, describe the first visible step.', example: 'Instead of “quarterly report,” write “open last quarter’s report and copy the current figures.”', practice: 'Choose one task you have been putting off and write its first five-minute action.' },
            { title: 'Choose what matters next', copy: 'Compare urgency, impact, and dependencies. A task needed by someone else may need attention before a task that only affects your own schedule.', example: 'Send the figures your teammate needs today, then polish the optional chart.', practice: 'Pick two tasks. Which has the earlier deadline or blocks someone else?' },
            { title: 'Work in a short block', copy: 'Choose one action and work on it for a manageable period. When the block ends, note what changed and decide the next action.', example: 'Work for 15 minutes on the outline. Stop, save it, and write “add two examples” as the next step.', practice: 'Set one short work block and decide what “done for this block” means.' }
        ],
        3: [
            { title: 'Listen for the specific point', copy: 'When you receive feedback, pause and identify the behavior or outcome being discussed. You do not need to respond immediately.', example: '“The report was helpful. Add the source beside each chart next time.”', practice: 'Restate a piece of feedback in neutral words, without judging yourself.' },
            { title: 'Ask a useful question', copy: 'If feedback is unclear, ask for one example or the expected standard. This turns a broad comment into something you can act on.', example: '“Could you show me one chart that needs a source note?”', practice: 'Write one calm question that would help clarify feedback you have received.' },
            { title: 'Choose one next action', copy: 'Pick a specific change, try it, and check whether it helped. You can follow up after you have had a chance to practice.', example: 'Add a source line under each chart in the next report, then ask for a quick review.', practice: 'Turn one piece of feedback into an action you can complete this week.' }
        ],
        4: [
            { title: 'Make expectations visible', copy: 'Professional habits are easier when expectations are clear. Confirm the goal, owner, and deadline when starting shared work.', example: '“I will prepare the outline by Tuesday. You will add the data by Thursday.”', practice: 'For a shared task, write down who owns the next step and when it is due.' },
            { title: 'Communicate changes early', copy: 'If timing or priorities change, share the update as soon as you can. Include what changed and what support or decision is needed.', example: '“The review is taking longer than expected. I can send the first section today and the rest tomorrow.”', practice: 'Draft a short update for a task that may miss its original deadline.' },
            { title: 'Repair misunderstandings', copy: 'If a misunderstanding happens, describe the issue without blame, confirm what each person needs, and agree on a next step.', example: '“I think we used different versions. Let us confirm the final file and review time.”', practice: 'Write one sentence that resets a conversation toward a shared goal.' }
        ],
        5: [
            { title: 'Think about your audience', copy: 'Start with what the other person needs to understand or decide. Include only the context that helps them take the next step.', example: '“Please choose option A or B by Monday so we can schedule the launch.”', practice: 'Name the audience and the one action you want them to take.' },
            { title: 'Use one idea at a time', copy: 'Short sentences and focused paragraphs make messages easier to follow. Explain unfamiliar terms before using abbreviations.', example: 'First explain the change. Then state who it affects. End with the action and date.', practice: 'Break a multi-part explanation into three short points.' },
            { title: 'Check understanding', copy: 'Choose a channel that fits the message. For complex work, summarize decisions in writing and invite questions about anything unclear.', example: '“To confirm, we agreed to test the new form with five users this week.”', practice: 'Write a one-sentence summary of a decision and its next step.' }
        ],
        6: [
            { title: 'Set a shared outcome', copy: 'Leadership starts with a clear goal. Explain why it matters and what a useful result looks like.', example: '“By Friday, we need a tested sign-up flow that works on mobile.”', practice: 'Describe a team goal and how you would recognize that it is complete.' },
            { title: 'Match support to the task', copy: 'Agree on owners, strengths, and check-in points. Give people room to choose their approach while keeping the outcome clear.', example: '“You own the test plan. I can help review it Wednesday if that would be useful.”', practice: 'For a shared task, identify an owner and one helpful check-in.' },
            { title: 'Remove blockers and learn', copy: 'Ask what is getting in the way. Help resolve the blocker, then review what worked so the team can improve next time.', example: '“The test account is unavailable. I will arrange access today so testing can continue.”', practice: 'Name one likely blocker and a practical way to address it.' }
        ],
        7: [
            { title: 'Notice your work patterns', copy: 'Pay attention to when different tasks feel easier or harder. Treat this as information about your work setup, not a measure of your ability.', example: 'You may notice that planning feels easier earlier in the day, while routine tasks work better later.', practice: 'Choose one task and note when and where it feels easiest to begin.' },
            { title: 'Build a flexible work block', copy: 'Pick one clear outcome, define the first small action, and choose a time block that feels manageable. Add a reminder or break if it helps.', example: '“For 15 minutes, I will draft three headings. Then I will stand up and review what is next.”', practice: 'Plan one work block with an outcome, first action, and stopping point.' },
            { title: 'Review and adjust', copy: 'At the end of a block, notice what helped and what got in the way. Change one part of the plan next time instead of expecting one routine to work every day.', example: 'If interruptions broke your focus, try a quieter time or a short status message before the next block.', practice: 'Name one adjustment you could test in your next work session.' }
        ],
        8: [
            { title: 'Describe the work barrier', copy: 'Start with a specific task or situation that is difficult to manage. Focus on the work impact and the support that could help.', example: '“I miss details when meeting actions are only spoken. A written action list would help me follow through.”', practice: 'Describe one work situation and the practical effect it has on your task.' },
            { title: 'Make a clear request', copy: 'Ask for one concrete change or tool. You can offer a short trial so you and your team can see whether it helps.', example: '“Could we try sending the agenda before our weekly meeting for the next month?”', practice: 'Turn a general need into one specific request you feel comfortable making.' },
            { title: 'Agree on a follow-up', copy: 'Confirm what will happen next, who will do it, and when you will review the arrangement. Keep the conversation focused on finding a workable approach.', example: '“I will try the written agenda. Let us check in after two meetings to see if it is useful.”', practice: 'Write a short follow-up plan with a next step and review date.' }
        ],
        9: [
            { title: 'Make expectations explicit', copy: 'Teams work more smoothly when tasks have a clear owner, outcome, and due date. Write down decisions that people may need to revisit.', example: '“Jordan drafts the outline by Tuesday. Sam reviews it by Thursday.”', practice: 'Rewrite a vague team request with an owner, action, and due date.' },
            { title: 'Choose a useful channel', copy: 'Match the channel to the purpose. A quick chat can resolve a small question; a written note can preserve decisions and detailed instructions.', example: 'Use a short call to discuss options, then send a written summary of the decision.', practice: 'Choose a channel for a task you have and say why it fits.' },
            { title: 'Check shared understanding', copy: 'Invite questions and summarize the next step. Do not assume that silence means everyone has the same information or plan.', example: '“I will send the draft today. Please reply if the deadline or owner should be different.”', practice: 'Write a check-in question that makes it easy for a teammate to correct a misunderstanding.' }
        ],
        10: [
            { title: 'Notice the environment', copy: 'Identify sounds, lighting, interruptions, or other conditions that affect a particular task. Needs can vary by person, place, and activity.', example: 'You may find background conversation distracting during writing but useful during a routine task.', practice: 'Name one environmental condition that changes how a task feels for you.' },
            { title: 'Try one practical adjustment', copy: 'If it is available and appropriate, test one small change at a time. Examples include moving to a quieter space, using written instructions, or reducing interruptions.', example: 'Try a 20-minute quiet block for writing, then compare it with your usual setup.', practice: 'Choose one adjustment that is realistic in your current work setting.' },
            { title: 'Keep what works', copy: 'Notice whether the change helped you complete the task or feel more comfortable. Keep, adapt, or stop the experiment based on your experience.', example: 'If the quiet space helps with reports but not calls, use it only for report-writing blocks.', practice: 'Decide what you will observe to tell whether your adjustment is useful.' }
        ],
        11: [
            { title: 'Leave yourself a return point', copy: 'Before switching tasks, write down what is finished and the next action. This makes it easier to resume without holding every detail in memory.', example: '“Draft saved. Next: add the totals in the final column.”', practice: 'Write a one-line return point for a task you are working on.' },
            { title: 'Use a transition cue', copy: 'A consistent cue can help mark a change. Save your work, check the next task, and use a reminder or brief reset before starting.', example: 'When a calendar alert sounds, save the current file, note the next step, then open the meeting notes.', practice: 'Choose a simple cue you could use when moving between two tasks.' },
            { title: 'Restart after an interruption', copy: 'When you return, read your return point and choose only the next action. You do not need to reconstruct the whole task before beginning.', example: 'Read “add the totals,” open the spreadsheet, and enter the first total.', practice: 'Name one interruption-prone task and create a restart note for it.' }
        ],
        12: [
            { title: 'Prepare a clear purpose', copy: 'Ask for the meeting goal, agenda, and any material you need to review. Knowing the purpose can make it easier to decide what to prepare.', example: '“Could you share the agenda and the decision we need to make before the meeting?”', practice: 'Write one question that would help you prepare for an upcoming meeting.' },
            { title: 'Choose ways to participate', copy: 'Participation can include speaking, using chat, sharing notes, or asking for a moment to think. Agree on options that fit the meeting and the people involved.', example: '“I will add my questions in the chat while I review the proposal.”', practice: 'Choose one participation option you could use in a meeting.' },
            { title: 'Confirm decisions afterward', copy: 'A short written summary can help everyone remember decisions, owners, and dates. Invite corrections if anything is missing.', example: '“Decision: use version B. Lee will update the draft by Friday.”', practice: 'Draft a two-line summary with one decision and its next action.' }
        ],
        13: [
            { title: 'Identify what helps you contribute', copy: 'Think about the information, timing, and environment that make a task easier to do well. Share only what is relevant to the work conversation.', example: 'You may work best with written priorities and a short check-in after a project begins.', practice: 'List one work condition that helps you do a task successfully.' },
            { title: 'Describe a useful preference', copy: 'Use a specific, practical statement. You can describe what helps without sharing personal or medical details.', example: '“I follow detailed requests best when I can refer to them in writing.”', practice: 'Write one sentence describing a work preference and the task it supports.' },
            { title: 'Check whether it is working', copy: 'After trying a new working agreement, ask whether it helped both the task and the team. Adjust it together if the situation changes.', example: '“The written priorities helped this week. Could we keep using them for project handoffs?”', practice: 'Choose a time to review a work preference you have shared.' }
        ],
        14: [
            { title: 'Notice when you need a pause', copy: 'Pay attention to signs that continuing in the same way is not helping, such as losing your place or rereading without taking anything in. A pause is a planning choice, not a failure.', example: 'You notice you have read the same paragraph several times and decide to step away briefly.', practice: 'Name one sign that tells you a short pause may help.' },
            { title: 'Pick a small reset', copy: 'Choose a brief action that suits your setting, such as getting water, stretching, or moving to a quieter spot. Keep the next step small and clear.', example: 'Take a two-minute break, then return to write the first sentence of the update.', practice: 'Choose one reset action and a manageable next task.' },
            { title: 'Return without rushing', copy: 'Use your next action or notes to restart. If the task still feels difficult, adjust the plan or ask about priorities rather than forcing a longer work session.', example: '“I have ten minutes now. I will complete the outline and schedule the details for later.”', practice: 'Write a realistic next step for returning to a task after a pause.' }
        ]
    };

    async function fetchLearning() {
        try {
            const res = await fetch('/api/learning');
            if (!res.ok) return;
            const data = await res.json();
            const list = document.querySelector('.module-list');
            if (list) {
                const resources = Array.isArray(data.resources) ? data.resources : [];
                const focusSelect = document.getElementById('learningFocus');
                const goalSelect = document.getElementById('weeklyGoal');
                const sessionSelect = document.getElementById('sessionMinutes');
                const lessonDialog = document.getElementById('lessonDialog');
                const lessonPosition = document.getElementById('lessonPosition');
                const lessonProgress = document.getElementById('lessonProgress');
                const lessonTitle = document.getElementById('lessonTitle');
                const lessonCopy = document.getElementById('lessonCopy');
                const lessonExample = document.getElementById('lessonExample');
                const lessonPractice = document.getElementById('lessonPractice');
                const lessonPrevious = document.getElementById('lessonPrevious');
                const lessonNext = document.getElementById('lessonNext');
                const lessonReadAloud = document.getElementById('lessonReadAloud');
                const lessonClose = document.getElementById('lessonClose');
                let activeLesson = [];
                let activeLessonIndex = 0;

                function renderLessonStep() {
                    const step = activeLesson[activeLessonIndex];
                    if (!step) return;
                    lessonPosition.textContent = `Step ${activeLessonIndex + 1} of ${activeLesson.length}`;
                    lessonProgress.max = activeLesson.length;
                    lessonProgress.value = activeLessonIndex + 1;
                    lessonTitle.textContent = `${activeLessonResource.title}: ${step.title}`;
                    lessonCopy.textContent = step.copy;
                    lessonExample.textContent = step.example;
                    lessonPractice.textContent = step.practice;
                    lessonPrevious.disabled = activeLessonIndex === 0;
                    lessonNext.textContent = activeLessonIndex === activeLesson.length - 1 ? 'Finish lesson' : 'Next';
                    document.querySelector('.lesson-body').scrollTop = 0;
                }

                let activeLessonResource = null;
                lessonPrevious.addEventListener('click', () => {
                    if (activeLessonIndex > 0) {
                        activeLessonIndex -= 1;
                        renderLessonStep();
                    }
                });
                lessonNext.addEventListener('click', () => {
                    if (activeLessonIndex < activeLesson.length - 1) {
                        activeLessonIndex += 1;
                        renderLessonStep();
                    } else {
                        lessonDialog.close();
                    }
                });
                lessonReadAloud.addEventListener('click', () => {
                    if (!window.speechSynthesis) return;
                    const step = activeLesson[activeLessonIndex];
                    window.speechSynthesis.cancel();
                    window.speechSynthesis.speak(new SpeechSynthesisUtterance(
                        `${lessonTitle.textContent}. ${step.copy} Example. ${step.example} Try it. ${step.practice}`
                    ));
                });
                lessonClose.addEventListener('click', () => lessonDialog.close());
                lessonDialog.addEventListener('close', () => {
                    if (window.speechSynthesis) window.speechSynthesis.cancel();
                });

                function renderModules() {
                    const { state, completedIds } = updateLearningDashboard(resources);
                    if (focusSelect) focusSelect.value = state.focus;
                    if (goalSelect) goalSelect.value = String(state.weeklyGoal);
                    if (sessionSelect) sessionSelect.value = String(state.sessionMinutes);
                    const ordered = [...resources].sort((first, second) => {
                        const firstDone = completedIds.has(String(first.id));
                        const secondDone = completedIds.has(String(second.id));
                        if (firstDone !== secondDone) return Number(firstDone) - Number(secondDone);
                        return Number(matchesLearningFocus(second, state.focus)) - Number(matchesLearningFocus(first, state.focus));
                    });
                    const recommendedId = ordered.find(resource => !completedIds.has(String(resource.id)))?.id;
                    list.replaceChildren();

                    ordered.forEach(resource => {
                        const completed = completedIds.has(String(resource.id));
                        const item = document.createElement('article');
                        item.className = `module-item${completed ? ' completed' : ''}`;
                        const info = document.createElement('div');
                        info.className = 'module-info';
                        const icon = document.createElement('div');
                        icon.className = 'module-icon';
                        icon.innerHTML = '<i class="fas fa-book" aria-hidden="true"></i>';
                        const details = document.createElement('div');
                        details.className = 'module-details';
                        const title = document.createElement('h3');
                        title.textContent = resource.title;
                        const description = document.createElement('p');
                        description.textContent = resource.description || '';
                        details.append(title, description);
                        if (resource.platform) {
                            const badge = document.createElement('span');
                            badge.className = 'badge badge-adaptive';
                            badge.textContent = resource.platform;
                            details.appendChild(badge);
                        }
                        if (resource.duration) {
                            const duration = document.createElement('span');
                            duration.className = 'module-duration';
                            duration.textContent = resource.duration;
                            details.appendChild(duration);
                        }
                        if (resource.id === recommendedId) {
                            const badge = document.createElement('span');
                            badge.className = 'badge badge-recommended';
                            badge.textContent = 'Recommended next';
                            details.appendChild(badge);
                        }
                        if (completed) {
                            const badge = document.createElement('span');
                            badge.className = 'badge badge-completed';
                            badge.textContent = 'Completed';
                            details.appendChild(badge);
                        }
                        info.append(icon, details);

                        const actions = document.createElement('div');
                        actions.className = 'module-actions';
                        if (resource.url) {
                            const start = document.createElement('a');
                            start.className = 'action-btn btn-start';
                            start.href = resource.url;
                            start.target = '_blank';
                            start.rel = 'noopener noreferrer';
                            start.textContent = 'Start course';
                            actions.appendChild(start);
                        }
                        const readLesson = document.createElement('button');
                        readLesson.className = 'action-btn';
                        readLesson.type = 'button';
                        readLesson.textContent = 'Read lesson';
                        readLesson.setAttribute('aria-label', `Read lesson: ${resource.title}`);
                        readLesson.addEventListener('click', () => {
                            activeLessonResource = resource;
                            activeLesson = learningLessons[resource.id] || [{
                                title: 'Key idea',
                                copy: resource.description || 'Review the course topic and choose one idea to practice.',
                                example: 'Connect the idea to a situation you may encounter at work.',
                                practice: 'Write one small action you can try this week.'
                            }];
                            activeLessonIndex = 0;
                            renderLessonStep();
                            lessonDialog.showModal();
                            lessonNext.focus();
                        });
                        const complete = document.createElement('button');
                        complete.className = 'action-btn btn-complete';
                        complete.type = 'button';
                        complete.textContent = completed ? 'Undo' : 'Mark complete';
                        complete.addEventListener('click', () => {
                            const latest = readLearningState();
                            const existingIndex = latest.completed.findIndex(entry => String(entry.id) === String(resource.id));
                            if (existingIndex >= 0) latest.completed.splice(existingIndex, 1);
                            else latest.completed.push({ id: resource.id, completedAt: Date.now() });
                            saveLearningState(latest);
                            renderModules();
                        });
                        actions.prepend(readLesson);
                        actions.appendChild(complete);
                        item.append(info, actions);
                        list.appendChild(item);
                    });
                }

                const preferences = document.getElementById('learningPreferences');
                if (preferences) {
                    preferences.addEventListener('change', event => {
                        const state = readLearningState();
                        if (event.target === focusSelect) state.focus = focusSelect.value;
                        if (event.target === goalSelect) state.weeklyGoal = Number(goalSelect.value);
                        if (event.target === sessionSelect) state.sessionMinutes = Number(sessionSelect.value);
                        saveLearningState(state);
                        renderModules();
                    });
                }
                renderModules();
            }
        } catch (err) {
            console.error('fetchLearning error', err);
        }
    }

    async function fetchInterviewQuestions() {
        try {
            const res = await fetch('/api/interview');
            if (!res.ok) return;
            const data = await res.json();
            const chat = document.getElementById('chatMessages');
            if (chat && data.questions && data.questions.length) {
                data.questions.forEach(q => {
                    const el = document.createElement('div');
                    el.className = 'msg ai';
                    el.textContent = q.question || q.text || 'Question';
                    chat.appendChild(el);
                });
                // scroll to bottom
                chat.scrollTop = chat.scrollHeight;
            }
        } catch (err) {
            console.error('fetchInterviewQuestions error', err);
        }
    }

    // Collect profiling answers
    const profilingAnswers = {};

    window.recordAnswer = function (questionNumber, choice) {
        profilingAnswers[`q${questionNumber}`] = choice;
        // persist locally in case of navigation
        window.neuroAdaptStorage.setItem('neuroProfileAnswers', JSON.stringify(profilingAnswers));
    };

    // Run appropriate fetches depending on page
    fetchProfile();
    fetchLearning();

    // ---- Interview Chat Handler ----
    let interviewConversationId = null;
    let currentSession = null;
    const roleQuestions = {
        'software-engineer': [
            'Tell me about a project where you solved a difficult technical problem.',
            'How do you approach debugging a production issue under pressure?',
            'What is your preferred stack and why?',
            'Describe a time you improved performance or scalability.'
        ],
        'product-manager': [
            'Tell me about a product decision you made that improved customer experience.',
            'How do you prioritize features when stakeholders disagree?',
            'How do you measure whether a product is successful?',
            'Describe a difficult trade-off you had to make.'
        ],
        'data-analyst': [
            'Tell me about a time you used data to influence a business decision.',
            'How do you validate the quality of a dataset?',
            'What metrics do you look at when measuring product health?',
            'How do you explain a confusing trend to a non-technical audience?'
        ],
        'ux-designer': [
            'Walk me through a design decision you made to improve usability.',
            'How do you incorporate user feedback into your design process?',
            'Describe a time you balanced business goals with user needs.',
            'How do you decide whether a design is ready to ship?'
        ],
        'customer-success': [
            'Tell me about a time you handled a difficult customer issue.',
            'How do you build trust with a customer who is frustrated?',
            'What metrics matter most in customer success?',
            'How do you balance customer needs with company goals?'
        ],
        teacher: [
            'How would you explain a difficult idea in more than one way?',
            'How do you plan a lesson with different learning needs in mind?',
            'Tell me about a time you helped someone feel included in a group.',
            'How do you check whether learners understood a lesson?'
        ],
        tutor: [
            'How do you find out what approach helps a learner understand a topic?',
            'What would you do if a learner became frustrated with a problem?',
            'How do you help a learner notice their own progress?',
            'How do you adapt a session when the original plan is not working?'
        ],
        librarian: [
            'How would you help someone find information when they are unsure where to start?',
            'Tell me about a time you organized information or materials.',
            'How would you make a library activity welcoming to different visitors?',
            'How do you handle several requests while keeping track of each one?'
        ],
        'admin-coordinator': [
            'How do you keep track of several deadlines and requests?',
            'Tell me about a process you made clearer or easier to follow.',
            'How do you make sure important details are not missed?',
            'What would you do if two people needed your help at the same time?'
        ],
        'writer-editor': [
            'How do you make complex information clear for a specific audience?',
            'Tell me about how you use feedback when revising a piece of writing.',
            'How do you organize a writing project with multiple parts?',
            'What steps help you check accuracy and consistency?'
        ],
        'research-assistant': [
            'How do you keep research notes organized and traceable?',
            'Tell me about a time you noticed an inconsistency in information or data.',
            'How would you explain a research finding to someone new to the topic?',
            'How do you plan careful work that has several stages?'
        ],
        'qa-tester': [
            'How do you describe a software issue so another person can reproduce it?',
            'How do you decide which parts of a change to test first?',
            'Tell me about a time you noticed a small detail that mattered.',
            'How do you keep test results clear and useful for the team?'
        ]
    };
    
    const interviewInput = document.getElementById('interviewInput');
    const sendMessageBtn = document.getElementById('sendMessageBtn');
    const chatMessages = document.getElementById('chatMessages');
    const roleSelect = document.getElementById('roleSelect');
    const timerValue = document.getElementById('timerValue');
    const startTimerBtn = document.getElementById('startTimerBtn');
    const resetTimerBtn = document.getElementById('resetTimerBtn');
    const historyList = document.getElementById('historyList');
    const micBtn = document.getElementById('micBtn');
    const cameraBtn = document.getElementById('cameraBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const endBtn = document.getElementById('endBtn');
    const userVideo = document.getElementById('userVideo');
    const statusIndicator = document.getElementById('statusIndicator');
    const interviewStatus = document.getElementById('interviewStatus');
    const interviewAvatar = document.querySelector('.ai-avatar');
    const voiceBtn = document.getElementById('voiceBtn');
    const replayVoiceBtn = document.getElementById('replayVoiceBtn');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const speechRecognition = SpeechRecognition ? new SpeechRecognition() : null;
    let voiceEnabled = true;
    let isListening = false;
    let interviewPaused = false;
    let interviewEnded = false;
    let isSubmittingInterviewMessage = false;
    let speechRecognitionFailed = false;
    let recognizedFinalTranscript = '';
    let latestAIText = '';

    function setInterviewStatus(message) {
        if (interviewStatus) interviewStatus.textContent = message;
    }

    function updateMicButton() {
        if (!micBtn) return;
        micBtn.classList.toggle('active', isListening);
        micBtn.title = isListening ? 'Stop listening' : 'Start speaking';
        micBtn.setAttribute('aria-label', micBtn.title);
        micBtn.dataset.state = isListening ? 'on' : 'off';
        if (statusIndicator) statusIndicator.classList.toggle('active', isListening || cameraEnabled);
        if (interviewAvatar) interviewAvatar.classList.toggle('listening', isListening);
    }

    function speakInterviewText(text) {
        latestAIText = text;
        if (!voiceEnabled || interviewPaused) return;
        if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
            setInterviewStatus('AI voice is not supported in this browser. You can continue with the transcript.');
            return;
        }

        try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
            utterance.onstart = () => {
                if (interviewAvatar) interviewAvatar.classList.add('speaking');
                setInterviewStatus('AI is speaking.');
            };
            utterance.onend = () => {
                if (interviewAvatar) interviewAvatar.classList.remove('speaking');
                setInterviewStatus(isListening ? 'Listening to your answer.' : 'Your turn. Select the microphone to answer aloud, or type below.');
            };
            utterance.onerror = (event) => {
                if (interviewAvatar) interviewAvatar.classList.remove('speaking');
                const message = event.error === 'not-allowed'
                    ? 'Allow audio playback in your browser, then select Replay AI prompt.'
                    : 'AI voice could not play. Select Replay AI prompt to try again, or continue with the transcript.';
                setInterviewStatus(message);
            };
            window.speechSynthesis.resume();
            window.speechSynthesis.speak(utterance);
        } catch (error) {
            console.error('Interview speech error:', error);
            if (interviewAvatar) interviewAvatar.classList.remove('speaking');
            setInterviewStatus('AI voice could not play. Select Replay AI prompt to try again, or continue with the transcript.');
        }
    }

    if (speechRecognition) {
        speechRecognition.lang = 'en-US';
        speechRecognition.interimResults = true;
        speechRecognition.continuous = false;
        speechRecognition.onstart = () => {
            recognizedFinalTranscript = '';
            speechRecognitionFailed = false;
            setInterviewStatus('Listening to your answer.');
        };
        speechRecognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';
            for (let index = 0; index < event.results.length; index += 1) {
                const transcript = event.results[index][0].transcript;
                if (event.results[index].isFinal) finalTranscript += `${transcript} `;
                else interimTranscript += transcript;
            }
            recognizedFinalTranscript = finalTranscript.trim();
            if (interviewInput) {
                interviewInput.value = `${recognizedFinalTranscript} ${interimTranscript}`.trim();
            }
        };
        speechRecognition.onerror = (event) => {
            speechRecognitionFailed = true;
            const message = event.error === 'not-allowed'
                ? 'Microphone access was denied. Allow microphone access or type your answer.'
                : 'Speech recognition stopped. You can try again or type your answer.';
            setInterviewStatus(message);
        };
        speechRecognition.onend = () => {
            isListening = false;
            updateMicButton();
            if (interviewPaused || interviewEnded || isSubmittingInterviewMessage) return;
            if (recognizedFinalTranscript) {
                if (interviewInput) interviewInput.value = recognizedFinalTranscript;
                sendInterviewMessage();
            } else if (!speechRecognitionFailed) {
                setInterviewStatus('I did not catch a complete reply. Try speaking again or type your answer.');
            }
        };
    }

    if (voiceBtn) {
        voiceBtn.addEventListener('click', () => {
            voiceEnabled = !voiceEnabled;
            voiceBtn.classList.toggle('active', voiceEnabled);
            voiceBtn.setAttribute('aria-pressed', String(voiceEnabled));
            voiceBtn.title = voiceEnabled ? 'Mute AI voice' : 'Enable AI voice';
            voiceBtn.setAttribute('aria-label', voiceBtn.title);
            voiceBtn.innerHTML = `<i class="fas fa-volume-${voiceEnabled ? 'high' : 'xmark'}"></i>`;
            if (!voiceEnabled && window.speechSynthesis) {
                window.speechSynthesis.cancel();
                if (interviewAvatar) interviewAvatar.classList.remove('speaking');
                setInterviewStatus('AI voice is off. You can continue with the transcript.');
            } else {
                if (latestAIText) {
                    speakInterviewText(latestAIText);
                } else {
                    setInterviewStatus('AI voice is on.');
                }
            }
        });
    }

    if (replayVoiceBtn) {
        replayVoiceBtn.addEventListener('click', () => {
            if (!latestAIText) {
                setInterviewStatus('There is no AI prompt to replay yet.');
                return;
            }
            if (!voiceEnabled) {
                setInterviewStatus('Turn on AI voice before replaying the prompt.');
                return;
            }
            speakInterviewText(latestAIText);
        });
    }

    function formatTime(totalSeconds) {
        const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    let timerSeconds = 60;
    let timerInterval = null;

    function resetTimer() {
        timerSeconds = 60;
        if (timerValue) timerValue.textContent = formatTime(timerSeconds);
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    function startTimer() {
        if (timerInterval) return;
        timerInterval = setInterval(() => {
            if (timerSeconds <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                if (chatMessages) {
                    const timeoutMsg = document.createElement('div');
                    timeoutMsg.className = 'msg ai';
                    timeoutMsg.textContent = 'Time is up. Please summarize your main points and focus on clarity.';
                    chatMessages.appendChild(timeoutMsg);
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                    speakInterviewText(timeoutMsg.textContent);
                }
                return;
            }
            timerSeconds -= 1;
            if (timerValue) timerValue.textContent = formatTime(timerSeconds);
        }, 1000);
    }

    function getSavedHistory() {
        try {
            return JSON.parse(window.neuroAdaptStorage.getItem('neuroAdaptInterviewHistory') || '[]');
        } catch {
            return [];
        }
    }

    function renderHistory() {
        if (!historyList) return;
        const history = getSavedHistory();
        historyList.innerHTML = '';

        if (!history.length) {
            const li = document.createElement('li');
            li.textContent = 'No saved sessions yet';
            historyList.appendChild(li);
            return;
        }

        history.slice(0, 5).forEach(session => {
            const li = document.createElement('li');
            const info = document.createElement('span');
            info.textContent = `${session.roleLabel || 'Interview'} • ${new Date(session.date).toLocaleDateString()}`;
            const loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.textContent = 'Load';
            loadBtn.addEventListener('click', () => {
                if (!chatMessages) return;
                chatMessages.innerHTML = '';
                (session.messages || []).forEach(msg => {
                    const el = document.createElement('div');
                    el.className = `msg ${msg.role === 'user' ? 'user' : 'ai'}`;
                    el.textContent = msg.content;
                    chatMessages.appendChild(el);
                });
                chatMessages.scrollTop = chatMessages.scrollHeight;
                if (roleSelect) roleSelect.value = session.role || roleSelect.value;
            });
            li.appendChild(info);
            li.appendChild(loadBtn);
            historyList.appendChild(li);
        });
    }

    function saveSessionToHistory() {
        if (!currentSession || !currentSession.messages || currentSession.messages.length === 0) return;
        const history = getSavedHistory();
        history.unshift({
            date: currentSession.date,
            role: currentSession.role,
            roleLabel: currentSession.roleLabel,
            messages: currentSession.messages
        });
        window.neuroAdaptStorage.setItem('neuroAdaptInterviewHistory', JSON.stringify(history.slice(0, 5)));
        renderHistory();
    }

    function beginSession(role = roleSelect?.value || 'software-engineer') {
        const roleMap = {
            'software-engineer': 'Software Engineer',
            'product-manager': 'Product Manager',
            'data-analyst': 'Data Analyst',
            'ux-designer': 'UX Designer',
            'customer-success': 'Customer Success',
            teacher: 'Teacher / Educator',
            tutor: 'Tutor / Learning Support',
            librarian: 'Library Assistant',
            'admin-coordinator': 'Administrative Coordinator',
            'writer-editor': 'Writer / Editor',
            'research-assistant': 'Research Assistant',
            'qa-tester': 'Quality Assurance Tester'
        };

        if (!chatMessages) return;
        if (currentSession && currentSession.messages && currentSession.messages.length) {
            saveSessionToHistory();
        }

        currentSession = {
            date: new Date().toISOString(),
            role,
            roleLabel: roleMap[role] || 'Interview',
            messages: []
        };

        chatMessages.innerHTML = '';
        interviewPaused = false;
        interviewEnded = false;
        if (pauseBtn) {
            pauseBtn.classList.remove('active');
            pauseBtn.style.opacity = '1';
        }
        const intro = document.createElement('div');
        intro.className = 'msg ai';
        intro.textContent = `Hello! We are practicing as a ${roleMap[role] || 'professional'} candidate. ${roleQuestions[role]?.[0] || 'Tell me about yourself.'}`;
        chatMessages.appendChild(intro);
        currentSession.messages.push({ role: 'assistant', content: intro.textContent });
        chatMessages.scrollTop = chatMessages.scrollHeight;
        setInterviewStatus('AI voice is on. Select the microphone to answer aloud.');
        speakInterviewText(intro.textContent);
        interviewConversationId = null;
        resetTimer();
    }

    if (roleSelect) {
        roleSelect.addEventListener('change', () => beginSession(roleSelect.value));
    }
    if (startTimerBtn) startTimerBtn.addEventListener('click', startTimer);
    if (resetTimerBtn) resetTimerBtn.addEventListener('click', resetTimer);
    if (timerValue) timerValue.textContent = formatTime(timerSeconds);
    renderHistory();
    beginSession();

    if (interviewInput && sendMessageBtn && chatMessages) {
        const scoreValue = document.getElementById('scoreValue');
        const feedbackSummary = document.getElementById('feedbackSummary');
        const feedbackStrengths = document.getElementById('feedbackStrengths');

        function generateAnswerFeedback(answerText) {
            const text = answerText.trim();
            if (!text) {
                return {
                    score: 0,
                    summary: 'Your answer was empty. Try to include a clear example and a result.',
                    strengths: ['Add a concrete example.', 'Mention the impact of your action.']
                };
            }

            const words = text.split(/\s+/).length;
            const hasExample = /(example|when|for instance|during|while|I worked|I handled|I led|I improved)/i.test(text);
            const hasResult = /(result|impact|improved|increased|reduced|delivered|success|outcome|benefit)/i.test(text);
            const hasTeam = /(team|collaborated|worked with|together|support|helped)/i.test(text);
            const hasConfidence = /(I think|I believe|I would|I learned|I am confident|I enjoy)/i.test(text);

            let score = 50;
            if (words > 18) score += 12;
            if (hasExample) score += 12;
            if (hasResult) score += 12;
            if (hasTeam) score += 8;
            if (hasConfidence) score += 6;

            score = Math.min(100, Math.max(0, score));

            let summary = 'Your answer is clear and thoughtful. Add a stronger example and outcome to make it even more impactful.';
            const strengths = [];

            if (hasExample) {
                strengths.push('You included a relevant example or situation.');
            } else {
                strengths.push('Add a concrete example to show how you handled it.');
            }

            if (hasResult) {
                strengths.push('You highlighted the outcome or impact of your action.');
            } else {
                strengths.push('Mention the result or improvement you created.');
            }

            if (hasTeam || hasConfidence) {
                strengths.push('Your answer shows professionalism and self-awareness.');
            } else {
                strengths.push('Use more confident, role-specific language to sound more polished.');
            }

            if (score >= 85) summary = 'Strong answer. You communicated clearly, showed confidence, and gave a solid example.';
            else if (score >= 70) summary = 'Good answer. You have a solid start; adding a clearer outcome will make it stronger.';
            else if (score >= 50) summary = 'Fair answer. You are on the right track, but a stronger example and clearer impact will improve your response.';
            else summary = 'Your answer needs more structure. Include a situation, action, and result to sound more confident and professional.';

            return { score, summary, strengths: strengths.slice(0, 3) };
        }

        function addLocalFollowUp(answerText, feedback) {
            const answerExcerpt = answerText.length > 140 ? `${answerText.slice(0, 137).trim()}...` : answerText;
            const hasExample = /(for example|when|during|while|I worked|I handled|I led|I improved)/i.test(answerText);
            const hasOutcome = /(result|impact|improved|increased|reduced|delivered|success|outcome|benefit)/i.test(answerText);
            const role = roleSelect?.value || 'software-engineer';
            let question = 'What did you learn from that experience, and how would you apply it in this role?';
            if (!hasExample) {
                question = 'Could you describe one specific situation related to that and the steps you personally took?';
            } else if (!hasOutcome) {
                question = 'In that example, what changed because of your actions, and how did you know they made a difference?';
            } else if (role === 'software-engineer') {
                question = 'For the solution you described, what trade-offs did you consider, and what would you improve if you revisited it?';
            }
            const followUp = document.createElement('div');
            followUp.className = 'msg ai';
            followUp.textContent = `Thanks for sharing: “${answerExcerpt}.” ${feedback.summary} ${question}`;
            chatMessages.appendChild(followUp);
            if (currentSession) currentSession.messages.push({ role: 'assistant', content: followUp.textContent });
            chatMessages.scrollTop = chatMessages.scrollHeight;
            speakInterviewText(followUp.textContent);
        }

        function updateProgressDashboard(score) {
            const saved = JSON.parse(window.neuroAdaptStorage.getItem('neuroAdaptProgress') || '{}');
            const interviewScores = [...(saved.interviewScores || []), score].slice(-10);
            const next = {
                employability: Math.round(interviewScores.reduce((sum, value) => sum + value, 0) / interviewScores.length),
                interviewScores
            };

            window.neuroAdaptStorage.setItem('neuroAdaptProgress', JSON.stringify(next));

            const employabilityEl = document.getElementById('overallEmployabilityValue');
            if (employabilityEl) employabilityEl.textContent = `${next.employability}%`;
        }

        async function sendInterviewMessage() {
            const message = interviewInput.value.trim();
            if (!message || interviewPaused || isSubmittingInterviewMessage) return;
            isSubmittingInterviewMessage = true;

            if (window.speechSynthesis) window.speechSynthesis.cancel();
            if (interviewAvatar) interviewAvatar.classList.remove('speaking');
            if (isListening && speechRecognition) speechRecognition.stop();
            setInterviewStatus('Your reply was received. The AI is preparing a response.');

            // Add user message to chat
            const userMsg = document.createElement('div');
            userMsg.className = 'msg user';
            userMsg.textContent = message;
            chatMessages.appendChild(userMsg);
            chatMessages.scrollTop = chatMessages.scrollHeight;

            // Clear input
            interviewInput.value = '';
            sendMessageBtn.disabled = true;

            const feedback = generateAnswerFeedback(message);
            if (scoreValue) scoreValue.textContent = feedback.score;
            if (feedbackSummary) feedbackSummary.textContent = feedback.summary;
            if (feedbackStrengths) {
                feedbackStrengths.innerHTML = '';
                feedback.strengths.forEach(item => {
                    const li = document.createElement('li');
                    li.textContent = item;
                    feedbackStrengths.appendChild(li);
                });
            }
            if (currentSession) {
                currentSession.messages.push({ role: 'user', content: message });
            }
            updateProgressDashboard(feedback.score);

            try {
                // Send to backend
                const token = localStorage.getItem('token');
                const response = await fetch('/api/interview/chat', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({
                        message: message,
                        conversationId: interviewConversationId,
                        role: roleSelect?.value || 'general',
                        openingPrompt: currentSession?.messages.filter(entry => entry.role === 'assistant').pop()?.content || ''
                    })
                });

                const data = await response.json();

                if (data.success && data.response) {
                    interviewConversationId = data.conversationId;

                    const aiMsg = document.createElement('div');
                    aiMsg.className = 'msg ai';
                    aiMsg.textContent = data.response;
                    chatMessages.appendChild(aiMsg);
                    if (currentSession) {
                        currentSession.messages.push({ role: 'assistant', content: data.response });
                    }
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                    speakInterviewText(data.response);
                } else {
                    console.warn('Interview AI unavailable; using local prompt:', data.error);
                    addLocalFollowUp(message, feedback);
                }
            } catch (err) {
                console.error('Interview chat error:', err);
                addLocalFollowUp(message, feedback);
            } finally {
                isSubmittingInterviewMessage = false;
                sendMessageBtn.disabled = false;
                interviewInput.focus();
            }
        }

        sendMessageBtn.addEventListener('click', sendInterviewMessage);
        interviewInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendInterviewMessage();
            }
        });
    }

    // ---- Media Devices Handler (Microphone & Camera) ----
    let mediaStream = null;
    let audioContext = null;
    let analyser = null;
    let cameraEnabled = false;

    if (micBtn) {
        micBtn.addEventListener('click', () => {
            if (!speechRecognition) {
                setInterviewStatus('Speech recognition is not available in this browser. Type your answer below.');
                interviewInput?.focus();
                return;
            }
            if (interviewPaused) {
                setInterviewStatus('Resume the interview before speaking.');
                return;
            }
            if (interviewEnded) {
                setInterviewStatus('Choose a role to start a new interview before speaking.');
                return;
            }
            if (isSubmittingInterviewMessage) {
                setInterviewStatus('Please wait for the AI to finish responding before recording another answer.');
                return;
            }
            if (isListening) {
                speechRecognition.stop();
                return;
            }
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            try {
                speechRecognition.start();
                isListening = true;
                updateMicButton();
            } catch (err) {
                console.error('Speech recognition error:', err);
                setInterviewStatus('Could not start speech recognition. Check microphone permission or type your answer.');
            }
        });
    }

    if (cameraBtn) {
        cameraBtn.addEventListener('click', async () => {
            try {
                if (!cameraEnabled) {
                    // Request camera access
                    if (!mediaStream) {
                        mediaStream = await navigator.mediaDevices.getUserMedia({ 
                            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
                            audio: false
                        });
                    } else if (!mediaStream.getVideoTracks().length) {
                        const videoTrack = await navigator.mediaDevices.getUserMedia({ 
                            video: { width: { ideal: 1280 }, height: { ideal: 720 } }
                        });
                        videoTrack.getTracks().forEach(track => mediaStream.addTrack(track));
                    }

                    // Show video stream
                    userVideo.srcObject = mediaStream;
                    userVideo.play();
                    userVideo.style.display = 'block';

                    cameraEnabled = true;
                    cameraBtn.classList.add('active');
                    statusIndicator.classList.add('active');
                } else {
                    // Disable camera
                    if (mediaStream) {
                        mediaStream.getVideoTracks().forEach(track => track.enabled = false);
                    }
                    userVideo.style.display = 'none';
                    cameraEnabled = false;
                    cameraBtn.classList.remove('active');
                    if (!isListening) {
                        statusIndicator.classList.remove('active');
                    }
                }
            } catch (err) {
                console.error('Camera error:', err);
                alert('Could not access camera. Please check permissions.');
            }
        });
    }

    if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
            interviewPaused = !interviewPaused;
            mediaStream?.getTracks().forEach(track => track.enabled = !interviewPaused);
            pauseBtn.classList.toggle('active', interviewPaused);
            pauseBtn.style.opacity = interviewPaused ? '0.5' : '1';
            if (interviewPaused) {
                if (isListening && speechRecognition) speechRecognition.stop();
                if (window.speechSynthesis) window.speechSynthesis.pause();
                setInterviewStatus('Interview paused.');
            } else {
                if (window.speechSynthesis) window.speechSynthesis.resume();
                setInterviewStatus('Interview resumed. Select the microphone to answer aloud.');
            }
        });
    }

    if (endBtn) {
        endBtn.addEventListener('click', () => {
            interviewEnded = true;
            if (isListening && speechRecognition) speechRecognition.stop();
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            if (interviewAvatar) interviewAvatar.classList.remove('speaking', 'listening');
            setInterviewStatus('Interview ended. Start a new session by choosing a role.');
            if (currentSession && currentSession.messages && currentSession.messages.length) {
                saveSessionToHistory();
            }
            if (mediaStream) {
                mediaStream.getTracks().forEach(track => track.stop());
                mediaStream = null;
                audioContext = null;
                analyser = null;
            }
            userVideo.style.display = 'none';
            micBtn.classList.remove('active');
            cameraBtn.classList.remove('active');
            statusIndicator.classList.remove('active');
            cameraEnabled = false;
            resetTimer();
            alert('Interview ended. Thank you for practicing!');
        });
    }
});

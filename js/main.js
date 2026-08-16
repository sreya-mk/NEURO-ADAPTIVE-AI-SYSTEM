document.addEventListener('DOMContentLoaded', () => {
    // Accessibility Widget Injection
    const widgetHTML = `
        <button class="access-widget-btn" aria-label="Accessibility Options" title="Accessibility Options">
            <i class="fas fa-universal-access"></i>
        </button>
        <div class="access-panel">
            <h3>Accessibility Settings</h3>
            
            <div class="access-option">
                <label>Text Size</label>
                <div class="access-controls">
                    <button class="access-btn active" data-action="text-size" data-value="normal">A</button>
                    <button class="access-btn" data-action="text-size" data-value="large">A+</button>
                    <button class="access-btn" data-action="text-size" data-value="xlarge">A++</button>
                </div>
            </div>

            <div class="access-option">
                <label>Theme (Color Contrast)</label>
                <div class="access-controls">
                    <button class="access-btn active" data-action="theme" data-value="light">Light</button>
                    <button class="access-btn" data-action="theme" data-value="dark">Dark</button>
                    <button class="access-btn" data-action="theme" data-value="high-contrast">High</button>
                </div>
            </div>

            <div class="access-option">
                <label>Dyslexia Friendly Font</label>
                <div class="access-controls">
                    <button class="access-btn active" data-action="font" data-value="standard">Standard</button>
                    <button class="access-btn" data-action="font" data-value="dyslexia">Dyslexia</button>
                </div>
            </div>
            
            <div class="access-option">
                <label>Text-to-Speech (Hover)</label>
                <div class="access-controls">
                    <button class="access-btn active" data-action="tts" data-value="off">Off</button>
                    <button class="access-btn" data-action="tts" data-value="on">On</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', widgetHTML);

    const widgetBtn = document.querySelector('.access-widget-btn');
    const panel = document.querySelector('.access-panel');

    widgetBtn.addEventListener('click', () => {
        panel.classList.toggle('show');
    });

    // Handle Accessibility Settings
    const accessBtns = document.querySelectorAll('.access-btn');
    
    // Load saved settings
    const loadSettings = () => {
        const settings = JSON.parse(localStorage.getItem('neuroAdaptSettings')) || {
            textSize: 'normal',
            theme: 'light',
            font: 'standard',
            tts: 'off'
        };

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
            
            if (action === 'tts' && value === settings.tts) btn.classList.add('active');
            else if (action === 'tts') btn.classList.remove('active');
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
            const action = e.target.dataset.action;
            const value = e.target.dataset.value;
            
            const settings = JSON.parse(localStorage.getItem('neuroAdaptSettings')) || {
                textSize: 'normal',
                theme: 'light',
                font: 'standard',
                tts: 'off'
            };

            if (action === 'text-size') settings.textSize = value;
            if (action === 'theme') settings.theme = value;
            if (action === 'font') settings.font = value;
            if (action === 'tts') settings.tts = value;

            localStorage.setItem('neuroAdaptSettings', JSON.stringify(settings));
            applySettings(settings);
        });
    });

    // Simple Text-to-Speech implementation
    let ttsEnabled = false;
    const synth = window.speechSynthesis;

    const speakText = (e) => {
        if (!ttsEnabled) return;
        
        // Stop current speech
        synth.cancel();

        const text = e.target.innerText || e.target.textContent;
        if (text && text.trim().length > 0 && ['H1', 'H2', 'H3', 'P', 'A', 'BUTTON', 'SPAN', 'LABEL', 'TH', 'TD'].includes(e.target.tagName)) {
            const utterThis = new SpeechSynthesisUtterance(text);
            synth.speak(utterThis);
        }
    };

    const enableTTS = () => {
        ttsEnabled = true;
        document.body.addEventListener('mouseover', speakText);
    };

    const disableTTS = () => {
        ttsEnabled = false;
        synth.cancel();
        document.body.removeEventListener('mouseover', speakText);
    };

    loadSettings();

    // --- Frontend ↔ Backend wiring ---
    async function fetchProfile() {
        try {
            const res = await fetch('/api/profile');
            if (!res.ok) return;
            const data = await res.json();
            const container = document.querySelector('.profiling-container');
            if (container) {
                const el = document.createElement('div');
                el.className = 'profile-summary';
                el.innerHTML = `
                    <div style="text-align:left; margin-bottom:18px; padding:16px; border-radius:12px; border:1px solid var(--border-color); background:var(--card-bg);">
                        <h3 style="margin:0 0 6px 0;">${data.name}</h3>
                        <div style="color:var(--text-muted); margin-bottom:8px;">${data.title}</div>
                        <p style="margin:0 0 8px 0;">${data.bio}</p>
                        <div style="font-size:0.9rem; color:var(--text-main);"><strong>Skills:</strong> ${data.skills ? data.skills.join(', ') : ''}</div>
                    </div>
                `;
                const first = container.querySelector('.progress-bar-container');
                if (first) container.insertBefore(el, first.nextSibling);
                else container.insertBefore(el, container.firstChild);
            }
        } catch (err) {
            console.error('fetchProfile error', err);
        }
    }

    async function fetchLearning() {
        try {
            const res = await fetch('/api/learning');
            if (!res.ok) return;
            const data = await res.json();
            const list = document.querySelector('.module-list');
            if (list) {
                // Clear existing placeholder items except the first few
                const existingItems = list.querySelectorAll('.module-item');
                if (existingItems.length > 0) {
                    // Keep only the first 3 as templates, then update them
                    const itemsToUpdate = Math.min(3, existingItems.length);
                    const itemsToRemove = Math.max(0, existingItems.length - itemsToUpdate);
                    
                    for (let i = 0; i < itemsToRemove; i++) {
                        existingItems[itemsToUpdate + i].remove();
                    }
                    
                    // Update the first few items with actual data
                    for (let i = 0; i < Math.min(itemsToUpdate, data.resources.length); i++) {
                        const r = data.resources[i];
                        const item = existingItems[i];
                        const icon = item.querySelector('.module-icon i') || document.createElement('i');
                        icon.className = 'fas fa-book';
                        item.innerHTML = `
                            <div class="module-info">
                                <div class="module-icon"><i class="fas fa-book"></i></div>
                                <div class="module-details">
                                    <h3>${r.title}</h3>
                                    <p>${r.description || ''}</p>
                                    ${r.platform ? `<span class="badge badge-adaptive"><i class="fas fa-globe"></i> ${r.platform}</span>` : ''}
                                </div>
                            </div>
                            <a class="action-btn btn-start" href="${r.url || '#'}" target="_blank" rel="noopener noreferrer">Start Course</a>
                        `;
                    }
                }
                
                // Add any additional resources
                if (data.resources && data.resources.length) {
                    data.resources.forEach((r, idx) => {
                        if (idx >= 3) { // Only add extra items beyond the first 3
                            const item = document.createElement('div');
                            item.className = 'module-item';
                            item.innerHTML = `
                                <div class="module-info">
                                    <div class="module-icon"><i class="fas fa-book"></i></div>
                                    <div class="module-details">
                                        <h3>${r.title}</h3>
                                        <p>${r.description || ''}</p>
                                        ${r.platform ? `<span class="badge badge-adaptive"><i class="fas fa-globe"></i> ${r.platform}</span>` : ''}
                                    </div>
                                </div>
                                <a class="action-btn btn-start" href="${r.url || '#'}" target="_blank" rel="noopener noreferrer">Start Course</a>
                            `;
                            list.appendChild(item);
                        }
                    });
                }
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
        localStorage.setItem('neuroProfileAnswers', JSON.stringify(profilingAnswers));
    };

    async function submitProfileData(payload) {
        try {
            await fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (err) {
            console.error('submitProfileData error', err);
        }
    }

    // Watch for profile completion and submit answers payload
    const completionNode = document.getElementById('completion');
    if (completionNode) {
        const mo = new MutationObserver(() => {
            if (completionNode.classList.contains('active')) {
                // load any saved answers
                const saved = JSON.parse(localStorage.getItem('neuroProfileAnswers') || '{}');
                const payload = { event: 'profile_complete', timestamp: Date.now(), answers: Object.keys(saved).length ? saved : profilingAnswers };
                submitProfileData(payload);
                mo.disconnect();
            }
        });
        mo.observe(completionNode, { attributes: true });
    }

    // Run appropriate fetches depending on page
    fetchProfile();
    fetchLearning();
    fetchInterviewQuestions();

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
                }
                return;
            }
            timerSeconds -= 1;
            if (timerValue) timerValue.textContent = formatTime(timerSeconds);
        }, 1000);
    }

    function getSavedHistory() {
        try {
            return JSON.parse(localStorage.getItem('neuroAdaptInterviewHistory') || '[]');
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
        localStorage.setItem('neuroAdaptInterviewHistory', JSON.stringify(history.slice(0, 5)));
        renderHistory();
    }

    function beginSession(role = roleSelect?.value || 'software-engineer') {
        const roleMap = {
            'software-engineer': 'Software Engineer',
            'product-manager': 'Product Manager',
            'data-analyst': 'Data Analyst',
            'ux-designer': 'UX Designer',
            'customer-success': 'Customer Success'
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
        const intro = document.createElement('div');
        intro.className = 'msg ai';
        intro.textContent = `Hello! We are practicing as a ${roleMap[role] || 'professional'} candidate. ${roleQuestions[role]?.[0] || 'Tell me about yourself.'}`;
        chatMessages.appendChild(intro);
        currentSession.messages.push({ role: 'assistant', content: intro.textContent });
        chatMessages.scrollTop = chatMessages.scrollHeight;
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

        function updateProgressDashboard(score) {
            const saved = JSON.parse(localStorage.getItem('neuroAdaptProgress') || '{}');
            const current = {
                employability: Math.max(50, Math.min(100, Math.round((saved.employability || 78) * 0.7 + score * 0.3))),
                modules: saved.modules || 12,
                learningPace: saved.learningPace || 'Steady',
                growth: saved.growth || 5
            };

            const next = {
                employability: current.employability,
                modules: Math.min(20, current.modules + (score >= 70 ? 1 : 0)),
                learningPace: score >= 75 ? 'Strong' : score >= 60 ? 'Steady' : 'Needs Focus',
                growth: current.growth + (score >= 70 ? 2 : 1)
            };

            localStorage.setItem('neuroAdaptProgress', JSON.stringify(next));

            const employabilityEl = document.getElementById('overallEmployabilityValue');
            const modulesEl = document.getElementById('modulesCompletedValue');
            const paceEl = document.getElementById('learningPaceValue');
            const growthEl = document.getElementById('recentGrowthValue');

            if (employabilityEl) employabilityEl.textContent = `${next.employability}%`;
            if (modulesEl) modulesEl.textContent = `${next.modules} / 20`;
            if (paceEl) paceEl.textContent = next.learningPace;
            if (growthEl) growthEl.textContent = `+${next.growth}%`;
        }

        async function sendInterviewMessage() {
            const message = interviewInput.value.trim();
            if (!message) return;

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
                const response = await fetch('/api/interview/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        message: message,
                        conversationId: interviewConversationId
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
                } else {
                    console.error('API Error:', data.error);
                    const errorMsg = document.createElement('div');
                    errorMsg.className = 'msg ai';
                    errorMsg.textContent = 'Sorry, I encountered an error. Make sure your OpenAI API key is set. Use: SET OPENAI_API_KEY=your_key_here';
                    chatMessages.appendChild(errorMsg);
                }
            } catch (err) {
                console.error('Interview chat error:', err);
                const errorMsg = document.createElement('div');
                errorMsg.className = 'msg ai';
                errorMsg.textContent = 'Error: ' + err.message;
                chatMessages.appendChild(errorMsg);
            } finally {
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
    let micEnabled = false;
    let cameraEnabled = false;

    const micBtn = document.getElementById('micBtn');
    const cameraBtn = document.getElementById('cameraBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const endBtn = document.getElementById('endBtn');
    const userVideo = document.getElementById('userVideo');
    const statusIndicator = document.getElementById('statusIndicator');

    if (micBtn) {
        micBtn.addEventListener('click', async () => {
            try {
                if (!micEnabled) {
                    // Request microphone access
                    if (!mediaStream) {
                        mediaStream = await navigator.mediaDevices.getUserMedia({ 
                            audio: true,
                            video: false 
                        });
                    } else if (!mediaStream.getAudioTracks().length) {
                        const audioTrack = await navigator.mediaDevices.getUserMedia({ audio: true });
                        audioTrack.getTracks().forEach(track => mediaStream.addTrack(track));
                    }

                    // Enable audio tracks
                    mediaStream.getAudioTracks().forEach(track => track.enabled = true);

                    // Setup audio visualization
                    if (!audioContext) {
                        audioContext = new (window.AudioContext || window.webkitAudioContext)();
                        analyser = audioContext.createAnalyser();
                        const source = audioContext.createMediaStreamSource(mediaStream);
                        source.connect(analyser);
                    }

                    micEnabled = true;
                    micBtn.classList.add('active');
                    statusIndicator.classList.add('active');
                } else {
                    // Disable microphone
                    if (mediaStream) {
                        mediaStream.getAudioTracks().forEach(track => track.enabled = false);
                    }
                    micEnabled = false;
                    micBtn.classList.remove('active');
                    if (!cameraEnabled) {
                        statusIndicator.classList.remove('active');
                    }
                }
            } catch (err) {
                console.error('Microphone error:', err);
                alert('Could not access microphone. Please check permissions.');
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
                    if (!micEnabled) {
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
            if (mediaStream) {
                const isPaused = pauseBtn.classList.contains('active');
                mediaStream.getTracks().forEach(track => track.enabled = isPaused);
                pauseBtn.classList.toggle('active');
                pauseBtn.style.opacity = isPaused ? '1' : '0.5';
            }
        });
    }

    if (endBtn) {
        endBtn.addEventListener('click', () => {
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
            micEnabled = false;
            cameraEnabled = false;
            resetTimer();
            alert('Interview ended. Thank you for practicing!');
        });
    }
});

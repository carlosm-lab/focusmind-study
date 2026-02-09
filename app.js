/**
 * FocusMind - Study Application
 * Vanilla ES6+ Implementation
 * 
 * Features:
 * - Pomodoro Timer (25min work / 5min break)
 * - Flowtime Timer (flexible with proportional breaks)
 * - Affective Pedagogical Agent ("Abuelita")
 * - localStorage persistence (user + session state)
 * - Fish easter egg with dedication modal
 */

// ============================================
// State Management
// ============================================
const AppState = {
    user: {
        name: '',
        gender: '',
        age: null
    },
    session: {
        method: null, // 'pomodoro' | 'flowtime'
        goalMinutes: 60,
        isRunning: false,
        isPaused: false,
        isBreak: false,
        seconds: 0, // Current timer value
        totalFocusSeconds: 0,
        cyclesCompleted: 0,
        flowtimeWorkSeconds: 0, // Track work time for Flowtime break calculation
        currentScreen: 'onboarding' // Track current screen for persistence
    },
    timerId: null,
    messageTimerId: null
};

// ============================================
// Abuelita Agent Messages
// ============================================
const AbuelitaMessages = {
    work: [
        "Mi {gender} {name}, recuerda beber agüita, el cerebro la necesita.",
        "Lo estás haciendo muy bien, {name}. Respira profundo.",
        "El esfuerzo de hoy es la cosecha de mañana. Tómalo con calma.",
        "Cada minuto de concentración es un regalo para tu futuro, {name}.",
        "{name}, la paciencia es la madre de todas las virtudes. Paso a pasito.",
        "Mi {gender}, el conocimiento que siembras hoy dará frutos mañana.",
        "Qué orgullo verte estudiar así, {name}. Sigue adelante.",
        "Recuerda que los grandes logros empiezan con pequeños esfuerzos, {name}.",
        "Tu dedicación es admirable, mi {gender}. Así se hace.",
        "El aprendizaje es un viaje, no una carrera. Disfrútalo, {name}."
    ],
    break: [
        "Es hora de descansar, mi {gender}. El cerebro necesita pausas.",
        "{name}, levántate y estira esas piernitas. Te hará bien.",
        "Un descanso merecido, {name}. Mira por la ventana un momento.",
        "Mi {gender}, aprovecha para respirar hondo tres veces.",
        "Descansa la vista, {name}. Mira algo lejano por un momento.",
        "{name}, ¿por qué no te preparas un tecito o un vaso de agua?",
        "El descanso no es pereza, mi {gender}. Es sabiduría.",
        "Muy bien, {name}. Tu mente agradecerá este respiro."
    ],
    start: [
        "¡Vamos a comenzar, mi {gender}! Confío en ti, {name}.",
        "Lista estoy para acompañarte, {name}. ¡Adelante!",
        "Nuevo ciclo, nuevas oportunidades, {name}. ¡Tú puedes!"
    ],
    end: [
        "¡Qué sesión tan productiva, {name}! Estoy orgullosa de ti.",
        "Mi {gender}, has hecho un trabajo maravilloso hoy.",
        "Descansa bien, {name}. Mañana seguimos cultivando tu mente."
    ]
};

// ============================================
// DOM Elements
// ============================================
const DOM = {
    // Screens
    screens: {
        onboarding: document.getElementById('onboarding'),
        dashboard: document.getElementById('dashboard'),
        session: document.getElementById('session')
    },
    // Onboarding
    onboardingForm: document.getElementById('onboarding-form'),
    nameInput: document.getElementById('name'),
    genderSelect: document.getElementById('gender'),
    ageInput: document.getElementById('age'),
    // Dashboard
    userNameDisplay: document.getElementById('user-name-display'),
    strategyCards: document.querySelectorAll('.strategy-card'),
    studyGoalInput: document.getElementById('study-goal'),
    startSessionBtn: document.getElementById('start-session'),
    // Session
    agentText: document.getElementById('agent-text'),
    timerDisplay: document.getElementById('timer-display'),
    timerLabel: document.getElementById('timer-label'),
    timerMethod: document.getElementById('timer-method'),
    timerProgress: document.getElementById('timer-progress'),
    cyclesCompleted: document.getElementById('cycles-completed'),
    totalFocusTime: document.getElementById('total-focus-time'),
    btnPause: document.getElementById('btn-pause'),
    btnBreak: document.getElementById('btn-break'),
    btnEnd: document.getElementById('btn-end'),
    pauseIcon: document.getElementById('pause-icon'),
    pauseText: document.getElementById('pause-text'),
    notificationSound: document.getElementById('notification-sound'),
    // Easter Egg & Modal
    fishEasterEgg: document.getElementById('fish-easter-egg'),
    dedicationModal: document.getElementById('dedication-modal'),
    closeModalBtn: document.getElementById('close-modal')
};

// ============================================
// Utility Functions
// ============================================
function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function getRandomMessage(category) {
    const messages = AbuelitaMessages[category];
    const template = messages[Math.floor(Math.random() * messages.length)];

    // Replace placeholders
    return template
        .replace(/{name}/g, AppState.user.name)
        .replace(/{gender}/g, AppState.user.gender);
}

function saveToStorage() {
    localStorage.setItem('focusmind_user', JSON.stringify(AppState.user));
    localStorage.setItem('focusmind_session', JSON.stringify(AppState.session));
}

function loadFromStorage() {
    const savedUser = localStorage.getItem('focusmind_user');
    const savedSession = localStorage.getItem('focusmind_session');

    if (savedUser) {
        AppState.user = JSON.parse(savedUser);
    }

    if (savedSession) {
        AppState.session = { ...AppState.session, ...JSON.parse(savedSession) };
    }

    return savedUser !== null && AppState.user.name;
}

function playNotification() {
    try {
        DOM.notificationSound.currentTime = 0;
        DOM.notificationSound.play().catch(() => {
            // Ignore autoplay restrictions
        });
    } catch (e) {
        // Ignore audio errors
    }
}

// ============================================
// Screen Navigation
// ============================================
function showScreen(screenId, skipTransition = false) {
    // Save current screen to state
    AppState.session.currentScreen = screenId;
    saveToStorage();

    if (skipTransition) {
        Object.values(DOM.screens).forEach(screen => {
            screen.classList.remove('active', 'fade-out');
        });
        DOM.screens[screenId].classList.add('active');
        return;
    }

    Object.values(DOM.screens).forEach(screen => {
        screen.classList.remove('active');
        screen.classList.add('fade-out');
    });

    setTimeout(() => {
        Object.values(DOM.screens).forEach(screen => {
            screen.classList.remove('fade-out');
        });
        DOM.screens[screenId].classList.add('active');
    }, 400);
}

// ============================================
// Onboarding Logic
// ============================================
function handleOnboardingSubmit(e) {
    e.preventDefault();

    AppState.user.name = DOM.nameInput.value.trim();
    AppState.user.gender = DOM.genderSelect.value;
    AppState.user.age = parseInt(DOM.ageInput.value, 10);

    saveToStorage();
    initDashboard();
    showScreen('dashboard');
}

// ============================================
// Dashboard Logic
// ============================================
function initDashboard() {
    DOM.userNameDisplay.textContent = AppState.user.name;

    // Reset session state only if not resuming
    if (!AppState.session.isRunning) {
        AppState.session.method = null;
        DOM.startSessionBtn.disabled = true;

        DOM.strategyCards.forEach(card => {
            card.classList.remove('selected');
        });
    } else {
        // Restore selected method card
        DOM.strategyCards.forEach(card => {
            if (card.dataset.method === AppState.session.method) {
                card.classList.add('selected');
            }
        });
        DOM.startSessionBtn.disabled = false;
    }
}

function handleStrategySelect(e) {
    const card = e.currentTarget;
    const method = card.dataset.method;

    // Deselect all cards
    DOM.strategyCards.forEach(c => c.classList.remove('selected'));

    // Select clicked card
    card.classList.add('selected');
    AppState.session.method = method;
    saveToStorage();

    // Enable start button
    DOM.startSessionBtn.disabled = false;
}

function handleStartSession() {
    if (!AppState.session.method) return;

    AppState.session.goalMinutes = parseInt(DOM.studyGoalInput.value, 10) || 60;
    AppState.session.cyclesCompleted = 0;
    AppState.session.totalFocusSeconds = 0;
    AppState.session.flowtimeWorkSeconds = 0;

    initSession();
    showScreen('session');
}

// ============================================
// Session Logic
// ============================================
const POMODORO_WORK = 25 * 60; // 25 minutes
const POMODORO_BREAK = 5 * 60; // 5 minutes

function initSession() {
    AppState.session.isRunning = true;
    AppState.session.isPaused = false;
    AppState.session.isBreak = false;

    // Set initial timer based on method
    if (AppState.session.method === 'pomodoro') {
        AppState.session.seconds = POMODORO_WORK;
        DOM.timerMethod.textContent = 'Pomodoro';
        DOM.btnBreak.style.display = 'none';
    } else {
        AppState.session.seconds = 0;
        DOM.timerMethod.textContent = 'Flowtime';
        DOM.btnBreak.style.display = 'flex';
    }

    saveToStorage();
    updateTimerDisplay();
    updateStats();
    updatePauseButton();

    // Show start message
    updateAgentMessage('start');

    // Start timer
    startTimer();

    // Start message rotation
    startMessageRotation();
}

function resumeSession() {
    // Resume a session after page reload
    DOM.timerMethod.textContent = AppState.session.method === 'pomodoro' ? 'Pomodoro' : 'Flowtime';

    if (AppState.session.method === 'flowtime') {
        DOM.btnBreak.style.display = AppState.session.isBreak ? 'none' : 'flex';
    } else {
        DOM.btnBreak.style.display = 'none';
    }

    updateTimerDisplay();
    updateStats();
    updatePauseButton();

    // Show appropriate message
    updateAgentMessage(AppState.session.isBreak ? 'break' : 'work');

    // Start timer
    startTimer();

    // Start message rotation
    startMessageRotation();
}

function startTimer() {
    if (AppState.timerId) clearInterval(AppState.timerId);

    AppState.timerId = setInterval(() => {
        if (AppState.session.isPaused) return;

        if (AppState.session.method === 'pomodoro') {
            tickPomodoro();
        } else {
            tickFlowtime();
        }

        updateTimerDisplay();

        // Save state every tick to persist progress
        saveToStorage();
    }, 1000);
}

function tickPomodoro() {
    AppState.session.seconds--;

    if (!AppState.session.isBreak) {
        AppState.session.totalFocusSeconds++;
    }

    if (AppState.session.seconds <= 0) {
        playNotification();

        if (AppState.session.isBreak) {
            // Break ended, start new work cycle
            AppState.session.isBreak = false;
            AppState.session.seconds = POMODORO_WORK;
            updateAgentMessage('start');
        } else {
            // Work ended, start break
            AppState.session.isBreak = true;
            AppState.session.seconds = POMODORO_BREAK;
            AppState.session.cyclesCompleted++;
            updateAgentMessage('break');
        }

        updateStats();
    }
}

function tickFlowtime() {
    if (!AppState.session.isBreak) {
        AppState.session.seconds++;
        AppState.session.totalFocusSeconds++;
        AppState.session.flowtimeWorkSeconds++;
    } else {
        // Counting down during break
        AppState.session.seconds--;

        if (AppState.session.seconds <= 0) {
            // Break ended
            playNotification();
            AppState.session.isBreak = false;
            AppState.session.seconds = 0;
            AppState.session.flowtimeWorkSeconds = 0;
            AppState.session.cyclesCompleted++;
            updateAgentMessage('start');
            DOM.btnBreak.style.display = 'flex';
            updateStats();
        }
    }
}

function handleTakeBreak() {
    if (AppState.session.method !== 'flowtime' || AppState.session.isBreak) return;

    // Calculate proportional break (5 min per 25 min worked)
    const breakSeconds = Math.round((AppState.session.flowtimeWorkSeconds / 25) * 5) * 60 / 60;
    const minBreak = 60; // Minimum 1 minute break
    AppState.session.seconds = Math.max(breakSeconds, minBreak);

    AppState.session.isBreak = true;
    DOM.btnBreak.style.display = 'none';
    updateAgentMessage('break');
    playNotification();
    saveToStorage();
}

function updateTimerDisplay() {
    DOM.timerDisplay.textContent = formatTime(AppState.session.seconds);
    DOM.timerLabel.textContent = AppState.session.isBreak ? 'Descanso' : 'Enfoque';

    // Update progress ring
    updateProgressRing();
}

function updateProgressRing() {
    const circumference = 2 * Math.PI * 90; // r = 90
    let progress = 0;

    if (AppState.session.method === 'pomodoro') {
        const total = AppState.session.isBreak ? POMODORO_BREAK : POMODORO_WORK;
        progress = 1 - (AppState.session.seconds / total);
    } else {
        // Flowtime: show progress based on 25-minute segments
        if (AppState.session.isBreak) {
            const breakDuration = Math.round((AppState.session.flowtimeWorkSeconds / 25) * 5) * 60 / 60;
            progress = 1 - (AppState.session.seconds / Math.max(breakDuration, 60));
        } else {
            progress = (AppState.session.seconds % (25 * 60)) / (25 * 60);
        }
    }

    const offset = circumference * (1 - progress);
    DOM.timerProgress.style.strokeDashoffset = offset;

    // Change color for break
    if (AppState.session.isBreak) {
        DOM.timerProgress.classList.add('break');
    } else {
        DOM.timerProgress.classList.remove('break');
    }
}

function updateStats() {
    DOM.cyclesCompleted.textContent = AppState.session.cyclesCompleted;
    DOM.totalFocusTime.textContent = Math.floor(AppState.session.totalFocusSeconds / 60);
}

function updatePauseButton() {
    if (AppState.session.isPaused) {
        DOM.pauseIcon.textContent = '▶';
        DOM.pauseText.textContent = 'Continuar';
    } else {
        DOM.pauseIcon.textContent = '⏸';
        DOM.pauseText.textContent = 'Pausar';
    }
}

function handlePauseResume() {
    AppState.session.isPaused = !AppState.session.isPaused;
    updatePauseButton();
    saveToStorage();
}

function handleEndSession() {
    // Stop timers
    if (AppState.timerId) {
        clearInterval(AppState.timerId);
        AppState.timerId = null;
    }
    if (AppState.messageTimerId) {
        clearInterval(AppState.messageTimerId);
        AppState.messageTimerId = null;
    }

    AppState.session.isRunning = false;
    saveToStorage();

    // Show end message briefly
    updateAgentMessage('end');

    // Return to dashboard after delay
    setTimeout(() => {
        // Reset session for next time
        AppState.session.method = null;
        AppState.session.seconds = 0;
        AppState.session.totalFocusSeconds = 0;
        AppState.session.cyclesCompleted = 0;
        AppState.session.flowtimeWorkSeconds = 0;
        saveToStorage();

        initDashboard();
        showScreen('dashboard');
    }, 2000);
}

// ============================================
// Agent Message Logic
// ============================================
function updateAgentMessage(category) {
    const message = getRandomMessage(category || (AppState.session.isBreak ? 'break' : 'work'));

    // Add animation class
    DOM.agentText.classList.add('changing');

    setTimeout(() => {
        DOM.agentText.textContent = message;
        DOM.agentText.classList.remove('changing');
    }, 250);
}

function startMessageRotation() {
    if (AppState.messageTimerId) clearInterval(AppState.messageTimerId);

    // Change message every 2 minutes
    AppState.messageTimerId = setInterval(() => {
        if (!AppState.session.isPaused) {
            updateAgentMessage(AppState.session.isBreak ? 'break' : 'work');
        }
    }, 2 * 60 * 1000);
}

// ============================================
// Fish Easter Egg & Modal
// ============================================
function handleFishClick() {
    DOM.dedicationModal.classList.add('active');
}

function handleCloseModal() {
    DOM.dedicationModal.classList.remove('active');
}

function handleModalOverlayClick(e) {
    if (e.target === DOM.dedicationModal) {
        handleCloseModal();
    }
}

// ============================================
// Event Listeners
// ============================================
function initEventListeners() {
    // Onboarding
    DOM.onboardingForm.addEventListener('submit', handleOnboardingSubmit);

    // Dashboard
    DOM.strategyCards.forEach(card => {
        card.addEventListener('click', handleStrategySelect);
    });
    DOM.startSessionBtn.addEventListener('click', handleStartSession);

    // Session
    DOM.btnPause.addEventListener('click', handlePauseResume);
    DOM.btnBreak.addEventListener('click', handleTakeBreak);
    DOM.btnEnd.addEventListener('click', handleEndSession);

    // Fish Easter Egg
    DOM.fishEasterEgg.addEventListener('click', handleFishClick);
    DOM.closeModalBtn.addEventListener('click', handleCloseModal);
    DOM.dedicationModal.addEventListener('click', handleModalOverlayClick);

    // Handle keyboard for modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && DOM.dedicationModal.classList.contains('active')) {
            handleCloseModal();
        }
    });
}

// ============================================
// App Initialization
// ============================================
function initApp() {
    initEventListeners();

    // Check for saved user data and session state
    if (loadFromStorage() && AppState.user.name) {
        DOM.userNameDisplay.textContent = AppState.user.name;

        // Determine which screen to show based on saved state
        const savedScreen = AppState.session.currentScreen;

        if (savedScreen === 'session' && AppState.session.isRunning) {
            // Resume active session
            showScreen('session', true);
            resumeSession();
        } else if (savedScreen === 'dashboard' || AppState.user.name) {
            // Show dashboard
            initDashboard();
            showScreen('dashboard', true);
        } else {
            showScreen('onboarding', true);
        }
    } else {
        showScreen('onboarding', true);
    }
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);

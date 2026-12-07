
const timerDisplay = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const sessionStatus = document.getElementById("sessionStatus");

const modeLabel = document.getElementById("sessionModeLabel");
const completedDisplay = document.getElementById("completedSessions");
const modeButtons = document.querySelectorAll(".mode-btn");

let currentState = {};
let displayInterval = null;

const MODE_NAMES = {
    focus: "FOCUS SESSION",
    shortBreak: "SHORT BREAK",
    longBreak: "LONG BREAK"
};

const MODE_MESSAGES = {
    focus: "Stay focused. You've got this!",
    shortBreak: "Take a little break!",
    longBreak: "Relax. You've earned it!"
};

// Get timer state from background
async function getTimerState() {
    return await chrome.runtime.sendMessage({
        action: "GET_TIMER"
    });
}

// Update timer display
function updateDisplay(state) {
    currentState = state;

    let remainingMs;

    if (state.status === "running") {
        remainingMs = Math.max(0, state.endTime - Date.now());
    } else {
        remainingMs = state.remainingTime ?? state.durationMs;
    }

    const totalSeconds = Math.ceil(remainingMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    timerDisplay.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    // Update mode label
    modeLabel.textContent = MODE_NAMES[state.mode] || "FOCUS SESSION";

    // Update completed sessions
    completedDisplay.textContent = state.completedSessions || 0;

    // Update status message
    if (state.status === "running") {
        sessionStatus.textContent = MODE_MESSAGES[state.mode];
        startBtn.textContent = "Pause";
    } else if (state.status === "paused") {
        sessionStatus.textContent = "Paused. Take a breath.";
        startBtn.textContent = "Resume";
    } else {
        sessionStatus.textContent = "Ready when you are!";
        startBtn.textContent =
            state.mode === "focus" ? "Start Focus" : "Start " +
            (state.mode === "shortBreak" ? "Short Break" : "Long Break");
    }

    // Highlight selected mode
    modeButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.mode === state.mode
        );
    });
}

// Refresh timer from background
async function refreshTimer() {
    const state = await getTimerState();

    updateDisplay(state);

    if (state.status === "running") {
        if (!displayInterval) {
            displayInterval = setInterval(refreshTimer, 1000);
        }
    } else {
        clearInterval(displayInterval);
        displayInterval = null;
    }
}

// Start timer
async function startTimer() {
    await chrome.runtime.sendMessage({
        action: "START_TIMER"
    });

    await refreshTimer();
}

// Pause timer
async function pauseTimer() {
    await chrome.runtime.sendMessage({
        action: "PAUSE_TIMER"
    });

    await refreshTimer();
}

// Resume timer
async function resumeTimer() {
    await chrome.runtime.sendMessage({
        action: "RESUME_TIMER"
    });

    await refreshTimer();
}

// Start / pause / resume button
startBtn.addEventListener("click", async () => {

    if (currentState.status === "running") {
        await pauseTimer();

    } else if (currentState.status === "paused") {
        await resumeTimer();

    } else {
        await startTimer();
    }

});

// Reset button
resetBtn.addEventListener("click", async () => {

    await chrome.runtime.sendMessage({
        action: "RESET_TIMER"
    });

    await refreshTimer();

});

// Mode selection buttons
modeButtons.forEach(button => {

    button.addEventListener("click", async () => {

        const selectedMode = button.dataset.mode;

        await chrome.runtime.sendMessage({
            action: "SET_MODE",
            mode: selectedMode
        });

        await refreshTimer();

    });

});

// Initial load
refreshTimer();

// ================================
// TASK MANAGER
// ================================

const taskInput = document.getElementById("taskInput");
const taskPriority = document.getElementById("taskPriority");
const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");
const taskCount = document.getElementById("taskCount");
const emptyMessage = document.getElementById("emptyMessage");

// Store tasks in an array
let tasks = [];

// Add a new task
function addTask() {

    const title = taskInput.value.trim();
    const priority = taskPriority.value;

    // Prevent empty tasks
    if (title === "") {
        alert("Please enter a task!");
        return;
    }

    // Create task object
    const newTask = {
        id: Date.now(),
        title: title,
        priority: priority,
        completed: false
    };

    tasks.push(newTask);
saveTasks();
renderTasks();

    // Clear input
    taskInput.value = "";
}

// Display tasks
function renderTasks() {


    taskList.innerHTML = "";

    taskCount.textContent = `${tasks.length} Tasks`;

    if (tasks.length === 0) {
        taskList.appendChild(emptyMessage);
        return;
    }

    tasks.forEach(task => {

        const taskElement = document.createElement("div");
        taskElement.className = "task-item";

        // Task title
        const title = document.createElement("span");
        title.textContent = task.title;

        if (task.completed) {
            title.style.textDecoration = "line-through";
            title.style.color = "#64748b";
        }

        // Checkbox
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        checkbox.addEventListener("change", () => {
            task.completed = checkbox.checked;
            saveTasks();
            renderTasks();
        });

        // Priority
        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = task.priority.toUpperCase();

        // Delete button

// Edit button
const editBtn = document.createElement("button");
editBtn.textContent = "Edit";
editBtn.style.background = "#334155";
editBtn.style.color = "white";
editBtn.style.padding = "5px 8px";

editBtn.addEventListener("click", () => {
    const updatedTitle = prompt("Edit your task:", task.title);

    if (updatedTitle === null) return;

    if (updatedTitle.trim() === "") {
        alert("Task cannot be empty!");
        return;
    }

    task.title = updatedTitle.trim();

    saveTasks();
    renderTasks();
});

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "✕";
        deleteBtn.style.background = "transparent";
        deleteBtn.style.color = "#f87171";
        deleteBtn.style.padding = "5px";

        deleteBtn.addEventListener("click", () => {
            tasks = tasks.filter(t => t.id !== task.id);
            saveTasks();
            renderTasks();
        });

        taskElement.append(
    checkbox,
    title,
    priority,
    editBtn,
    deleteBtn
);

        taskList.appendChild(taskElement);

    });
}

// Add button click event
addTaskBtn.addEventListener("click", addTask);

// Enter key support
taskInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        addTask();
    }

});

// Save tasks in Chrome storage
async function saveTasks() {
    await chrome.storage.local.set({ tasks: tasks });
}

// Load saved tasks
async function loadTasks() {
    const data = await chrome.storage.local.get("tasks");

    tasks = data.tasks || [];

    renderTasks();
}

// Load tasks when popup opens
loadTasks();

// ======================================
// WEBSITE BLOCKER
// ======================================

const websiteInput = document.getElementById("websiteInput");
const addWebsiteBtn = document.getElementById("addWebsiteBtn");
const blockedWebsiteList = document.getElementById("blockedWebsiteList");
const blockedCount = document.getElementById("blockedCount");

let blockedWebsites = [];

// Save blocked websites
async function saveBlockedWebsites() {
    await chrome.storage.local.set({
        blockedWebsites: blockedWebsites
    });
}

// Load blocked websites
async function loadBlockedWebsites() {
    const data = await chrome.storage.local.get("blockedWebsites");

    blockedWebsites = data.blockedWebsites || [];

    renderBlockedWebsites();
}

// Display blocked websites
function renderBlockedWebsites() {

    blockedWebsiteList.innerHTML = "";

    blockedCount.textContent =
        `${blockedWebsites.length} Blocked`;

    if (blockedWebsites.length === 0) {
        const message = document.createElement("p");
        message.id = "emptyBlockMessage";
        message.textContent = "No blocked websites yet.";

        blockedWebsiteList.appendChild(message);
        return;
    }

    blockedWebsites.forEach(website => {

        const item = document.createElement("div");
        item.className = "blocked-website-item";

        const domain = document.createElement("span");
        domain.textContent = website.domain;

        const removeBtn = document.createElement("button");
        removeBtn.className = "remove-website-btn";
        removeBtn.textContent = "Unblock";

        removeBtn.addEventListener("click", async () => {
            await removeWebsite(website);
        });

        item.append(domain, removeBtn);

        blockedWebsiteList.appendChild(item);

    });
}

// Add website to blocklist
async function addWebsite() {

    const input = websiteInput.value.trim();

    if (!input) {
        alert("Please enter a website!");
        return;
    }

    let domain;

    try {
        const url = new URL(
            input.includes("://") ? input : "https://" + input
        );

        if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Invalid protocol");
        }

        domain = url.hostname.toLowerCase().replace(/^www\./, "");

        if (!domain.includes(".")) {
            throw new Error("Invalid domain");
        }

    } catch {
        alert("Please enter a valid website, like youtube.com");
        return;
    }

    // Prevent duplicates
    if (blockedWebsites.some(site => site.domain === domain)) {
        alert("This website is already blocked!");
        return;
    }

    // Generate a valid rule ID
    const ruleId = Math.max(
        1000,
        ...blockedWebsites.map(site => site.ruleId || 0)
    ) + 1;

    const newRule = {
        id: ruleId,
        priority: 1,
        action: {
            type: "block"
        },
        condition: {
    urlFilter: `||${domain}^`,
    resourceTypes: ["main_frame", "sub_frame"]
}
    };

    try {

        // Create Chrome blocking rule
        await chrome.declarativeNetRequest.updateDynamicRules({
            addRules: [newRule]
        });

        // Save website
        blockedWebsites.push({
            domain: domain,
            ruleId: ruleId
        });

        await saveBlockedWebsites();

        renderBlockedWebsites();

        websiteInput.value = "";

    } catch (error) {
        console.error("Website blocking error:", error);
        alert("Could not block this website. Check the extension errors.");
    }
}

// Remove website from blocklist
async function removeWebsite(website) {

    try {

        await chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: [website.ruleId]
        });

        blockedWebsites = blockedWebsites.filter(
            site => site.ruleId !== website.ruleId
        );

        await saveBlockedWebsites();

        renderBlockedWebsites();

    } catch (error) {
        console.error("Website unblocking error:", error);
        alert("Could not unblock this website.");
    }
}

// Add button event
addWebsiteBtn.addEventListener("click", addWebsite);

// Enter key support
websiteInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        addWebsite();
    }
});

// Load saved websites when popup opens
loadBlockedWebsites();

// ======================================
// FOCUS ANALYTICS
// ======================================

const totalFocusTime = document.getElementById("totalFocusTime");
const totalSessions = document.getElementById("totalSessions");
const todaySessions = document.getElementById("todaySessions");

// Get today's date
function getAnalyticsTodayDate() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Load and display analytics
async function loadAnalytics() {
    const data = await chrome.storage.local.get("focusAnalytics");

    const analytics = data.focusAnalytics || {
        totalFocusMs: 0,
        totalSessions: 0,
        dailySessions: {}
    };

    const totalMinutes = Math.floor(
        analytics.totalFocusMs / 60000
    );

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    totalFocusTime.textContent =
        hours > 0 ? `${hours}h ${minutes}m` : `${minutes} min`;

    totalSessions.textContent = analytics.totalSessions;

    const today = getAnalyticsTodayDate();

    todaySessions.textContent =
        analytics.dailySessions[today] || 0;
}

// Load analytics when popup opens
loadAnalytics();

// Update analytics if storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.focusAnalytics) {
        loadAnalytics();
    }
});

// ======================================
// 7-DAY PRODUCTIVITY CHART
// ======================================

let productivityChart = null;

async function loadProductivityChart() {

    const data = await chrome.storage.local.get("focusAnalytics");

    const analytics = data.focusAnalytics || {
        dailySessions: {}
    };

    const labels = [];
    const sessionData = [];

    // Get last 7 days
    for (let i = 6; i >= 0; i--) {

        const date = new Date();
        date.setDate(date.getDate() - i);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        const dateKey = `${year}-${month}-${day}`;

        labels.push(
            date.toLocaleDateString("en-US", {
                weekday: "short"
            })
        );

        sessionData.push(
            analytics.dailySessions[dateKey] || 0
        );
    }

    const canvas = document.getElementById("productivityChart");

    if (!canvas || typeof Chart === "undefined") {
        console.error("Chart.js or chart canvas not found!");
        return;
    }

    // Prevent duplicate charts
    if (productivityChart) {
        productivityChart.destroy();
    }

    productivityChart = new Chart(canvas, {

        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Completed Sessions",
                data: sessionData,

                backgroundColor: "#a78bfa",
                borderRadius: 6,
                barThickness: 18
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0,
                        color: "#9ca3af"
                    },
                    grid: {
                        color: "#374151"
                    }
                },

                x: {
                    ticks: {
                        color: "#9ca3af"
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Load chart when popup opens
loadProductivityChart();

// Refresh chart when analytics data changes
chrome.storage.onChanged.addListener((changes, areaName) => {

    if (areaName === "local" && changes.focusAnalytics) {
        loadProductivityChart();
    }

});

// ======================================
// FOCUS STREAK TRACKER
// ======================================

const currentStreakElement =
    document.getElementById("currentStreak");

const longestStreakElement =
    document.getElementById("longestStreak");

const activeDaysElement =
    document.getElementById("activeDays");

const streakMessageElement =
    document.getElementById("streakMessage");

// Format date as YYYY-MM-DD using local time
function getStreakDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Convert date key into a local Date object
function streakKeyToDate(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);

    return new Date(year, month - 1, day);
}

// Calculate and display streaks
async function loadStreaks() {

    const data = await chrome.storage.local.get("focusAnalytics");

    const analytics = data.focusAnalytics || {
        dailySessions: {}
    };

    const dailySessions = analytics.dailySessions || {};

    const today = new Date();
    const todayKey = getStreakDateKey(today);

    // Calculate active days in the last 7 days
    let activeDays = 0;

    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);

        const dateKey = getStreakDateKey(date);

        if ((dailySessions[dateKey] || 0) > 0) {
            activeDays++;
        }
    }

    // Calculate current streak
    let currentStreak = 0;

    const startDate = new Date(today);

    // If today has no session, check yesterday
    if ((dailySessions[todayKey] || 0) === 0) {
        startDate.setDate(startDate.getDate() - 1);
    }

    const startKey = getStreakDateKey(startDate);

    if ((dailySessions[startKey] || 0) > 0) {

        const checkDate = new Date(startDate);

        while (true) {
            const key = getStreakDateKey(checkDate);

            if ((dailySessions[key] || 0) === 0) {
                break;
            }

            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
        }
    }

    // Calculate longest streak
    const productiveDates = Object.keys(dailySessions)
        .filter(key => dailySessions[key] > 0)
        .sort();

    let longestStreak = 0;
    let runningStreak = 0;
    let previousDate = null;

    productiveDates.forEach(key => {

        const currentDate = streakKeyToDate(key);

        if (previousDate) {

            const expectedDate = new Date(previousDate);
            expectedDate.setDate(expectedDate.getDate() + 1);

            if (getStreakDateKey(expectedDate) === key) {
                runningStreak++;
            } else {
                runningStreak = 1;
            }

        } else {
            runningStreak = 1;
        }

        longestStreak = Math.max(longestStreak, runningStreak);

        previousDate = currentDate;
    });

currentStreakElement.textContent = `${currentStreak} 🔥`;
longestStreakElement.textContent = `${longestStreak} 🏆`;
activeDaysElement.textContent = `${activeDays}/7`;

    // Display motivational message
    if (currentStreak >= 30) {
        streakMessageElement.textContent =
            "Amazing! 30+ days of consistency! 🏆";
    } else if (currentStreak >= 7) {
        streakMessageElement.textContent =
            "One week streak! Keep going! 🔥";
    } else if (currentStreak >= 3) {
        streakMessageElement.textContent =
            "Great consistency! You're building a habit! 💪";
    } else if (currentStreak > 0) {
        streakMessageElement.textContent =
            "Nice start! Come back tomorrow! ✨";
    } else {
        streakMessageElement.textContent =
            "Complete a focus session to start your streak!";
    }
}

// Load streaks when popup opens
loadStreaks();

// Refresh streaks when analytics change
chrome.storage.onChanged.addListener((changes, areaName) => {

    if (areaName === "local" && changes.focusAnalytics) {
        loadStreaks();
    }

});
// ===============================
// ACHIEVEMENT & BADGE SYSTEM
// ===============================

const achievements = [
    {
        id: "starter",
        name: "Getting Started",
        icon: "🌱",
        description: "Complete 10 focus sessions",
        target: 10,
        type: "sessions"
    },
    {
        id: "focusMaster",
        name: "Focus Master",
        icon: "⚡",
        description: "Complete 25 focus sessions",
        target: 25,
        type: "sessions"
    },
    {
        id: "productivityPro",
        name: "Productivity Pro",
        icon: "👑",
        description: "Complete 50 focus sessions",
        target: 50,
        type: "sessions"
    },
    {
        id: "warrior",
        name: "3-Day Warrior",
        icon: "🔥",
        description: "Build a 3-day streak",
        target: 3,
        type: "streak"
    },
    {
        id: "champion",
        name: "Weekly Champion",
        icon: "🏆",
        description: "Build a 7-day streak",
        target: 7,
        type: "streak"
    },
    {
        id: "consistency",
        name: "Consistency King",
        icon: "💎",
        description: "Build a 30-day streak",
        target: 30,
        type: "streak"
    }
];

const achievementGrid = document.getElementById("achievementGrid");
const badgeCount = document.getElementById("badgeCount");

async function loadAchievements() {
    const data = await chrome.storage.local.get([
        "focusAnalytics",
        "unlockedAchievements"
    ]);

    const analytics = data.focusAnalytics || {
        totalSessions: 0
    };

    const unlockedAchievements = data.unlockedAchievements || [];

    // Calculate current streak
    const dailySessions = analytics.dailySessions || {};
    const today = new Date();

    const getDateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    let currentStreak = 0;
    const checkDate = new Date(today);

    if (!dailySessions[getDateKey(checkDate)]) {
        checkDate.setDate(checkDate.getDate() - 1);
    }

    while (dailySessions[getDateKey(checkDate)] > 0) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
    }

    let newlyUnlocked = [...unlockedAchievements];

    // Check badge conditions
    achievements.forEach((achievement) => {
        const progress = achievement.type === "sessions"
            ? analytics.totalSessions
            : currentStreak;

        if (
            progress >= achievement.target &&
            !newlyUnlocked.includes(achievement.id)
        ) {
            newlyUnlocked.push(achievement.id);
        }
    });

    // Save newly unlocked badges
    if (newlyUnlocked.length !== unlockedAchievements.length) {
        await chrome.storage.local.set({
            unlockedAchievements: newlyUnlocked
        });
    }

    // Render badges
    achievementGrid.innerHTML = "";

    achievements.forEach((achievement) => {
        const unlocked = newlyUnlocked.includes(achievement.id);

        const card = document.createElement("div");
        card.className = `achievement-card ${unlocked ? "unlocked" : "locked"}`;

        card.innerHTML = `
            <div class="achievement-icon">
                ${unlocked ? achievement.icon : "🔒"}
            </div>
            <h3>${achievement.name}</h3>
            <p>${unlocked ? "Unlocked!" : achievement.description}</p>
        `;

        achievementGrid.appendChild(card);
    });

    badgeCount.textContent = `${newlyUnlocked.length}/6 Unlocked`;
}

// Initial load
loadAchievements();

// Refresh when analytics changes
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (
        areaName === "local" &&
        (changes.focusAnalytics || changes.unlockedAchievements)
    ) {
        loadAchievements();
    }
});
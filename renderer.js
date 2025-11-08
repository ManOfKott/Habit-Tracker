const { ipcRenderer } = require('electron');

let habits = [];
let currentEditingDay = null;
let currentEditingHabit = null;
let currentEditingHabitId = null;
let currentMonths = {}; // Track current month for each habit

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    await loadHabits();
    setupEventListeners();
    renderHabits();
});

// Setup event listeners
function setupEventListeners() {
    document.getElementById('addHabitBtn').addEventListener('click', () => {
        document.getElementById('habitStartDate').value = formatDate(new Date());
        habitModal.showModal();
    });

    document.getElementById('habitForm').addEventListener('submit', (e) => {
        e.preventDefault();
        createHabit();
    });

    document.getElementById('markBrokenBtn').addEventListener('click', () => {
        markDayAsBroken();
    });

    document.getElementById('markFulfilledBtn').addEventListener('click', () => {
        markDayAsFulfilled();
    });

    document.getElementById('editHabitForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveEditHabit();
    });
}

// Load habits from storage
async function loadHabits() {
    habits = await ipcRenderer.invoke('load-habits');
    // Initialize current months for each habit to current month
    habits.forEach(habit => {
        currentMonths[habit.id] = new Date();
        // Ensure backward compatibility with old habits
        if (habit.autoSuccess === undefined) {
            habit.autoSuccess = true;
        }
        if (!habit.brokenDays) habit.brokenDays = [];
        if (!habit.fulfilledDays) habit.fulfilledDays = [];
    });
}

// Save habits to storage
async function saveHabits() {
    await ipcRenderer.invoke('save-habits', habits);
}

// Create new habit
function createHabit() {
    const name = document.getElementById('habitName').value;
    const startDate = document.getElementById('habitStartDate').value;

    const habit = {
        id: Date.now(),
        name,
        startDate,
        autoSuccess: true, // Default: auto success enabled
        brokenDays: [], // For autoSuccess mode: days marked as broken
        fulfilledDays: [], // For manual mode: days marked as fulfilled
        createdAt: new Date().toISOString()
    };

    habits.push(habit);
    currentMonths[habit.id] = new Date();
    saveHabits();
    renderHabits();
    habitModal.close();
    document.getElementById('habitForm').reset();
}

// Navigate months
window.previousMonth = function(habitId) {
    const current = currentMonths[habitId];
    current.setMonth(current.getMonth() - 1);
    updateHabitMonth(habitId);
};

window.nextMonth = function(habitId) {
    const current = currentMonths[habitId];
    current.setMonth(current.getMonth() + 1);
    updateHabitMonth(habitId);
};

// Update only the month label and heatmap for a specific habit
function updateHabitMonth(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;
    
    const currentMonth = currentMonths[habitId] || new Date();
    const monthLabel = currentMonth.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
    
    // Update month label
    const labelElement = document.getElementById(`month-label-${habitId}`);
    if (labelElement) {
        labelElement.textContent = monthLabel;
    }
    
    // Re-render only this habit's heatmap
    renderHeatmap(habit);
}

// Render all habits
function renderHabits() {
    const habitsList = document.getElementById('habitsList');
    const emptyState = document.getElementById('emptyState');
    
    habitsList.innerHTML = '';

    if (habits.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    habits.forEach(habit => {
        const habitCard = createHabitCard(habit);
        habitsList.appendChild(habitCard);
    });
}

// Create habit card element
function createHabitCard(habit) {
    const card = document.createElement('div');
    card.className = 'card bg-chat-bg border border-chat-border shadow-xl hover:border-primary transition-all';

    const stats = calculateStats(habit);
    const currentMonth = currentMonths[habit.id] || new Date();
    const monthLabel = currentMonth.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

    card.innerHTML = `
        <div class="card-body">
            <!-- Header -->
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h2 class="card-title text-2xl mb-2">${habit.name}</h2>
                    <div class="flex items-center gap-2 text-sm text-gray-400">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
                        Start: ${formatDateGerman(habit.startDate)}
                    </div>
                </div>
                <div class="flex gap-2 items-center">
                    <div class="form-control">
                        <label class="label cursor-pointer gap-2">
                            <span class="label-text text-xs">Auto</span>
                            <input type="checkbox" class="toggle toggle-success toggle-sm" 
                                   ${habit.autoSuccess ? 'checked' : ''} 
                                   onchange="toggleAutoSuccess(${habit.id})">
                        </label>
                    </div>
                    <button onclick="editHabit(${habit.id})" class="btn btn-ghost btn-circle btn-sm" title="Bearbeiten">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button onclick="deleteHabit(${habit.id})" class="btn btn-ghost btn-circle btn-sm" title="Löschen">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </div>

            <!-- Stats -->
            <div class="stats stats-horizontal bg-chat-darker shadow mb-4">
                <div class="stat place-items-center">
                    <div class="stat-title">Serie</div>
                    <div class="stat-value text-primary text-3xl">${stats.streak}</div>
                    <div class="stat-desc">Tage</div>
                </div>
                <div class="stat place-items-center">
                    <div class="stat-title">Erfüllt</div>
                    <div class="stat-value text-success text-3xl">${stats.fulfilled}</div>
                    <div class="stat-desc">von ${stats.fulfilled + stats.broken}</div>
                </div>
                <div class="stat place-items-center">
                    <div class="stat-title">Nicht erfüllt</div>
                    <div class="stat-value text-gray-400 text-3xl">${stats.broken}</div>
                    <div class="stat-desc">Tage</div>
                </div>
                <div class="stat place-items-center">
                    <div class="stat-title">Erfolgsrate</div>
                    <div class="stat-value text-info text-3xl">${stats.rate}%</div>
                    <div class="stat-desc">Gesamt</div>
                </div>
            </div>

            <!-- Heatmap -->
            <div class="bg-chat-darker rounded-lg p-4">
                <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center gap-3">
                        <button onclick="previousMonth(${habit.id})" class="btn btn-ghost btn-sm btn-circle">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
                            </svg>
                        </button>
                        <h3 class="font-semibold text-lg" id="month-label-${habit.id}">${monthLabel}</h3>
                        <button onclick="nextMonth(${habit.id})" class="btn btn-ghost btn-sm btn-circle">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="flex gap-4 text-xs text-gray-400">
                        <div class="flex items-center gap-1">
                            <div class="w-3 h-3 rounded-sm bg-green-500"></div>
                            <span>Erfüllt</span>
                        </div>
                        <div class="flex items-center gap-1">
                            <div class="w-3 h-3 rounded-sm bg-gray-700"></div>
                            <span>Nicht erfüllt</span>
                        </div>
                    </div>
                </div>
                <div class="heatmap-grid mb-2">
                    <div class="weekday-label">Mo</div>
                    <div class="weekday-label">Di</div>
                    <div class="weekday-label">Mi</div>
                    <div class="weekday-label">Do</div>
                    <div class="weekday-label">Fr</div>
                    <div class="weekday-label">Sa</div>
                    <div class="weekday-label">So</div>
                </div>
                <div class="heatmap-grid" id="heatmap-${habit.id}"></div>
            </div>
        </div>
    `;

    setTimeout(() => renderHeatmap(habit), 0);
    return card;
}

// Render heatmap for a habit (monthly view)
function renderHeatmap(habit) {
    const heatmapContainer = document.getElementById(`heatmap-${habit.id}`);
    if (!heatmapContainer) return;

    heatmapContainer.innerHTML = '';

    const currentMonth = currentMonths[habit.id] || new Date();
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // Get first and last day of the month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Get the weekday of the first day (0 = Sunday, 1 = Monday, etc.)
    let firstWeekday = firstDay.getDay();
    // Convert Sunday (0) to 7 for ISO week (Monday = 1, Sunday = 7)
    firstWeekday = firstWeekday === 0 ? 7 : firstWeekday;

    // Add empty cells for days before the month starts
    for (let i = 1; i < firstWeekday; i++) {
        const emptyCell = document.createElement('div');
        heatmapContainer.appendChild(emptyCell);
    }

    // Add days of the month
    for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(year, month, day);
        const dayElement = createDayElement(habit, date);
        heatmapContainer.appendChild(dayElement);
    }
}

// Create day element for heatmap
function createDayElement(habit, date) {
    const day = document.createElement('div');
    day.className = 'heatmap-day tooltip';
    
    const dateStr = formatDate(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayDate = new Date(date);
    dayDate.setHours(0, 0, 0, 0);

    const habitStart = new Date(habit.startDate);
    habitStart.setHours(0, 0, 0, 0);

    // Show day number
    day.textContent = date.getDate();

    // Determine status: only 2 colors
    let isFulfilled = false;
    
    // Before habit start: gray
    if (dayDate < habitStart) {
        isFulfilled = false;
        day.style.cursor = 'default';
    }
    // Future days: gray
    else if (dayDate > today) {
        isFulfilled = false;
        day.style.cursor = 'default';
    }
    // Auto Success Mode: all days are fulfilled except broken ones
    else if (habit.autoSuccess) {
        isFulfilled = !habit.brokenDays.includes(dateStr);
    }
    // Manual Mode: all days are not fulfilled except marked ones
    else {
        isFulfilled = habit.fulfilledDays && habit.fulfilledDays.includes(dateStr);
    }

    day.classList.add(isFulfilled ? 'fulfilled' : 'not-fulfilled');
    
    let statusText = isFulfilled ? 'Erfüllt' : 'Nicht erfüllt';
    if (dayDate > today) statusText = 'Zukünftig';
    if (dayDate < habitStart) statusText = 'Vor Start';
    
    day.setAttribute('data-tip', `${date.getDate()}. ${date.toLocaleDateString('de-DE', { month: 'short' })} - ${statusText}`);
    
    // Add click event for days in habit range and not future
    if (dayDate >= habitStart && dayDate <= today) {
        day.addEventListener('click', () => {
            openDayModal(habit, dateStr);
        });
    }

    return day;
}

// Calculate statistics for a habit
function calculateStats(habit) {
    const startDate = new Date(habit.startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    startDate.setHours(0, 0, 0, 0);

    let fulfilled = 0;
    let broken = 0;

    const currentDate = new Date(startDate);
    while (currentDate <= today) {
        const dateStr = formatDate(currentDate);
        let isFulfilled = false;

        if (habit.autoSuccess) {
            // Auto mode: fulfilled unless marked as broken
            isFulfilled = !habit.brokenDays.includes(dateStr);
        } else {
            // Manual mode: not fulfilled unless explicitly marked
            isFulfilled = habit.fulfilledDays && habit.fulfilledDays.includes(dateStr);
        }

        if (isFulfilled) {
            fulfilled++;
        } else {
            broken++;
        }

        currentDate.setDate(currentDate.getDate() + 1);
    }

    // Calculate current streak (from today backwards)
    let currentStreak = 0;
    const checkDate = new Date(today);
    while (checkDate >= startDate) {
        const dateStr = formatDate(checkDate);
        let isFulfilled = false;

        if (habit.autoSuccess) {
            isFulfilled = !habit.brokenDays.includes(dateStr);
        } else {
            isFulfilled = habit.fulfilledDays && habit.fulfilledDays.includes(dateStr);
        }
        
        if (!isFulfilled) {
            break;
        }
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
    }

    const total = fulfilled + broken;
    const rate = total > 0 ? Math.round((fulfilled / total) * 100) : 0;

    return { fulfilled, broken, streak: currentStreak, rate };
}

// Open day modal
function openDayModal(habit, dateStr) {
    currentEditingDay = dateStr;
    currentEditingHabit = habit;

    let isFulfilled = false;
    if (habit.autoSuccess) {
        isFulfilled = !habit.brokenDays.includes(dateStr);
    } else {
        isFulfilled = habit.fulfilledDays && habit.fulfilledDays.includes(dateStr);
    }

    document.getElementById('dayModalTitle').textContent = habit.name;
    document.getElementById('dayModalDate').textContent = 
        `${formatDateGerman(dateStr)} - ${isFulfilled ? 'Erfüllt' : 'Nicht erfüllt'}`;

    dayModal.showModal();
}

// Mark day as broken/not fulfilled
function markDayAsBroken() {
    if (!currentEditingHabit || !currentEditingDay) return;

    const habit = habits.find(h => h.id === currentEditingHabit.id);
    if (!habit) return;

    if (habit.autoSuccess) {
        // Auto mode: add to broken days
        if (!habit.brokenDays.includes(currentEditingDay)) {
            habit.brokenDays.push(currentEditingDay);
        }
    } else {
        // Manual mode: remove from fulfilled days
        if (!habit.fulfilledDays) habit.fulfilledDays = [];
        habit.fulfilledDays = habit.fulfilledDays.filter(d => d !== currentEditingDay);
    }

    saveHabits();
    renderHabits();
    dayModal.close();
}

// Mark day as fulfilled
function markDayAsFulfilled() {
    if (!currentEditingHabit || !currentEditingDay) return;

    const habit = habits.find(h => h.id === currentEditingHabit.id);
    if (!habit) return;

    if (habit.autoSuccess) {
        // Auto mode: remove from broken days
        habit.brokenDays = habit.brokenDays.filter(d => d !== currentEditingDay);
    } else {
        // Manual mode: add to fulfilled days
        if (!habit.fulfilledDays) habit.fulfilledDays = [];
        if (!habit.fulfilledDays.includes(currentEditingDay)) {
            habit.fulfilledDays.push(currentEditingDay);
        }
    }

    saveHabits();
    renderHabits();
    dayModal.close();
}

// Edit habit
window.editHabit = function(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    currentEditingHabitId = habitId;
    document.getElementById('editHabitName').value = habit.name;
    document.getElementById('editHabitStartDate').value = habit.startDate;
    
    editHabitModal.showModal();
};

// Save edited habit
function saveEditHabit() {
    const habit = habits.find(h => h.id === currentEditingHabitId);
    if (!habit) return;

    habit.name = document.getElementById('editHabitName').value;
    habit.startDate = document.getElementById('editHabitStartDate').value;

    saveHabits();
    renderHabits();
    editHabitModal.close();
}

// Toggle auto success
window.toggleAutoSuccess = function(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    habit.autoSuccess = !habit.autoSuccess;
    
    // Initialize arrays if needed
    if (!habit.brokenDays) habit.brokenDays = [];
    if (!habit.fulfilledDays) habit.fulfilledDays = [];

    saveHabits();
    renderHabits();
};

// Delete habit
window.deleteHabit = function(habitId) {
    if (confirm('Möchtest du diese Habit wirklich löschen?')) {
        habits = habits.filter(h => h.id !== habitId);
        delete currentMonths[habitId];
        saveHabits();
        renderHabits();
    }
};

// Helper functions
function formatDate(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDateGerman(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('de-DE', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
    });
}

function getStatusText(status) {
    const statusMap = {
        'fulfilled': 'Erfüllt',
        'broken': 'Nicht erfüllt',
        'future': 'Zukünftig'
    };
    return statusMap[status] || status;
}


const STORAGE_KEY = "viceCityTrackerProgress";

let completedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");

const allTasks = trackerData.flatMap(category =>
    category.tasks.map(task => ({ ...task, categoryId: category.id, categoryTitle: category.title }))
);

const getCategoryTasks = category => category.tasks;

function isCompleted(taskId) {
    return completedTasks[taskId] === true;
}

function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(completedTasks));
    renderApp();
}

function getStats(tasks) {
    const completed = tasks.filter(task => isCompleted(task.id)).length;
    return {
        completed,
        total: tasks.length,
        remaining: tasks.length - completed,
        percent: tasks.length ? Math.round(completed / tasks.length * 100) : 0
    };
}

function renderProgress() {
    const stats = getStats(allTasks);

    document.getElementById("overallPercent").textContent = `${stats.percent}%`;
    document.getElementById("overallProgress").style.width = `${stats.percent}%`;
    document.getElementById("completedCount").textContent = stats.completed;
    document.getElementById("remainingCount").textContent = stats.remaining;
    document.getElementById("totalCount").textContent = stats.total;
    document.getElementById("dashboardPercent").textContent = `${stats.percent}%`;

    renderSidebarProgress();
}

function renderSidebarProgress() {
    const container = document.getElementById("categoryProgress");

    container.innerHTML = trackerData.map(category => {
        const stats = getStats(category.tasks);

        return `
            <div class="sidebar-category">
                <div class="sidebar-category-top">
                    <span>${category.title}</span>
                    <span>${stats.percent}%</span>
                </div>
                <div class="sidebar-mini-track">
                    <div class="sidebar-mini-fill" style="width:${stats.percent}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

function renderDashboardCategories() {
    const container = document.getElementById("dashboardCategories");

    container.innerHTML = trackerData.map(category => {
        const stats = getStats(category.tasks);

        return `
            <article class="category-card" data-category="${category.id}">
                <h4>${category.title}</h4>
                <p>${category.description}</p>
                <div class="category-card-footer">
                    <span>${stats.completed} / ${stats.total} completed</span>
                    <strong>${stats.percent}%</strong>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${stats.percent}%"></div>
                </div>
            </article>
        `;
    }).join("");

    container.querySelectorAll(".category-card").forEach(card => {
        card.addEventListener("click", () => {
            showPage(trackerData.find(c => c.id === card.dataset.category).page);
        });
    });
}

function createTaskCard(task) {
    const completed = isCompleted(task.id);

    return `
        <article class="task-card ${completed ? "completed" : ""}">
            <input
                class="task-checkbox"
                type="checkbox"
                data-task-id="${task.id}"
                ${completed ? "checked" : ""}
                aria-label="Mark ${task.name} complete"
            >

            <div class="task-info">
                <h4>${task.name}</h4>
                <p>${task.giver ? `Mission giver: ${task.giver} · ` : ""}${task.location || task.categoryTitle || ""}</p>
            </div>

            <button class="info-button" data-info-id="${task.id}" aria-label="More information about ${task.name}">i</button>
        </article>
    `;
}

function renderTaskList(containerId, tasks) {
    const container = document.getElementById(containerId);

    container.innerHTML = tasks.length
        ? tasks.map(createTaskCard).join("")
        : `<p class="empty-state">No tasks found.</p>`;

    container.querySelectorAll(".task-checkbox").forEach(checkbox => {
        checkbox.addEventListener("change", event => {
            const taskId = event.target.dataset.taskId;
            completedTasks[taskId] = event.target.checked;
            saveProgress();
        });
    });

    container.querySelectorAll(".info-button").forEach(button => {
        button.addEventListener("click", () => {
            showTaskInfo(button.dataset.infoId);
        });
    });
}

function renderTaskPages() {
    const getTasksByPage = page =>
        trackerData
            .filter(category => category.page === page)
            .flatMap(category =>
                category.tasks.map(task => ({
                    ...task,
                    categoryTitle: category.title
                }))
            );

    renderTaskList("missionsList", getTasksByPage("missions"));
    renderTaskList("activitiesList", getTasksByPage("activities"));
    renderTaskList("collectiblesList", getTasksByPage("collectibles"));
    renderTaskList("assetsList", getTasksByPage("assets"));
}

function renderRecentTasks() {
    const incomplete = allTasks.filter(task => !isCompleted(task.id)).slice(0, 5);
    renderTaskList("recentTasks", incomplete);
}

function renderApp() {
    renderProgress();
    renderDashboardCategories();
    renderTaskPages();
    renderRecentTasks();
}

function showTaskInfo(taskId) {
    const task = allTasks.find(item => item.id === taskId);
    if (!task) return;

    document.getElementById("modalTitle").textContent = task.name;

    document.getElementById("modalDetails").innerHTML = `
        <p><strong>Category:</strong> ${task.categoryTitle}</p>
        ${task.giver ? `<p><strong>Mission giver:</strong> ${task.giver}</p>` : ""}
        ${task.location ? `<p><strong>Location:</strong> ${task.location}</p>` : ""}
        <p><strong>Details:</strong> ${task.details || "No additional information available."}</p>
    `;

    document.getElementById("taskModal").classList.add("open");
}

function closeModal() {
    document.getElementById("taskModal").classList.remove("open");
}

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(button => button.classList.remove("active"));

    const page = document.getElementById(`${pageName}Page`);
    if (!page) return;

    page.classList.add("active");

    const navButton = document.querySelector(`[data-page="${pageName}"]`);
    if (navButton) navButton.classList.add("active");

    const category = trackerData.find(item => item.page === pageName);

    document.getElementById("pageTitle").textContent =
        pageName === "dashboard" ? "Your Vice City Journey" : category.title;

    document.getElementById("pageDescription").textContent =
        pageName === "dashboard"
            ? "Track every mission, challenge and collectible."
            : category.description;
}

function setupNavigation() {
    document.querySelectorAll(".nav-item").forEach(button => {
        button.addEventListener("click", () => showPage(button.dataset.page));
    });
}

function setupSearchAndFilters() {
    const search = document.getElementById("missionSearch");
    const filter = document.getElementById("missionFilter");

    function updateMissions() {
        const query = search.value.toLowerCase();
        const filterValue = filter.value;

        const tasks = trackerData.find(c => c.id === "missions").tasks.filter(task => {
            const matchesSearch =
                task.name.toLowerCase().includes(query) ||
                (task.giver || "").toLowerCase().includes(query) ||
                (task.location || "").toLowerCase().includes(query);

            const matchesFilter =
                filterValue === "all" ||
                (filterValue === "completed" && isCompleted(task.id)) ||
                (filterValue === "incomplete" && !isCompleted(task.id));

            return matchesSearch && matchesFilter;
        });

        renderTaskList("missionsList", tasks);
    }

    search.addEventListener("input", updateMissions);
    filter.addEventListener("change", updateMissions);
}

function exportProgress() {
    const backup = {
        version: 1,
        exportedAt: new Date().toISOString(),
        completedTasks
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vice-city-progress.json";
    link.click();
    URL.revokeObjectURL(url);
}

function importProgress(file) {
    const reader = new FileReader();

    reader.onload = event => {
        try {
            const backup = JSON.parse(event.target.result);
            const imported = backup.completedTasks || backup;

            if (!imported || typeof imported !== "object" || Array.isArray(imported)) {
                throw new Error("Invalid backup format");
            }

            const validIds = new Set(allTasks.map(task => task.id));
            const cleanProgress = {};

            for (const [id, value] of Object.entries(imported)) {
                if (validIds.has(id) && value === true) {
                    cleanProgress[id] = true;
                }
            }

            completedTasks = cleanProgress;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(completedTasks));
            renderApp();
            alert("Progress imported successfully.");
        } catch {
            alert("Invalid progress backup file.");
        }
    };

    reader.readAsText(file);
}

function setupUtilityButtons() {
    document.getElementById("exportButton").addEventListener("click", exportProgress);

    document.getElementById("importButton").addEventListener("click", () => {
        document.getElementById("importFile").click();
    });

    document.getElementById("importFile").addEventListener("change", event => {
        const file = event.target.files[0];
        if (file) importProgress(file);
        event.target.value = "";
    });

    document.getElementById("resetButton").addEventListener("click", () => {
        if (!confirm("Are you sure you want to reset ALL your completion progress?")) return;

        completedTasks = {};
        localStorage.removeItem(STORAGE_KEY);
        renderApp();
    });
}

function setupModal() {
    document.getElementById("closeModal").addEventListener("click", closeModal);

    document.getElementById("taskModal").addEventListener("click", event => {
        if (event.target.id === "taskModal") closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });
}

function initializeTracker() {
    setupNavigation();
    setupSearchAndFilters();
    setupUtilityButtons();
    setupModal();
    renderApp();
}

document.addEventListener("DOMContentLoaded", initializeTracker);

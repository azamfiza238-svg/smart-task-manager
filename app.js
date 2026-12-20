(function (root, factory) {
  const taskManager = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = taskManager;
  }

  if (typeof window !== "undefined") {
    root.TaskManager = taskManager;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", taskManager.initializeApp);
    } else {
      taskManager.initializeApp();
    }
  }
})(globalThis, function () {
  "use strict";

  const MAX_TITLE_LENGTH = 120;
  const FILTERS = new Set(["all", "active", "completed"]);

  function validateTaskTitle(title) {
    return (
      typeof title === "string" &&
      title.trim().length > 0 &&
      title.trim().length <= MAX_TITLE_LENGTH
    );
  }

  function addTask(tasks, title, id) {
    if (!Array.isArray(tasks)) {
      throw new TypeError("Tasks must be an array.");
    }
    if (typeof title !== "string") {
      throw new TypeError("Task title must be a string.");
    }

    const normalizedTitle = title.trim();
    if (normalizedTitle.length === 0) {
      throw new Error("Task title cannot be empty.");
    }
    if (normalizedTitle.length > MAX_TITLE_LENGTH) {
      throw new RangeError(`Task title cannot exceed ${MAX_TITLE_LENGTH} characters.`);
    }

    const taskId = id === undefined ? createTaskId() : id;
    if (typeof taskId !== "string" || taskId.trim().length === 0) {
      throw new TypeError("Task id must be a non-empty string.");
    }

    return tasks.concat({ id: taskId, title: normalizedTitle, completed: false });
  }

  function deleteTask(tasks, taskId) {
    if (!Array.isArray(tasks)) {
      throw new TypeError("Tasks must be an array.");
    }
    return tasks.filter((task) => task.id !== taskId);
  }

  function toggleComplete(tasks, taskId) {
    if (!Array.isArray(tasks)) {
      throw new TypeError("Tasks must be an array.");
    }
    return tasks.map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
  }

  function filterTasks(tasks, filter = "all") {
    if (!Array.isArray(tasks)) {
      throw new TypeError("Tasks must be an array.");
    }
    if (!FILTERS.has(filter)) {
      throw new RangeError(`Unknown task filter: ${filter}`);
    }

    if (filter === "active") {
      return tasks.filter((task) => !task.completed);
    }
    if (filter === "completed") {
      return tasks.filter((task) => task.completed);
    }
    return [...tasks];
  }

  function getTaskStats(tasks) {
    if (!Array.isArray(tasks)) {
      throw new TypeError("Tasks must be an array.");
    }
    const completed = tasks.filter((task) => task.completed).length;
    return {
      total: tasks.length,
      completed,
      active: tasks.length - completed,
    };
  }

  function createTaskId() {
    return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function initializeApp() {
    if (typeof document === "undefined") {
      return;
    }

    const form = document.getElementById("task-form");
    const titleInput = document.getElementById("task-title");
    const filterSelect = document.getElementById("task-filter");
    const taskList = document.getElementById("task-list");
    const emptyState = document.getElementById("empty-state");
    const emptyTitle = document.getElementById("empty-title");
    const emptyCopy = document.getElementById("empty-copy");
    const formMessage = document.getElementById("form-message");
    const taskCount = document.getElementById("task-count");
    const taskSummary = document.getElementById("task-summary");
    const dateDisplay = document.getElementById("today-date");

    if (!form || !titleInput || !filterSelect || !taskList || !emptyState) {
      return;
    }

    let tasks = [];
    let currentFilter = "all";

    if (dateDisplay) {
      dateDisplay.textContent = new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date());
    }

    function renderTasks() {
      const visibleTasks = filterTasks(tasks, currentFilter);
      const stats = getTaskStats(tasks);
      taskList.replaceChildren();

      visibleTasks.forEach((task) => {
        const item = document.createElement("li");
        item.className = `task-item${task.completed ? " is-complete" : ""}`;

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "task-toggle";
        toggle.dataset.action = "toggle";
        toggle.dataset.id = task.id;
        toggle.setAttribute("aria-label", `${task.completed ? "Mark" : "Complete"} ${task.title}`);
        toggle.setAttribute("aria-pressed", String(task.completed));

        const title = document.createElement("span");
        title.className = "task-title";
        title.textContent = task.title;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "delete-button";
        remove.dataset.action = "delete";
        remove.dataset.id = task.id;
        remove.setAttribute("aria-label", `Delete ${task.title}`);
        remove.textContent = "×";

        item.append(toggle, title, remove);
        taskList.append(item);
      });

      emptyState.hidden = visibleTasks.length > 0;
      if (visibleTasks.length === 0) {
        const noTasks = tasks.length === 0;
        emptyTitle.textContent = noTasks ? "Your list is clear." : "Nothing to see here.";
        emptyCopy.textContent = noTasks
          ? "Add a task above and get started."
          : "Try another filter to find your tasks.";
      }

      if (taskCount) {
        taskCount.textContent = `${stats.active} ${stats.active === 1 ? "task" : "tasks"} left`;
      }
      if (taskSummary) {
        taskSummary.textContent = `${stats.completed} completed`;
      }
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = titleInput.value;
      if (!validateTaskTitle(title)) {
        formMessage.textContent = "Enter a task title between 1 and 120 characters.";
        titleInput.focus();
        return;
      }

      tasks = addTask(tasks, title);
      titleInput.value = "";
      formMessage.textContent = "";
      currentFilter = "all";
      filterSelect.value = "all";
      renderTasks();
      titleInput.focus();
    });

    filterSelect.addEventListener("change", () => {
      currentFilter = filterSelect.value;
      renderTasks();
    });

    taskList.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button || !taskList.contains(button)) {
        return;
      }

      if (button.dataset.action === "toggle") {
        tasks = toggleComplete(tasks, button.dataset.id);
      } else if (button.dataset.action === "delete") {
        tasks = deleteTask(tasks, button.dataset.id);
      }
      renderTasks();
    });

    renderTasks();
  }

  return {
    addTask,
    deleteTask,
    toggleComplete,
    filterTasks,
    validateTaskTitle,
    getTaskStats,
    initializeApp,
  };
});

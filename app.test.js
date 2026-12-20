const {
  addTask,
  deleteTask,
  toggleComplete,
  filterTasks,
  validateTaskTitle,
  getTaskStats,
} = require("../app");

describe("task utilities", () => {
  test("validates trimmed titles and the maximum title length", () => {
    expect(validateTaskTitle("  Plan the week  ")).toBe(true);
    expect(validateTaskTitle("   ")).toBe(false);
    expect(validateTaskTitle("x".repeat(121))).toBe(false);
    expect(validateTaskTitle(null)).toBe(false);
  });

  test("adds a normalized task without mutating the original list", () => {
    const tasks = [];
    const result = addTask(tasks, "  Write tests  ", "task-1");

    expect(result).toEqual([{ id: "task-1", title: "Write tests", completed: false }]);
    expect(tasks).toEqual([]);
    expect(() => addTask(tasks, "  ")).toThrow("Task title cannot be empty");
    expect(() => addTask(tasks, null)).toThrow(TypeError);
    expect(() => addTask(tasks, "x".repeat(121))).toThrow(RangeError);
    expect(() => addTask(tasks, "Valid title", "")).toThrow("Task id must be a non-empty string");
    expect(() => addTask(null, "Valid title")).toThrow(TypeError);
  });

  test("creates a task id when none is provided", () => {
    const [task] = addTask([], "Generated id");

    expect(task.id).toEqual(expect.any(String));
    expect(task.id.length).toBeGreaterThan(0);
  });

  test("deletes only the task with the requested id", () => {
    const tasks = [
      { id: "task-1", title: "First", completed: false },
      { id: "task-2", title: "Second", completed: true },
    ];

    expect(deleteTask(tasks, "task-1")).toEqual([tasks[1]]);
    expect(deleteTask(tasks, "missing")).toEqual(tasks);
  });

  test("toggles completion immutably and leaves other tasks unchanged", () => {
    const tasks = [
      { id: "task-1", title: "First", completed: false },
      { id: "task-2", title: "Second", completed: true },
    ];
    const result = toggleComplete(tasks, "task-1");

    expect(result[0].completed).toBe(true);
    expect(result[1]).toBe(tasks[1]);
    expect(tasks[0].completed).toBe(false);
  });

  test("filters tasks and rejects unsupported filters", () => {
    const tasks = [
      { id: "task-1", title: "First", completed: false },
      { id: "task-2", title: "Second", completed: true },
    ];

    expect(filterTasks(tasks, "active")).toEqual([tasks[0]]);
    expect(filterTasks(tasks, "completed")).toEqual([tasks[1]]);
    expect(filterTasks(tasks, "all")).toEqual(tasks);
    expect(() => filterTasks(tasks, "archived")).toThrow(RangeError);
  });

  test("returns total, completed, and active counts", () => {
    expect(
      getTaskStats([
        { id: "task-1", title: "First", completed: false },
        { id: "task-2", title: "Second", completed: true },
        { id: "task-3", title: "Third", completed: true },
      ])
    ).toEqual({ total: 3, completed: 2, active: 1 });
    expect(getTaskStats([])).toEqual({ total: 0, completed: 0, active: 0 });
  });
});

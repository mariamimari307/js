const State = {
  tasks: [],
  currentFilter: 'all',
  searchQuery: '',
  theme: 'light',
  editingTaskId: null,

  addTask(text) {
    this.tasks.unshift({
      id: this.generateId(),
      text: text.trim(),
      completed: false,
      createdAt: Date.now()
    });
    this.save();
  },

  updateTask(id, text) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.text = text.trim();
      this.save();
    }
  },

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
  },

  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.save();
    }
  },

  generateId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  },

  getFilteredTasks() {
    let result = [...this.tasks];

    if (this.currentFilter === 'active') {
      result = result.filter(t => !t.completed);
    } else if (this.currentFilter === 'completed') {
      result = result.filter(t => t.completed);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(t => t.text.toLowerCase().includes(q));
    }

    return result;
  },

  save() {
    localStorage.setItem(
      'todo-state',
      JSON.stringify({
        tasks: this.tasks,
        theme: this.theme,
        currentFilter: this.currentFilter
      })
    );
  },

  load() {
    const data = JSON.parse(localStorage.getItem('todo-state'));
    if (!data) return;

    this.tasks = data.tasks || [];
    this.theme = data.theme || 'light';
    this.currentFilter = data.currentFilter || 'all';
  }
};

const DOM = {
  emptyState: document.getElementById('emptyState'),
  tasksList: document.getElementById('tasksList'),
  addButton: document.getElementById('addButton'),
  modalOverlay: document.getElementById('modalOverlay'),
  modalTitle: document.getElementById('modalTitle'),
  taskInput: document.getElementById('taskInput'),
  saveButton: document.getElementById('saveButton'),
  cancelButton: document.getElementById('cancelButton'),
  searchInput: document.getElementById('searchInput'),
  filterSelect: document.getElementById('filterSelect'),
  themeToggle: document.getElementById('themeToggle')
};

const UI = {
  init() {
    this.applyTheme();
    DOM.filterSelect.value = State.currentFilter;
    this.render();
  },

  render() {
    const tasks = State.getFilteredTasks();

    if (tasks.length === 0) {
      DOM.emptyState.classList.remove('hidden');
      DOM.tasksList.classList.add('hidden');
      return;
    }

    DOM.emptyState.classList.add('hidden');
    DOM.tasksList.classList.remove('hidden');
    this.renderTasks(tasks);
  },

  renderTasks(tasks) {
    DOM.tasksList.innerHTML = tasks.map(task => `
      <li class="task-item" data-id="${task.id}">
        <label class="checkbox-wrapper">
          <input type="checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
          <span class="checkbox-custom"></span>
        </label>

        <span class="task-text ${task.completed ? 'completed' : ''}">
          ${this.escape(task.text)}
        </span>

        <div class="task-actions">
          <button class="action-btn edit-btn" data-id="${task.id}">✏️</button>
          <button class="action-btn delete-btn" data-id="${task.id}">🗑️</button>
        </div>
      </li>
    `).join('');

    this.bindTaskEvents();
  },

  bindTaskEvents() {
    DOM.tasksList.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', e => {
        State.toggleTask(e.target.dataset.id);
        this.render();
      });
    });

    DOM.tasksList.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        this.openEditModal(e.currentTarget.dataset.id);
      });
    });

    DOM.tasksList.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        State.deleteTask(e.currentTarget.dataset.id);
        this.render();
      });
    });
  },

  openAddModal() {
    State.editingTaskId = null;
    DOM.modalTitle.textContent = 'Add Task';
    DOM.saveButton.textContent = 'Add';
    DOM.taskInput.value = '';
    DOM.saveButton.disabled = true;
    this.showModal();
  },

  openEditModal(id) {
    const task = State.tasks.find(t => t.id === id);
    if (!task) return;

    State.editingTaskId = id;
    DOM.modalTitle.textContent = 'Edit Task';
    DOM.saveButton.textContent = 'Save';
    DOM.taskInput.value = task.text;
    DOM.saveButton.disabled = false;
    this.showModal();
  },

  showModal() {
    DOM.modalOverlay.classList.add('active');
    DOM.taskInput.focus();
  },

  closeModal() {
    DOM.modalOverlay.classList.remove('active');
    DOM.taskInput.value = '';
    State.editingTaskId = null;
  },

  saveTask() {
    const value = DOM.taskInput.value.trim();
    if (!value) return;

    if (State.editingTaskId) {
      State.updateTask(State.editingTaskId, value);
    } else {
      State.addTask(value);
    }

    this.closeModal();
    this.render();
  },

  applyTheme() {
    document.body.dataset.theme = State.theme;
    DOM.themeToggle.textContent = State.theme === 'light' ? '🌙' : '☀️';
  },

  toggleTheme() {
    State.theme = State.theme === 'light' ? 'dark' : 'light';
    State.save();
    this.applyTheme();
  },

  escape(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

const Events = {
  init() {
    DOM.addButton.onclick = () => UI.openAddModal();
    DOM.cancelButton.onclick = () => UI.closeModal();

    DOM.modalOverlay.onclick = e => {
      if (e.target === DOM.modalOverlay) UI.closeModal();
    };

    DOM.taskInput.oninput = () => {
      DOM.saveButton.disabled = !DOM.taskInput.value.trim();
    };

    DOM.saveButton.onclick = () => UI.saveTask();

    DOM.searchInput.oninput = e => {
      State.searchQuery = e.target.value;
      UI.render();
    };

    DOM.filterSelect.onchange = e => {
      State.currentFilter = e.target.value;
      State.save();
      UI.render();
    };

    DOM.themeToggle.onclick = () => UI.toggleTheme();

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') UI.closeModal();
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  State.load();
  UI.init();
  Events.init();
});

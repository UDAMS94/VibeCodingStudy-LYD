import { rtdb } from './firebase.js';
import {
  ref,
  push,
  set,
  update,
  remove,
  onValue,
  query,
  orderByChild,
} from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-database.js';

const TODOS_PATH = 'todos';

const GREETINGS = [
  '오늘도 빛나는 하루 ✨',
  '조금씩, 그래도 잘하고 있어요 🌸',
  '나를 위한 시간, 소중해요 💫',
  '오늘의 작은 성취를 응원해요 🌷',
  '천천히, 나답게 🦋',
];

let todos = [];
let currentFilter = 'all';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const addForm = $('#add-form');
const todoInput = $('#todo-input');
const addBtn = addForm.querySelector('.add-form__btn');
const todoList = $('#todo-list');
const emptyState = $('#empty-state');
const modalOverlay = $('#modal-overlay');
const editForm = $('#edit-form');
const clearDoneBtn = $('#clear-done');
const statusMessage = $('#status-message');

function showStatus(message, isError = false) {
  if (!statusMessage) return;
  statusMessage.textContent = message;
  statusMessage.hidden = false;
  statusMessage.classList.toggle('status--error', isError);
  clearTimeout(showStatus._timer);
  showStatus._timer = setTimeout(() => {
    statusMessage.hidden = true;
  }, 3000);
}

function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const time = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  return isToday ? `오늘 ${time}` : d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

function getFilteredTodos() {
  switch (currentFilter) {
    case 'active': return todos.filter((t) => !t.done);
    case 'done':   return todos.filter((t) => t.done);
    default:       return todos;
  }
}

function updateStats() {
  const total = todos.length;
  const done = todos.filter((t) => t.done).length;
  $('#stat-total').textContent = total;
  $('#stat-done').textContent = done;
  $('#stat-left').textContent = total - done;
  clearDoneBtn.hidden = done === 0;
}

function render() {
  const filtered = getFilteredTodos();
  todoList.innerHTML = '';

  filtered.forEach((todo) => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;

    li.innerHTML = `
      <button class="todo-item__check" aria-label="완료 토글">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </button>
      <div class="todo-item__body">
        <p class="todo-item__text">${escapeHtml(todo.text)}</p>
        <div class="todo-item__meta">
          <span class="todo-item__date">${formatDate(todo.createdAt)}</span>
        </div>
      </div>
      <div class="todo-item__actions">
        <button class="icon-btn icon-btn--edit" aria-label="수정">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="icon-btn icon-btn--delete" aria-label="삭제">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;

    li.querySelector('.todo-item__check').addEventListener('click', () => toggleTodo(todo.id, todo.done));
    li.querySelector('.icon-btn--edit').addEventListener('click', () => openEditModal(todo.id));
    li.querySelector('.icon-btn--delete').addEventListener('click', () => deleteTodo(todo.id));

    todoList.appendChild(li);
  });

  emptyState.classList.toggle('visible', filtered.length === 0);
  updateStats();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** Firebase Realtime Database에 할 일 추가 */
async function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;

  addBtn.disabled = true;

  try {
    const todosRef = ref(rtdb, TODOS_PATH);
    const newTodoRef = push(todosRef);

    await set(newTodoRef, {
      text: trimmed,
      done: false,
      createdAt: new Date().toISOString(),
    });

    showStatus('할 일이 추가됐어요 ✨');
    return true;
  } catch (error) {
    console.error('할 일 추가 실패:', error);
    showStatus('할 일 추가에 실패했어요. Firebase 설정을 확인해 주세요.', true);
    return false;
  } finally {
    addBtn.disabled = false;
  }
}

async function toggleTodo(id, done) {
  try {
    await update(ref(rtdb, `${TODOS_PATH}/${id}`), { done: !done });
  } catch (error) {
    console.error('상태 변경 실패:', error);
    showStatus('상태 변경에 실패했어요.', true);
  }
}

async function deleteTodo(id) {
  const li = todoList.querySelector(`[data-id="${id}"]`);
  const removeFromDb = () => remove(ref(rtdb, `${TODOS_PATH}/${id}`));

  if (li) {
    li.classList.add('removing');
    li.addEventListener('animationend', () => removeFromDb(), { once: true });
  } else {
    await removeFromDb();
  }
}

function openEditModal(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  $('#edit-id').value = todo.id;
  $('#edit-text').value = todo.text;

  modalOverlay.hidden = false;
  $('#edit-text').focus();
  $('#edit-text').select();
}

function closeEditModal() {
  modalOverlay.hidden = true;
  editForm.reset();
}

async function updateTodo(id, text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  try {
    await update(ref(rtdb, `${TODOS_PATH}/${id}`), { text: trimmed });
  } catch (error) {
    console.error('수정 실패:', error);
    showStatus('수정에 실패했어요.', true);
  }
}

function subscribeTodos() {
  const todosQuery = query(ref(rtdb, TODOS_PATH), orderByChild('createdAt'));

  onValue(todosQuery, (snapshot) => {
    const data = snapshot.val();

    todos = data
      ? Object.entries(data)
          .map(([id, todo]) => ({ id, ...todo }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];

    render();
  }, (error) => {
    console.error('Firebase 연결 오류:', error);
    showStatus('Firebase 연결에 실패했어요. Realtime Database를 확인해 주세요.', true);
  });
}

function setGreeting() {
  const hour = new Date().getHours();
  let msg;

  if (hour < 12) msg = '좋은 아침이에요 ☀️';
  else if (hour < 18) msg = '오후도 화이팅 💪';
  else msg = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];

  $('#greeting').textContent = msg;
}

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const added = await addTodo(todoInput.value);
  if (added) {
    todoInput.value = '';
    todoInput.focus();
  }
});

$$('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    $$('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  await updateTodo($('#edit-id').value, $('#edit-text').value);
  closeEditModal();
});

$('#modal-cancel').addEventListener('click', closeEditModal);

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeEditModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalOverlay.hidden) closeEditModal();
});

clearDoneBtn.addEventListener('click', async () => {
  const doneTodos = todos.filter((t) => t.done);
  if (doneTodos.length === 0) return;

  try {
    await Promise.all(
      doneTodos.map((t) => remove(ref(rtdb, `${TODOS_PATH}/${t.id}`)))
    );
  } catch (error) {
    console.error('완료 항목 삭제 실패:', error);
    showStatus('삭제에 실패했어요.', true);
  }
});

setGreeting();
subscribeTodos();

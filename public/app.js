const $ = (selector) => document.querySelector(selector);
const promptInput = $('#prompt');
const form = $('#composer');
const messagesEl = $('#messages');
const welcomeEl = $('#welcome');
const sendButton = $('#send-button');
const historyList = $('#history-list');
const STORAGE_KEY = 'neonmind.chats.v1';
let chats = loadChats();
let activeChatId = null;
let selectedStyle = 'balanced';
let busy = false;
let toastTimer;

function loadChats() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}
function saveChats() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chats.slice(0, 20))); }
  catch { showToast('Could not save chat history in this browser.'); }
}
function currentChat() { return chats.find((chat) => chat.id === activeChatId); }
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
}
function scrollToBottom() {
  const area = $('#chat-area');
  area.scrollTop = area.scrollHeight;
}
function renderHistory() {
  historyList.replaceChildren();
  for (const chat of chats) {
    const item = document.createElement('button');
    item.className = `history-item${chat.id === activeChatId ? ' active' : ''}`;
    item.textContent = chat.title || 'New conversation';
    item.title = chat.title || 'New conversation';
    item.addEventListener('click', () => openChat(chat.id));
    historyList.append(item);
  }
}
function addMessage(role, content, options = {}) {
  const row = document.createElement('div');
  row.className = `message ${role}${options.error ? ' error' : ''}`;
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? 'Y' : '✦';
  const text = document.createElement('div');
  text.className = 'message-content';
  if (options.typing) {
    const dots = document.createElement('span');
    dots.className = 'typing-dots';
    dots.innerHTML = '<i></i><i></i><i></i>';
    text.append(dots);
  } else {
    text.textContent = content;
  }
  row.append(avatar, text);
  messagesEl.append(row);
  scrollToBottom();
  return row;
}
function renderChat(chat) {
  messagesEl.replaceChildren();
  for (const message of chat.messages) addMessage(message.role, message.content);
  const hasMessages = chat.messages.length > 0;
  welcomeEl.hidden = hasMessages;
  messagesEl.classList.toggle('visible', hasMessages);
  renderHistory();
}
function openChat(id) {
  activeChatId = id;
  renderChat(currentChat());
  $('#sidebar').classList.remove('open');
  promptInput.focus();
}
function newChat() {
  activeChatId = null;
  messagesEl.replaceChildren();
  messagesEl.classList.remove('visible');
  welcomeEl.hidden = false;
  renderHistory();
  promptInput.value = '';
  promptInput.focus();
  updateSendButton();
  $('#sidebar').classList.remove('open');
}
function ensureChat(firstMessage) {
  if (currentChat()) return currentChat();
  const chat = { id: crypto.randomUUID(), title: firstMessage.slice(0, 42), messages: [] };
  chats.unshift(chat);
  activeChatId = chat.id;
  return chat;
}
function updateSendButton() {
  sendButton.disabled = busy || !promptInput.value.trim();
}
async function sendMessage(rawText) {
  const content = rawText.trim();
  if (!content || busy) return;
  const chat = ensureChat(content);
  chat.messages.push({ role: 'user', content });
  saveChats();
  renderChat(chat);
  addMessage('user', content);
  const typing = addMessage('assistant', '', { typing: true });
  promptInput.value = '';
  promptInput.style.height = 'auto';
  busy = true;
  updateSendButton();
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: chat.messages, style: selectedStyle })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    typing.remove();
    chat.messages.push({ role: 'assistant', content: data.reply });
    addMessage('assistant', data.reply);
    saveChats();
    renderHistory();
  } catch (error) {
    typing.remove();
    addMessage('assistant', error.message || 'Could not reach NeonMind. Please try again.', { error: true });
    showToast(error.message || 'Could not reach NeonMind.');
  } finally {
    busy = false;
    updateSendButton();
    promptInput.focus();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  sendMessage(promptInput.value);
});
promptInput.addEventListener('input', () => {
  promptInput.style.height = 'auto';
  promptInput.style.height = `${Math.min(promptInput.scrollHeight, 150)}px`;
  updateSendButton();
});
promptInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
$('#new-chat').addEventListener('click', newChat);
$('#mobile-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
document.querySelectorAll('.suggestion').forEach((button) => {
  button.addEventListener('click', () => sendMessage(button.dataset.prompt));
});
document.querySelectorAll('.style-option').forEach((button) => {
  button.addEventListener('click', () => {
    selectedStyle = button.dataset.style;
    document.querySelectorAll('.style-option').forEach((option) => option.classList.toggle('active', option === button));
  });
});
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    newChat();
  }
  if (event.key === 'Escape') $('#sidebar').classList.remove('open');
});
renderHistory();
updateSendButton();

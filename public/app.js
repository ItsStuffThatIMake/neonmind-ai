const $ = (selector) => document.querySelector(selector);
const promptInput = $('#prompt');
const form = $('#composer');
const messagesEl = $('#messages');
const welcomeEl = $('#welcome');
const sendButton = $('#send-button');
const historyList = $('#history-list');
const authGate = $('#auth-gate');
const authForm = $('#auth-form');
const authMessage = $('#auth-message');
const authName = $('#auth-name');
const modeSelect = $('#mode-select');
const currentPage = ({ '/credits': 'credits', '/profile': 'profile', '/achievements': 'achievements' })[window.location.pathname.replace(/\/+$/, '') || '/'] || 'chat';
let supabaseClient;
let session = null;
let currentUser = null;
let profile = null;
let loadedUserId = null;
let totalChatCount = 0;
let chats = [];
let activeChatId = null;
let selectedStyle = 'balanced';
let selectedMode = 'general';
let webSearchEnabled = true;
let authMode = 'signin';
let busy = false;
let toastTimer;

const ACHIEVEMENTS = [
  { id: 'first-chat', icon: '✦', title: 'First Light', description: 'Start your first conversation.', goal: 1, progress: (stats) => stats.chats, unit: 'chat' },
  { id: 'five-chats', icon: '☄', title: 'Idea Hopper', description: 'Start five different conversations.', goal: 5, progress: (stats) => stats.chats, unit: 'chats' },
  { id: 'twenty-five-chats', icon: '🌙', title: 'Orbit Collector', description: 'Build a constellation of 25 chats.', goal: 25, progress: (stats) => stats.chats, unit: 'chats' },
  { id: 'first-question', icon: '？', title: 'Curiosity Awakes', description: 'Ask your first question.', goal: 1, progress: (stats) => stats.questions, unit: 'question' },
  { id: 'ten-questions', icon: '✧', title: 'Question Quest', description: 'Ask ten questions.', goal: 10, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'fifty-questions', icon: '☼', title: 'Wonder Machine', description: 'Ask 50 questions and keep exploring.', goal: 50, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'hundred-questions', icon: '✺', title: 'Supernova Mind', description: 'Reach 100 questions asked.', goal: 100, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'school-mode', icon: '✎', title: 'Study Buddy', description: 'Try the Schoolwork mode.', goal: 1, progress: (stats) => Number(stats.modes.has('school')), unit: 'mode' },
  { id: 'work-mode', icon: '▤', title: 'On a Mission', description: 'Try the Work mode.', goal: 1, progress: (stats) => Number(stats.modes.has('work')), unit: 'mode' },
  { id: 'writing-mode', icon: '❝', title: 'Word Weaver', description: 'Try the Writing mode.', goal: 1, progress: (stats) => Number(stats.modes.has('writing')), unit: 'mode' },
  { id: 'coding-mode', icon: '⌘', title: 'Code Explorer', description: 'Try the Coding mode.', goal: 1, progress: (stats) => Number(stats.modes.has('coding')), unit: 'mode' },
  { id: 'mode-explorer', icon: '✧', title: 'Dimension Hopper', description: 'Explore all five conversation modes.', goal: 5, progress: (stats) => stats.modes.size, unit: 'modes' },
  { id: 'light-theme', icon: '☀', title: 'Chasing Daylight', description: 'Make your profile glow in light mode.', goal: 1, progress: (stats) => Number(stats.theme === 'light'), unit: 'theme' },
  { id: 'profile-name', icon: '♡', title: 'Name in Lights', description: 'Give your profile a display name.', goal: 1, progress: (stats) => Number(stats.hasName), unit: 'profile' },
  { id: 'deep-dive', icon: '◎', title: 'Deep Diver', description: 'Ask ten questions in one conversation.', goal: 10, progress: (stats) => stats.longestChat, unit: 'questions' },
  { id: 'many-modes', icon: '♧', title: 'Curiosity Without Borders', description: 'Try three different conversation modes.', goal: 3, progress: (stats) => stats.modes.size, unit: 'modes' },
  { id: 'ten-chats', icon: '✹', title: 'Star Mapper', description: 'Start ten conversations.', goal: 10, progress: (stats) => stats.chats, unit: 'chats' },
  { id: 'fifty-chats', icon: '☄', title: 'Galaxy Builder', description: 'Start fifty conversations.', goal: 50, progress: (stats) => stats.chats, unit: 'chats' },
  { id: 'hundred-chats', icon: '✦', title: 'Cosmic Regular', description: 'Start one hundred conversations.', goal: 100, progress: (stats) => stats.chats, unit: 'chats' },
  { id: 'quarter-century-chats', icon: '◉', title: 'Milky Way Maker', description: 'Start 250 conversations.', goal: 250, progress: (stats) => stats.chats, unit: 'chats' },
  { id: 'twenty-five-questions', icon: '？', title: 'Question Comet', description: 'Ask 25 questions.', goal: 25, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'two-fifty-questions', icon: '✧', title: 'Wonder Orbit', description: 'Ask 250 questions.', goal: 250, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'five-hundred-questions', icon: '✺', title: 'Curiosity Engine', description: 'Ask 500 questions.', goal: 500, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'thousand-questions', icon: '☼', title: 'Mind in Motion', description: 'Ask 1,000 questions.', goal: 1000, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'two-thousand-questions', icon: '✹', title: 'Infinite Inquiry', description: 'Ask 2,500 questions.', goal: 2500, progress: (stats) => stats.questions, unit: 'questions' },
  { id: 'five-in-one-chat', icon: '◎', title: 'Conversation Keeper', description: 'Ask five questions in one chat.', goal: 5, progress: (stats) => stats.longestChat, unit: 'questions' },
  { id: 'twenty-in-one-chat', icon: '◌', title: 'Rabbit Hole', description: 'Ask twenty questions in one chat.', goal: 20, progress: (stats) => stats.longestChat, unit: 'questions' },
  { id: 'three-deep-chats', icon: '♧', title: 'Deep Thinker', description: 'Have three chats with at least five questions each.', goal: 3, progress: (stats) => stats.deepChats, unit: 'chats' },
  { id: 'hundred-words', icon: '✎', title: 'Little Essay', description: 'Write 100 words in your questions.', goal: 100, progress: (stats) => stats.wordsAsked, unit: 'words' },
  { id: 'thousand-words', icon: '❝', title: 'Story Starter', description: 'Write 1,000 words in your questions.', goal: 1000, progress: (stats) => stats.wordsAsked, unit: 'words' },
  { id: 'ten-thousand-words', icon: '✧', title: 'Idea Novelist', description: 'Write 10,000 words in your questions.', goal: 10000, progress: (stats) => stats.wordsAsked, unit: 'words' },
  { id: 'ten-question-marks', icon: '？', title: 'Ask Away', description: 'Ask ten questions with a question mark.', goal: 10, progress: (stats) => stats.questionMarks, unit: 'questions' },
  { id: 'hundred-question-marks', icon: '？', title: 'Question Mark Collector', description: 'Ask 100 questions with a question mark.', goal: 100, progress: (stats) => stats.questionMarks, unit: 'questions' },
  { id: 'ten-replies', icon: '✦', title: 'Good Conversation', description: 'Receive ten AI replies.', goal: 10, progress: (stats) => stats.replies, unit: 'replies' },
  { id: 'hundred-replies', icon: '✧', title: 'Trusted Sidekick', description: 'Receive 100 AI replies.', goal: 100, progress: (stats) => stats.replies, unit: 'replies' },
  { id: 'five-hundred-replies', icon: '✺', title: 'Bright Exchange', description: 'Receive 500 AI replies.', goal: 500, progress: (stats) => stats.replies, unit: 'replies' },
  { id: 'five-replied-chats', icon: '◉', title: 'Ideas in Orbit', description: 'Have replies in five different chats.', goal: 5, progress: (stats) => stats.repliedChats, unit: 'chats' },
  { id: 'twenty-five-replied-chats', icon: '☄', title: 'Many Worlds', description: 'Have replies in 25 different chats.', goal: 25, progress: (stats) => stats.repliedChats, unit: 'chats' },
  { id: 'first-search', icon: '⌕', title: 'Fact Finder', description: 'Get an answer with web sources.', goal: 1, progress: (stats) => stats.webSearches, unit: 'searches' },
  { id: 'ten-searches', icon: '⌕', title: 'Source Seeker', description: 'Get ten answers with web sources.', goal: 10, progress: (stats) => stats.webSearches, unit: 'searches' },
  { id: 'fifty-searches', icon: '⌕', title: 'Knowledge Navigator', description: 'Get 50 answers with web sources.', goal: 50, progress: (stats) => stats.webSearches, unit: 'searches' },
  { id: 'twenty-five-sources', icon: '✧', title: 'Research Trail', description: 'Collect 25 source links in your chats.', goal: 25, progress: (stats) => stats.sourceLinks, unit: 'sources' },
  { id: 'hundred-sources', icon: '✧', title: 'Citation Constellation', description: 'Collect 100 source links in your chats.', goal: 100, progress: (stats) => stats.sourceLinks, unit: 'sources' },
  { id: 'first-coding-chat', icon: '⌘', title: 'Terminal Tourist', description: 'Start a chat in Coding mode.', goal: 1, progress: (stats) => stats.codingQuestions, unit: 'questions' },
  { id: 'ten-coding-questions', icon: '⌘', title: 'Logic Launcher', description: 'Ask ten questions in Coding mode.', goal: 10, progress: (stats) => stats.codingQuestions, unit: 'questions' },
  { id: 'ten-code-replies', icon: '⌘', title: 'Snippet Seeker', description: 'Get ten replies containing code.', goal: 10, progress: (stats) => stats.codeReplies, unit: 'replies' },
  { id: 'first-school-chat', icon: '▤', title: 'Notebook Ready', description: 'Start a chat in Schoolwork mode.', goal: 1, progress: (stats) => stats.schoolQuestions, unit: 'questions' },
  { id: 'ten-school-questions', icon: '✎', title: 'Study Streak', description: 'Ask ten questions in Schoolwork mode.', goal: 10, progress: (stats) => stats.schoolQuestions, unit: 'questions' },
  { id: 'first-writing-chat', icon: '❝', title: 'Blank Page Braver', description: 'Start a chat in Writing mode.', goal: 1, progress: (stats) => stats.writingQuestions, unit: 'questions' },
  { id: 'first-work-chat', icon: '▧', title: 'Plan in Motion', description: 'Start a chat in Work mode.', goal: 1, progress: (stats) => stats.workQuestions, unit: 'questions' }
];

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

function scrollToBottom() {
  const area = $('#chat-area');
  area.scrollTop = area.scrollHeight;
}

function setTheme(theme) {
  const selected = theme === 'light' ? 'light' : 'dark';
  document.body.dataset.theme = selected;
  document.querySelector('meta[name="theme-color"]').content = selected === 'light' ? '#f6f2fb' : '#0b0b10';
  $('#theme-select').value = selected;
}

function renderProfile() {
  const name = profile?.display_name || currentUser?.email?.split('@')[0] || 'Your profile';
  const initial = name.trim().charAt(0).toUpperCase() || 'N';
  $('#profile-name').textContent = name;
  $('#profile-email').textContent = currentUser?.email || '';
  $('#avatar-mini').textContent = initial;
  $('#profile-initial').textContent = initial;
  $('#profile-title').textContent = name;
  $('#profile-page-email').textContent = currentUser?.email || 'Your settings sync across devices.';
  $('#profile-name-input').value = profile?.display_name || currentUser?.email?.split('@')[0] || '';
}

function summarizePrompt(prompt) {
  let summary = prompt.trim().replace(/^(?:hey|hi|hello)[,!.:\s]+/i, '').trim();
  summary = summary.split(/\n|(?<=[.!?])\s+/)[0].replace(/\s+/g, ' ');
  summary = summary
    .replace(/^(?:please\s+)?(?:can|could|would)\s+you\s+help\s+me\s+/i, '')
    .replace(/^(?:please\s+)?(?:can|could|would)\s+you\s+/i, '')
    .replace(/^(?:please\s+)?(?:i want you to|i need you to|i want to|i need to)\s+/i, '')
    .replace(/^(?:please\s+)+/i, '')
    .trim();
  if (!summary) summary = prompt.trim().replace(/\s+/g, ' ');
  if (summary.length > 56) {
    const shortened = summary.slice(0, 53);
    const lastWordBoundary = shortened.lastIndexOf(' ');
    summary = `${(lastWordBoundary > 0 ? shortened.slice(0, lastWordBoundary) : shortened).replace(/[.,;:!?]+$/, '')}…`;
  }
  return summary.charAt(0).toLocaleUpperCase() + summary.slice(1);
}

function getAchievementStats() {
  const userMessages = chats.flatMap((chat) => chat.messages.filter((message) => message.role === 'user'));
  const assistantMessages = chats.flatMap((chat) => chat.messages.filter((message) => message.role === 'assistant'));
  const questionsForMode = (mode) => chats
    .filter((chat) => (chat.mode || 'general') === mode)
    .reduce((count, chat) => count + chat.messages.filter((message) => message.role === 'user').length, 0);
  const modes = new Set(chats.map((chat) => chat.mode || 'general'));
  return {
    chats: totalChatCount,
    questions: userMessages.length,
    modes,
    longestChat: Math.max(0, ...chats.map((chat) => chat.messages.filter((message) => message.role === 'user').length)),
    deepChats: chats.filter((chat) => chat.messages.filter((message) => message.role === 'user').length >= 5).length,
    wordsAsked: userMessages.reduce((count, message) => count + (message.content.match(/\b[\p{L}\p{N}'’-]+\b/gu) || []).length, 0),
    questionMarks: userMessages.filter((message) => message.content.includes('?')).length,
    replies: assistantMessages.length,
    repliedChats: new Set(chats.filter((chat) => chat.messages.some((message) => message.role === 'assistant')).map((chat) => chat.id)).size,
    webSearches: assistantMessages.filter((message) => Array.isArray(message.sources) && message.sources.length).length,
    sourceLinks: assistantMessages.reduce((count, message) => count + (Array.isArray(message.sources) ? message.sources.length : 0), 0),
    codeReplies: assistantMessages.filter((message) => /```|<\/?[a-z][^>]*>|(?:const|let|function|return)\s+\w+/i.test(message.content)).length,
    codingQuestions: questionsForMode('coding'),
    schoolQuestions: questionsForMode('school'),
    writingQuestions: questionsForMode('writing'),
    workQuestions: questionsForMode('work'),
    theme: profile?.theme || 'dark',
    hasName: Boolean(profile?.display_name?.trim())
  };
}

function renderAchievements() {
  const stats = getAchievementStats();
  const grid = $('#achievement-grid');
  grid.replaceChildren();
  let unlocked = 0;
  for (const achievement of ACHIEVEMENTS) {
    const current = Math.min(achievement.progress(stats), achievement.goal);
    const isUnlocked = current >= achievement.goal;
    if (isUnlocked) unlocked += 1;
    const card = document.createElement('article');
    card.className = `achievement-card${isUnlocked ? ' unlocked' : ' locked'}`;
    const icon = document.createElement('span');
    icon.className = 'achievement-icon';
    icon.textContent = achievement.icon;
    const title = document.createElement('strong');
    title.textContent = achievement.title;
    const description = document.createElement('p');
    description.textContent = achievement.description;
    const progress = document.createElement('div');
    progress.className = 'achievement-progress';
    const bar = document.createElement('span');
    bar.style.width = `${Math.round((current / achievement.goal) * 100)}%`;
    progress.append(bar);
    const status = document.createElement('small');
    status.textContent = isUnlocked ? 'UNLOCKED' : `${current} / ${achievement.goal} ${achievement.unit}`;
    card.append(icon, title, description, progress, status);
    grid.append(card);
  }
  $('#achievement-count').textContent = `${unlocked} / ${ACHIEVEMENTS.length} unlocked`;
  $('#achievement-stat-chats').textContent = stats.chats;
  $('#achievement-stat-questions').textContent = stats.questions;
  $('#achievement-stat-unlocked').textContent = unlocked;
}

function renderProfileStats() {
  const stats = getAchievementStats();
  $('#stat-chats').textContent = stats.chats;
  $('#stat-questions').textContent = stats.questions;
  $('#stat-modes').textContent = stats.modes.size;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function formatInlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>')
    .replace(/(^|[\s([{])\*([^*\n]+)\*(?=$|[\s)\].,!?:;])/g, '$1<em>$2</em>');
}

function renderMarkdown(markdown) {
  const lines = markdown.split('\n');
  const html = [];
  let listType = null;
  let inCodeBlock = false;
  let codeLines = [];
  const closeList = () => {
    if (listType) html.push(`</${listType}>`);
    listType = null;
  };

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      if (inCodeBlock) {
        html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCodeBlock = false;
      } else {
        closeList();
        inCodeBlock = true;
      }
      continue;
    }
    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) {
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = Math.min(heading[1].length + 2, 5);
      html.push(`<h${level}>${formatInlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const nextType = unordered ? 'ul' : 'ol';
      if (listType !== nextType) {
        closeList();
        listType = nextType;
        html.push(`<${listType}>`);
      }
      html.push(`<li>${formatInlineMarkdown((unordered || ordered)[1])}</li>`);
      continue;
    }
    closeList();
    if (/^\s*>\s?/.test(line)) {
      html.push(`<blockquote>${formatInlineMarkdown(line.replace(/^\s*>\s?/, ''))}</blockquote>`);
    } else if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      html.push('<hr>');
    } else {
      html.push(`<p>${formatInlineMarkdown(line)}</p>`);
    }
  }

  if (inCodeBlock) html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  closeList();
  return html.join('');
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
  avatar.textContent = role === 'user' ? (profile?.display_name?.[0]?.toUpperCase() || 'Y') : '✦';
  const text = document.createElement('div');
  text.className = 'message-content';
  if (options.typing) {
    const dots = document.createElement('span');
    dots.className = 'typing-dots';
    dots.innerHTML = '<i></i><i></i><i></i>';
    text.append(dots);
  } else if (role === 'assistant' && !options.error) {
    text.innerHTML = renderMarkdown(content);
  } else {
    text.textContent = content;
  }
  if (role === 'assistant' && Array.isArray(options.sources) && options.sources.length) {
    const sourceList = document.createElement('div');
    sourceList.className = 'message-sources';
    const sourceHeading = document.createElement('strong');
    sourceHeading.textContent = 'Sources';
    sourceList.append(sourceHeading);
    for (const source of options.sources) {
      try {
        const url = new URL(source.url);
        if (url.protocol !== 'https:') continue;
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = source.title || url.hostname;
        link.title = url.hostname;
        sourceList.append(link);
      } catch {
        continue;
      }
    }
    if (sourceList.querySelector('a')) text.append(sourceList);
  }
  if (role === 'assistant' && options.searchWarning) {
    const warning = document.createElement('p');
    warning.className = 'message-search-warning';
    warning.textContent = options.searchWarning;
    text.append(warning);
  }
  row.append(avatar, text);
  messagesEl.append(row);
  scrollToBottom();
  return row;
}

function renderChat(chat) {
  messagesEl.replaceChildren();
  if (chat) {
    for (const message of chat.messages) {
      addMessage(message.role, message.content, { sources: message.sources, searchWarning: message.searchWarning });
    }
    selectedMode = chat.mode || 'general';
  }
  modeSelect.value = selectedMode;
  const hasMessages = Boolean(chat?.messages.length);
  welcomeEl.hidden = hasMessages;
  messagesEl.classList.toggle('visible', hasMessages);
  renderHistory();
}

function currentChat() {
  return chats.find((chat) => chat.id === activeChatId);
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
  const chat = {
    id: crypto.randomUUID(),
    title: summarizePrompt(firstMessage),
    mode: selectedMode,
    messages: []
  };
  chats.unshift(chat);
  totalChatCount += 1;
  activeChatId = chat.id;
  return chat;
}

function updateSendButton() {
  sendButton.disabled = busy || !promptInput.value.trim() || !currentUser;
}

async function loadProfile() {
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('display_name, theme')
    .eq('id', currentUser.id)
    .maybeSingle();
  if (error) throw error;

  if (data) {
    profile = data;
  } else {
    profile = {
      display_name: currentUser.user_metadata?.display_name || currentUser.email?.split('@')[0] || 'Curious mind',
      theme: 'dark'
    };
    const { error: saveError } = await supabaseClient.from('profiles').insert({
      id: currentUser.id,
      display_name: profile.display_name,
      theme: profile.theme
    });
    if (saveError) throw saveError;
  }
  setTheme(profile.theme);
  renderProfile();
}

async function loadChats() {
  const { data, error, count } = await supabaseClient
    .from('chats')
    .select('id, title, mode, messages, updated_at', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  totalChatCount = count ?? (data?.length || 0);
  const titleUpdates = [];
  chats = (data || []).map((chat) => {
    const messages = Array.isArray(chat.messages) ? chat.messages : [];
    const firstQuestion = messages.find((message) => message.role === 'user')?.content;
    const title = firstQuestion ? summarizePrompt(firstQuestion) : chat.title;
    if (title !== chat.title) titleUpdates.push({ id: chat.id, title });
    return { ...chat, title, mode: chat.mode || 'general', messages };
  });
  activeChatId = chats[0]?.id || null;
  renderChat(currentChat());
  for (let offset = 0; offset < titleUpdates.length; offset += 10) {
    const updates = await Promise.all(titleUpdates.slice(offset, offset + 10).map(({ id, title }) =>
      supabaseClient.from('chats').update({ title }).eq('id', id)
    ));
    if (updates.some(({ error }) => error)) {
      showToast('Some older chat titles could not be updated in the cloud.');
      break;
    }
  }
}

async function saveChat(chat) {
  const { error } = await supabaseClient.from('chats').upsert({
    id: chat.id,
    user_id: currentUser.id,
    title: chat.title,
    mode: chat.mode || 'general',
    messages: chat.messages,
    updated_at: new Date().toISOString()
  });
  if (error) throw error;
}

async function activateSession(nextSession) {
  session = nextSession;
  currentUser = nextSession.user;
  authGate.hidden = true;
  $('#profile-button').setAttribute('aria-disabled', 'false');
  updateSendButton();
  if (loadedUserId === currentUser.id) return;
  loadedUserId = currentUser.id;
  try {
    await loadProfile();
    await loadChats();
    renderProfileStats();
    renderAchievements();
  } catch (error) {
    loadedUserId = null;
    showToast(`Could not load your cloud data: ${error.message}`);
  }
}

function clearSession() {
  session = null;
  currentUser = null;
  profile = null;
  loadedUserId = null;
  totalChatCount = 0;
  chats = [];
  activeChatId = null;
  authGate.hidden = false;
  $('#profile-button').setAttribute('aria-disabled', 'true');
  renderProfile();
  renderChat(null);
  renderProfileStats();
  renderAchievements();
  updateSendButton();
}

function setAuthMode(mode) {
  authMode = mode;
  const signingUp = mode === 'signup';
  $('#auth-title').textContent = signingUp ? 'Create your account' : 'Welcome back';
  $('#auth-subtitle').textContent = signingUp
    ? 'Your chats, profile, and preferences—synced securely.'
    : 'Sign in to pick up where you left off.';
  $('#auth-submit').textContent = signingUp ? 'Create account' : 'Sign in';
  $('#auth-switch').textContent = signingUp ? 'Already have an account? Sign in' : 'New here? Create an account';
  $('#auth-name-field').hidden = !signingUp;
  authName.required = signingUp;
  authMessage.textContent = '';
}

async function sendMessage(rawText) {
  const content = rawText.trim();
  if (!content || busy || !currentUser || !session) return;
  const chat = ensureChat(content);
  chat.mode = selectedMode;
  chat.messages.push({ role: 'user', content });
  renderAchievements();
  renderProfileStats();
  renderChat(chat);
  const typing = addMessage('assistant', '', { typing: true });
  promptInput.value = '';
  promptInput.style.height = 'auto';
  busy = true;
  updateSendButton();
  try {
    await saveChat(chat);
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        messages: chat.messages.slice(-30),
        style: selectedStyle,
        mode: chat.mode,
        webSearch: webSearchEnabled ? 'auto' : 'off'
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    typing.remove();
    const sources = Array.isArray(data.sources) ? data.sources : [];
    const searchWarning = typeof data.searchWarning === 'string' ? data.searchWarning : null;
    chat.messages.push({ role: 'assistant', content: data.reply, sources, searchWarning });
    renderAchievements();
    renderProfileStats();
    addMessage('assistant', data.reply, { sources, searchWarning });
    renderHistory();
    try {
      await saveChat(chat);
    } catch (error) {
      showToast(`Reply received, but cloud save failed: ${error.message}`);
    }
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

async function startApp() {
  try {
    const response = await fetch('/api/config');
    const config = await response.json();
    if (!response.ok) throw new Error('Could not read app configuration.');
    if (!config.authConfigured) {
      $('#auth-setup').hidden = false;
      $('#auth-form').hidden = true;
      $('#auth-switch').hidden = true;
      return;
    }
    if (!window.supabase?.createClient) throw new Error('The sign-in library did not load. Check your internet connection and refresh.');
    supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
    supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession) {
        session = nextSession;
        if (currentUser?.id !== nextSession.user.id) {
          setTimeout(() => activateSession(nextSession), 0);
        }
      } else {
        clearSession();
      }
    });
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    if (data.session) await activateSession(data.session);
    else clearSession();
  } catch (error) {
    $('#auth-message').textContent = error.message || 'Could not connect to NeonMind.';
  }
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supabaseClient) return;
  const email = $('#auth-email').value.trim();
  const password = $('#auth-password').value;
  const submit = $('#auth-submit');
  submit.disabled = true;
  authMessage.textContent = '';
  try {
    if (authMode === 'signup') {
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: { data: { display_name: authName.value.trim() } }
      });
      if (error) throw error;
      if (data.session) await activateSession(data.session);
      else authMessage.textContent = 'Check your email to confirm your account, then sign in.';
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await activateSession(data.session);
    }
  } catch (error) {
    authMessage.textContent = error.message || 'Sign-in failed. Please try again.';
  } finally {
    submit.disabled = false;
  }
});

$('#auth-switch').addEventListener('click', () => setAuthMode(authMode === 'signin' ? 'signup' : 'signin'));
$('#profile-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const displayName = $('#profile-name-input').value.trim();
  const theme = $('#theme-select').value === 'light' ? 'light' : 'dark';
  if (!displayName) {
    showToast('Add a display name before saving.');
    return;
  }
  const saveButton = $('#save-profile');
  saveButton.disabled = true;
  try {
    const { error } = await supabaseClient.from('profiles').upsert({
      id: currentUser.id,
      display_name: displayName,
      theme,
      updated_at: new Date().toISOString()
    });
    if (error) throw error;
    profile = { display_name: displayName, theme };
    setTheme(theme);
    renderProfile();
    renderAchievements();
    let metadataMessage = '';
    const { error: metadataError } = await supabaseClient.auth.updateUser({ data: { display_name: displayName } });
    if (metadataError) metadataMessage = ` Username is saved, but account details could not sync: ${metadataError.message}`;
    showToast(`Profile saved to your account.${metadataMessage}`);
  } catch (error) {
    showToast(`Could not save your profile: ${error.message}`);
  } finally {
    saveButton.disabled = false;
  }
});
$('#sign-out').addEventListener('click', async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) showToast(`Could not sign out: ${error.message}`);
});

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
modeSelect.addEventListener('change', async () => {
  selectedMode = modeSelect.value;
  const chat = currentChat();
  if (!chat) return;
  chat.mode = selectedMode;
  try {
    await saveChat(chat);
    showToast('Chat mode saved.');
    renderAchievements();
    renderProfileStats();
  } catch (error) {
    showToast(`Could not save chat mode: ${error.message}`);
  }
});
$('#web-search-toggle').addEventListener('click', () => {
  webSearchEnabled = !webSearchEnabled;
  const toggle = $('#web-search-toggle');
  toggle.classList.toggle('active', webSearchEnabled);
  toggle.setAttribute('aria-pressed', String(webSearchEnabled));
  $('#web-search-state').textContent = webSearchEnabled ? 'On' : 'Off';
  toggle.title = webSearchEnabled
    ? 'Automatically search the web for factual questions'
    : 'Web search is off; answers may not be up to date';
});
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    newChat();
  }
  if (event.key === 'Escape') {
    $('#sidebar').classList.remove('open');
  }
});

document.body.dataset.page = currentPage;
$('#profile-page').hidden = currentPage !== 'profile';
$('#achievements-page').hidden = currentPage !== 'achievements';
$('#credits-page').hidden = currentPage !== 'credits';
setAuthMode('signin');
setTheme('dark');
renderProfile();
updateSendButton();
if (currentPage === 'credits') authGate.hidden = true;
else startApp();

const themeToggle = document.getElementById('themeToggle');
const saveNameButton = document.getElementById('saveName');
const generateTopicsButton = document.getElementById('generateTopics');
const saveSelectedTopicsButton = document.getElementById('saveSelectedTopics');
const clearCookiesButton = document.getElementById('clearCookies');
const usernameInput = document.getElementById('username');
const welcomeMessage = document.getElementById('welcomeMessage');
const topicOptionsContainer = document.getElementById('topicOptions');
const cookieList = document.getElementById('cookieList');
const startGameButton = document.getElementById('startGame');
const gameArea = document.getElementById('gameArea');
const gameStatus = document.getElementById('gameStatus');
const gameScore = document.getElementById('gameScore');
const gameTimer = document.getElementById('gameTimer');

const COOKIE_THEME = 'interfaceTheme';
const COOKIE_USER = 'userName';
const COOKIE_TOPICS = 'interestTopics';
const COOKIE_EXPIRE_DAYS = 1;
const MIN_SELECTED_TOPICS = 5;
const GAME_DURATION_SECONDS = 30;
const RELATED_ITEMS = 4;
const WRONG_ITEMS = 6;
const GAME_ITEM_SIZE = 120;
const SCORE_CORRECT = 10;
const SCORE_WRONG = -5;

const AVAILABLE_TOPICS = [
  'Tecnologia', 'Design', 'Saúde', 'Viagens', 'Arte', 'Ciência', 'Esportes', 'Música',
  'Gastronomia', 'História', 'Jogos', 'Educação', 'Negócios', 'Fotografia', 'Sustentabilidade',
  'Cinema', 'Literatura', 'Astronomia', 'Moda', 'Empreendedorismo', 'Culinária', 'Meditação',
  'Desenvolvimento Pessoal', 'Finanças', 'Bem-estar', 'Arquitetura', 'Política', 'Tecnologia Verde',
  'Realidade Virtual', 'Inteligência Artificial', 'História da Arte', 'Comunicação', 'Marketing',
  'Educação Digital', 'Games', 'Podcasts', 'Workshops', 'Ciência de Dados', 'Jardinagem',
  'Viagens de Aventura', 'Alimentação Saudável', 'Desenho', 'Robótica', 'Escrita Criativa',
  'Mindfulness', 'Animação', 'Produtos Sustentáveis', 'Móveis e Decoração', 'Cultura Pop', 'Idiomas'
];

let gameObjects = [];
let gameTimerId = null;
let motionFrameId = null;
let currentScore = 0;
let remainingSeconds = GAME_DURATION_SECONDS;
let gameActive = false;

function setCookie(name, value, days) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^|;)\\s*' + name + '=([^;]+)'));
  return match ? match[2] : undefined;
}

function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

function readThemeFromCookies() {
  const theme = getCookie(COOKIE_THEME);
  return theme === 'dark' ? 'dark' : 'light';
}

function readJsonCookie(name) {
  const value = getCookie(name);
  if (!value) return [];
  try {
    return JSON.parse(decodeURIComponent(value));
  } catch {
    try {
      return JSON.parse(value);
    } catch {
      return [];
    }
  }
}

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.body.classList.toggle('dark', dark);
  themeToggle.textContent = dark ? 'Mudar para Claro' : 'Mudar para Escuro';
  setCookie(COOKIE_THEME, theme, COOKIE_EXPIRE_DAYS);
}

function updateWelcomeMessage() {
  const storedName = getCookie(COOKIE_USER);
  const savedTopics = readJsonCookie(COOKIE_TOPICS);
  if (storedName) {
    usernameInput.value = decodeURIComponent(storedName);
    welcomeMessage.textContent = `Bem-vindo(a), ${decodeURIComponent(storedName)}! Seus cookies foram carregados.`;
  } else {
    welcomeMessage.textContent = 'Olá! Escreva seu nome e salve.';
  }
  renderTopicPreview(savedTopics);
}

function showCookies() {
  const cookies = document.cookie ? document.cookie.split('; ').map(pair => pair.split('=')) : [];
  if (!cookies.length || cookies[0][0] === '') {
    cookieList.textContent = 'Nenhum cookie armazenado no momento.';
    return;
  }

  cookieList.innerHTML = cookies
    .map(([key, value]) => `<div><strong>${key}</strong>: ${decodeURIComponent(value || '')}</div>`)
    .join('');
}

function renderTopicOptions(topics = []) {
  if (!topicOptionsContainer) return;
  if (!topics.length) {
    topicOptionsContainer.innerHTML = '<p class="hint">Clique em gerar para criar 28 tópicos e escolher os seus favoritos.</p>';
    return;
  }

  topicOptionsContainer.innerHTML = topics
    .map((topic, index) => `
      <label class="topic-item" for="topic-${index}">
        <input type="checkbox" id="topic-${index}" value="${topic}" />
        <span>${topic}</span>
      </label>
    `)
    .join('');
}

function renderTopicPreview(topics) {
  const topicPreview = document.getElementById('topicPreview');
  if (!topics || !topics.length) {
    topicPreview.textContent = 'Tópicos de interesse aparecerão aqui quando gerar.';
    return;
  }
  topicPreview.innerHTML = `Tópicos salvos: <strong>${topics.join(', ')}</strong>`;
}

function getSelectedTopics() {
  if (!topicOptionsContainer) return [];
  const checkboxes = topicOptionsContainer.querySelectorAll('input[type="checkbox"]');
  return Array.from(checkboxes)
    .filter(input => input.checked)
    .map(input => input.value);
}

function shuffle(array) {
  const values = [...array];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function createTopicImageSvg(topic) {
  const colors = ['#6366f1', '#14b8a6', '#f97316', '#ec4899', '#22c55e', '#0ea5e9', '#f59e0b'];
  const fill = colors[topic.length % colors.length];
  const label = topic.length > 14 ? `${topic.slice(0, 13)}...` : topic;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="240" height="160">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${fill}" />
          <stop offset="100%" stop-color="#111827" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" rx="24" ry="24" fill="url(#grad)" />
      <text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="22" font-family="Inter, system-ui, sans-serif" font-weight="700" fill="#f8fafc">${label}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function saveUserName() {
  const name = usernameInput.value.trim();
  if (!name) {
    alert('Digite um nome antes de salvar.');
    return;
  }
  setCookie(COOKIE_USER, name, COOKIE_EXPIRE_DAYS);
  updateWelcomeMessage();
  showCookies();
}

function saveSelectedTopics() {
  const selected = getSelectedTopics();
  if (selected.length < MIN_SELECTED_TOPICS) {
    alert(`Escolha ao menos ${MIN_SELECTED_TOPICS} tópicos antes de salvar.`);
    return;
  }
  setCookie(COOKIE_TOPICS, JSON.stringify(selected), COOKIE_EXPIRE_DAYS);
  renderTopicPreview(selected);
  showCookies();
  updateGameMessage();
}

function generateTopics() {
  const topics = shuffle(AVAILABLE_TOPICS).slice(0, 28);
  renderTopicOptions(topics);
}

function updateGameMessage() {
  const savedTopics = readJsonCookie(COOKIE_TOPICS);
  if (savedTopics.length >= MIN_SELECTED_TOPICS) {
    gameStatus.textContent = 'Pronto para jogar! Clique em Jogar para começar.';
  } else {
    gameStatus.textContent = `Salve ao menos ${MIN_SELECTED_TOPICS} tópicos para ativar o jogo.`;
  }
}

function normalizeSavedTopics() {
  const saved = readJsonCookie(COOKIE_TOPICS);
  return Array.isArray(saved) ? saved : [];
}

function buildGameItems() {
  const savedTopics = normalizeSavedTopics();
  const unrelatedTopics = shuffle(AVAILABLE_TOPICS.filter(topic => !savedTopics.includes(topic))).slice(0, WRONG_ITEMS);
  const related = shuffle(savedTopics).slice(0, RELATED_ITEMS);

  const items = [];
  related.forEach((topic, index) => {
    items.push({ id: `related-${index}`, topic, isWrong: false, imageUrl: createTopicImageSvg(topic) });
  });
  unrelatedTopics.forEach((topic, index) => {
    items.push({ id: `unrelated-${index}`, topic, isWrong: true, imageUrl: createTopicImageSvg(topic) });
  });

  return shuffle(items);
}

function placeElementRandomly(element) {
  const rect = gameArea.getBoundingClientRect();
  const margin = 12;
  const maxX = Math.max(0, rect.width - GAME_ITEM_SIZE - margin * 2);
  const maxY = Math.max(0, rect.height - GAME_ITEM_SIZE - margin * 2);
  const left = Math.floor(Math.random() * (maxX + 1)) + margin;
  const top = Math.floor(Math.random() * (maxY + 1)) + margin;
  element.style.left = `${left}px`;
  element.style.top = `${top}px`;
}

function createGameItemElement(item) {
  const wrapper = document.createElement('div');
  wrapper.className = 'game-item';
  wrapper.dataset.isWrong = item.isWrong ? 'true' : 'false';

  const img = document.createElement('img');
  img.src = item.imageUrl;
  img.alt = item.topic;

  const label = document.createElement('span');
  label.textContent = item.topic;

  wrapper.appendChild(img);
  wrapper.appendChild(label);
  gameArea.appendChild(wrapper);

  const object = {
    el: wrapper,
    x: 0,
    y: 0,
    dx: Math.random() * 2 - 1,
    dy: Math.random() * 2 - 1,
    isWrong: item.isWrong,
    clicked: false
  };

  placeElementRandomly(wrapper);

  wrapper.addEventListener('click', () => {
    if (!gameActive || object.clicked) return;
    object.clicked = true;
    wrapper.classList.add('selected');

    if (object.isWrong) {
      currentScore += SCORE_CORRECT;
      wrapper.classList.add('correct');
      updateGameStatus('Acertou! Essa imagem não tem a ver com seus tópicos favoritos.');
    } else {
      currentScore = Math.max(0, currentScore + SCORE_WRONG);
      wrapper.classList.add('wrong');
      updateGameStatus('Errado! Essa imagem está relacionada aos seus tópicos favoritos.');
    }

    updateHud();

    const remainingWrong = gameObjects.filter(item => item.isWrong && !item.clicked).length;
    if (remainingWrong === 0) {
      endGame('Parabéns! Você encontrou todas as imagens erradas.');
    }
  });

  gameObjects.push(object);
}

function animateGameObjects() {
  const rect = gameArea.getBoundingClientRect();
  const maxX = Math.max(0, rect.width - GAME_ITEM_SIZE);
  const maxY = Math.max(0, rect.height - GAME_ITEM_SIZE);

  gameObjects.forEach(obj => {
    if (obj.clicked) return;
    const nextX = obj.x + obj.dx;
    const nextY = obj.y + obj.dy;

    if (nextX < 0 || nextX > maxX) {
      obj.dx *= -1;
      obj.x = Math.max(0, Math.min(maxX, nextX));
    } else {
      obj.x = nextX;
    }

    if (nextY < 0 || nextY > maxY) {
      obj.dy *= -1;
      obj.y = Math.max(0, Math.min(maxY, nextY));
    } else {
      obj.y = nextY;
    }

    obj.el.style.transform = `translate(${obj.x}px, ${obj.y}px)`;
  });

  if (gameActive) {
    motionFrameId = requestAnimationFrame(animateGameObjects);
  }
}

function resetGameArea() {
  gameObjects = [];
  gameArea.innerHTML = '';
  gameActive = false;
  if (gameTimerId) {
    clearInterval(gameTimerId);
    gameTimerId = null;
  }
  if (motionFrameId) {
    cancelAnimationFrame(motionFrameId);
    motionFrameId = null;
  }
}

function updateHud() {
  gameScore.textContent = currentScore.toString();
  gameTimer.textContent = remainingSeconds.toString();
}

function updateGameStatus(text) {
  gameStatus.textContent = text;
}

function endGame(message) {
  gameActive = false;
  if (gameTimerId) {
    clearInterval(gameTimerId);
    gameTimerId = null;
  }
  if (motionFrameId) {
    cancelAnimationFrame(motionFrameId);
    motionFrameId = null;
  }
  updateGameStatus(`${message} Pontuação final: ${currentScore}`);
}

function startGame() {
  resetGameArea();

  const savedTopics = normalizeSavedTopics();
  const cookieCount = document.cookie ? document.cookie.split(';').filter(Boolean).length : 0;

  if (cookieCount < 3) {
    alert('É necessário ter ao menos 3 cookies salvos para jogar.');
    return;
  }

  if (savedTopics.length < MIN_SELECTED_TOPICS) {
    alert(`É necessário salvar ao menos ${MIN_SELECTED_TOPICS} tópicos para jogar.`);
    return;
  }

  const items = buildGameItems();
  if (!items.length) {
    alert('Não foi possível montar o jogo. Salve mais tópicos e tente novamente.');
    return;
  }

  currentScore = 0;
  remainingSeconds = GAME_DURATION_SECONDS;
  gameActive = true;
  updateHud();
  updateGameStatus('Jogo iniciado! Clique nas imagens que NÃO têm a ver com seus tópicos favoritos.');

  items.forEach(createGameItemElement);
  motionFrameId = requestAnimationFrame(animateGameObjects);

  gameTimerId = setInterval(() => {
    remainingSeconds -= 1;
    updateHud();
    if (remainingSeconds <= 0) {
      endGame('Tempo esgotado!');
    }
  }, 1000);
}

function clearAllCookies() {
  deleteCookie(COOKIE_THEME);
  deleteCookie(COOKIE_USER);
  deleteCookie(COOKIE_TOPICS);
  usernameInput.value = '';
  renderTopicOptions([]);
  renderTopicPreview([]);
  showCookies();
  updateGameStatus('Cookies limpos. Gere tópicos e salve suas preferências novamente.');
}

function normalizeSavedTopics() {
  const savedTopics = readJsonCookie(COOKIE_TOPICS);
  return Array.isArray(savedTopics) ? savedTopics : [];
}

function initialize() {
  applyTheme(readThemeFromCookies());
  updateWelcomeMessage();
  renderTopicOptions([]);
  showCookies();
  updateGameMessage();

  themeToggle.addEventListener('click', () => {
    applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark');
    showCookies();
  });

  saveNameButton.addEventListener('click', saveUserName);
  generateTopicsButton.addEventListener('click', generateTopics);
  saveSelectedTopicsButton.addEventListener('click', saveSelectedTopics);
  clearCookiesButton.addEventListener('click', clearAllCookies);
  startGameButton.addEventListener('click', startGame);
}

window.addEventListener('DOMContentLoaded', initialize);

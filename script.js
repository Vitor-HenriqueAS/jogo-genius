// ELEMENTOS
const genius = document.querySelector('.genius');
const colors = [...document.querySelectorAll('.genius button')]; // 0 verde, 1 vermelho, 2 amarelo, 3 azul

const startGame = document.querySelector('#startGame');
const hint = document.querySelector('.hint');
const myScore = document.querySelector('.score > span');
const myScore2 = document.querySelector('.score2 > span');
const myRecord = document.querySelector('.recorde > span');
const myPoints = document.querySelector('.points');
const statusText = document.querySelector('.status');
const newRecord = document.querySelector('.new-record');

const windowGameOver = document.querySelector('.game-over');
const btnRestart = document.querySelector('#restart');
const btnBack = document.querySelector('#backToStart');

const themeToggle = document.querySelector('#themeToggle');
const soundToggle = document.querySelector('#soundToggle');

// CONFIGURAÇÃO
const RECORD_KEY = 'genius:record';
const THEME_KEY = 'genius:theme';
const SOUND_KEY = 'genius:sound';

// Notas do Simon original: verde E3, vermelho A4, amarelo C#4, azul E4
const FREQUENCIES = [164.81, 440, 277.18, 329.63];
const ERROR_FREQUENCY = 98;

// Teclas: posição no tabuleiro (Q W em cima, A S embaixo) ou 1 a 4
const KEYS = { q: 0, w: 1, a: 2, s: 3, 1: 0, 2: 1, 3: 2, 4: 3 };

const PAUSE_BETWEEN_LEVELS = 800;
const MAX_RECORD = 9999;

// ARMAZENAMENTO (o navegador pode bloquear o localStorage; o jogo segue sem salvar)
const readStorage = (key) => {
	try { return localStorage.getItem(key); } catch { return null; }
};

const writeStorage = (key, value) => {
	try { localStorage.setItem(key, value); } catch { /* sem armazenamento */ }
};

// Aceita só um número inteiro entre 0 e MAX_RECORD (o valor salvo pode ter sido alterado à mão)
const validRecord = (value) => {
	const number = Number(value);
	return Number.isInteger(number) && number >= 0 && number <= MAX_RECORD ? number : 0;
};

// ESTADO DO JOGO
const state = {
	sequence: [],
	step: 0,
	score: 0,
	record: validRecord(readStorage(RECORD_KEY)) || validRecord(getCookieValue('cookieRecord')),
	recordAtStart: 0, // recorde no começo da partida, para avisar quando ele for batido
	acceptingInput: false,
	soundOn: readStorage(SOUND_KEY) !== 'off',
	gameId: 0, // muda a cada partida, para cancelar uma sequência que ainda esteja tocando
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Valor de um cookie (usado só para migrar o recorde antigo, salvo em cookie)
function getCookieValue(cookieName) {
	const cookieMatch = document.cookie.match(new RegExp(`(^| )${cookieName}=([^;]+)`));
	return cookieMatch ? cookieMatch[2] : null;
}

// SOM (Web Audio API, sem arquivos de áudio)
let audioContext = null;

const playTone = (frequency, duration, type = 'sine') => {
	if (!state.soundOn) return;
	const AudioCtx = window.AudioContext || window.webkitAudioContext;
	if (!AudioCtx) return;

	audioContext = audioContext || new AudioCtx();
	if (audioContext.state === 'suspended') audioContext.resume();

	const oscillator = audioContext.createOscillator();
	const gain = audioContext.createGain();
	const now = audioContext.currentTime;
	const seconds = duration / 1000;

	oscillator.type = type;
	oscillator.frequency.value = frequency;

	// Sobe e desce o volume rapidinho para não estalar
	gain.gain.setValueAtTime(0.0001, now);
	gain.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);

	oscillator.connect(gain).connect(audioContext.destination);
	oscillator.start(now);
	oscillator.stop(now + seconds + 0.02);
};

// VELOCIDADE: começa em 500 ms por cor e acelera a cada 4 níveis, até 260 ms
const stepInterval = () => Math.max(260, 500 - Math.floor((state.sequence.length - 1) / 4) * 60);

// Acende uma cor (com som) pelo tempo indicado
const lightColor = async (color, duration) => {
	const element = colors[color];
	element.classList.add('selected');
	playTone(FREQUENCIES[color], duration);
	await sleep(duration);
	element.classList.remove('selected');
};

const setStatus = (text) => {
	statusText.textContent = text;
};

// Mostra quantas cores da sequência o jogador já acertou nesta rodada
const showProgress = () => {
	setStatus(`Sua vez! ${state.step} de ${state.sequence.length}`);
};

// Toca a sequência inteira; os cliques só são aceitos depois que ela termina
const playSequence = async () => {
	const gameId = state.gameId;
	const interval = stepInterval();

	state.acceptingInput = false;
	genius.classList.add('locked');
	setStatus(`Nível ${state.sequence.length}: observe`);

	for (const color of state.sequence) {
		await lightColor(color, interval * 0.6);
		await sleep(interval * 0.4);
		if (gameId !== state.gameId) return; // a partida foi reiniciada no meio
	}

	state.acceptingInput = true;
	genius.classList.remove('locked');
	showProgress();
};

// Sorteia mais uma cor e toca a sequência
const nextRound = () => {
	state.sequence.push(Math.floor(Math.random() * colors.length));
	state.step = 0;
	playSequence();
};

const updateScore = () => {
	myScore.textContent = state.score;

	if (state.score > state.record) {
		state.record = state.score;
		writeStorage(RECORD_KEY, state.record);
	}
	myRecord.textContent = state.record;
};

// Jogada do usuário (clique, toque ou tecla)
const handleInput = (color) => {
	if (!state.acceptingInput) return;

	if (color !== state.sequence[state.step]) {
		gameOver();
		return;
	}

	lightColor(color, 200);
	state.step++;
	if (state.step < state.sequence.length) showProgress();

	// Completou a sequência: soma o ponto e segue para o próximo nível sem pausa
	if (state.step === state.sequence.length) {
		state.acceptingInput = false;
		state.score++;
		updateScore();
		setStatus('Acertou!');
		const gameId = state.gameId;
		setTimeout(() => {
			if (gameId === state.gameId) nextRound();
		}, PAUSE_BETWEEN_LEVELS);
	}
};

// Erro: treme o tabuleiro, toca um som grave e mostra o Game Over
const gameOver = () => {
	state.acceptingInput = false;
	genius.classList.add('locked', 'shake');
	playTone(ERROR_FREQUENCY, 500, 'sawtooth');
	if (navigator.vibrate) navigator.vibrate(200); // treme o celular, onde houver suporte
	setStatus('Errou!');

	setTimeout(() => {
		genius.classList.remove('shake');
		myScore2.textContent = state.score;
		newRecord.classList.toggle('disabled', state.score <= state.recordAtStart);
		btnRestart.disabled = false;
		windowGameOver.classList.remove('disabled');
		btnRestart.focus();
	}, 600);
};

// Começa uma partida nova
const playGame = () => {
	state.gameId++;
	state.sequence = [];
	state.score = 0;
	state.recordAtStart = state.record;
	myScore.textContent = state.score;

	windowGameOver.classList.add('disabled');
	startGame.classList.add('disabled');
	hint.classList.add('disabled');
	genius.classList.remove('disabled');
	myPoints.classList.remove('disabled');
	statusText.classList.remove('disabled');

	setTimeout(nextRound, 500);
};

// Volta para a tela inicial sem recarregar a página
const backToStart = () => {
	state.gameId++;
	state.acceptingInput = false;
	windowGameOver.classList.add('disabled');
	genius.classList.add('disabled');
	statusText.classList.add('disabled');
	startGame.classList.remove('disabled');
	startGame.disabled = false;
	hint.classList.remove('disabled');
	startGame.focus();
};

// TEMA (salvo no navegador; sem escolha salva, segue o tema do sistema)
const applyTheme = (dark) => {
	document.documentElement.classList.toggle('dark_theme', dark);
	document.documentElement.classList.toggle('light_theme', !dark);
	themeToggle.setAttribute('aria-pressed', String(dark));
};

const applySound = () => {
	soundToggle.setAttribute('aria-pressed', String(state.soundOn));
	soundToggle.querySelector('span').textContent = state.soundOn ? '🔊' : '🔇';
};

// EVENTOS
colors.forEach((element, index) => element.addEventListener('click', () => handleInput(index)));

document.addEventListener('keydown', (event) => {
	if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;

	// Enter ou espaço: começa na tela inicial e recomeça no Game Over (num botão, o próprio botão já responde)
	if ((event.key === 'Enter' || event.key === ' ') && event.target.tagName !== 'BUTTON') {
		if (!startGame.classList.contains('disabled')) {
			event.preventDefault();
			startGame.click();
		} else if (!windowGameOver.classList.contains('disabled') && !btnRestart.disabled) {
			event.preventDefault();
			btnRestart.click();
		}
		return;
	}

	const color = KEYS[event.key.toLowerCase()];
	if (color === undefined || genius.classList.contains('disabled')) return;
	event.preventDefault();
	handleInput(color);
});

// Os botões são desativados no clique para que um duplo clique não rode a ação duas vezes
startGame.addEventListener('click', () => {
	startGame.disabled = true;
	playGame();
});

btnRestart.addEventListener('click', () => {
	btnRestart.disabled = true;
	playGame();
});

btnBack.addEventListener('click', backToStart);

themeToggle.addEventListener('click', () => {
	const dark = !document.documentElement.classList.contains('dark_theme');
	applyTheme(dark);
	writeStorage(THEME_KEY, dark ? 'dark' : 'light');
});

soundToggle.addEventListener('click', () => {
	state.soundOn = !state.soundOn;
	writeStorage(SOUND_KEY, state.soundOn ? 'on' : 'off');
	applySound();
});

// INÍCIO
applyTheme(document.documentElement.classList.contains('dark_theme'));
applySound();
myRecord.textContent = state.record;
document.querySelector('#year').textContent = new Date().getFullYear();

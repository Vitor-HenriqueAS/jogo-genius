const colors = [...document.querySelectorAll('.genius div')].reverse();
const genius = document.querySelector('.genius');

const startGame = document.querySelector('#startGame');
const myScore = document.querySelector('.score > span');
const myScore2 = document.querySelector('.score2 > span');
const myRecord = document.querySelector('.recorde > span');
const myPoints = document.querySelector('.points');

const windowGameOver = document.querySelector('.game-over');
const btnRestart = document.querySelector('#restart');

const windowNextLevel = document.querySelector('.next-level');
const btnImReady = document.querySelector('#imReady');

const lightDark = document.querySelector('.dark_mode');

let order = [];
let clickedOrder = [];
let score = 0;
let record = 0;
let startGenius = false;
let acceptingInput = false;

// Recorde salvo no localStorage (não expira). Lê o cookie antigo só para não perder recordes já salvos.
const RECORD_KEY = 'genius:record';
let savedRecord = Number(localStorage.getItem(RECORD_KEY)) || getCookieValue("cookieRecord") || 0;

// Valor de um cookie (usado só para migrar o recorde antigo)
function getCookieValue(cookieName) {
	const cookieMatch = document.cookie.match(new RegExp(`(^| )${cookieName}=([^;]+)`));
	return cookieMatch ? parseInt(cookieMatch[2]) : null;
}

window.addEventListener('load', () => {
	myRecord.innerHTML = savedRecord;
});

lightDark.onclick = () => {
	document.body.classList.toggle('dark_theme');
	document.body.classList.toggle('light_theme');
}

//Cria ordem aleatória de Cores
let shuffleOrder = () => {
	let colorOrder = Math.floor(Math.random() * 4);
	order[order.length] = colorOrder;
	clickedOrder = [];
	acceptingInput = false;

	for(let i in order) {
		let elementColor = createColorElement(order[i]);
		lightColor(elementColor, Number(i) + 1);
	}

	// Só libera os cliques depois que a sequência termina de tocar
	setTimeout(() => {
		acceptingInput = true;
	}, order.length * 500);
}

//Acende a próxima cor
let lightColor = (element, number) => {
	number = number * 500;

	setTimeout(() => {
		element.classList.add('selected');
	}, number - 250);

	setTimeout(() => {
		element.classList.remove('selected');
	}, number);
}

//checa se os botoes clicados são as mesmas ordem geradas no jogo
let checkOrder = () => {
	for(let i in clickedOrder) {
		if(clickedOrder[i] != order[i]) {
			gameOver();
			return;
		}
	}
	if(clickedOrder.length == order.length) {
		nextLevel();
	}
}

//funcao para o clique do usuário
let handleClick = (color) => {
	if(!acceptingInput) return;

	clickedOrder[clickedOrder.length] = color;

	// Errou ou completou a sequência: trava novos cliques até a próxima rodada
	const lastIndex = clickedOrder.length - 1;
	if(clickedOrder[lastIndex] != order[lastIndex] || clickedOrder.length == order.length) {
		acceptingInput = false;
	}

	createColorElement(color).classList.add('selected');

	setTimeout(() => {
		createColorElement(color).classList.remove('selected');
		checkOrder();
	}, 250);
}

//funcao que retorna a cor
let createColorElement = (color) => {
	return colors[color];
}

//funcao para proximo level do jogo
let nextLevel = () => {
	if(!startGenius) {
		shuffleOrder();
		startGenius = true;
	} else {
		btnImReady.disabled = false;
		windowNextLevel.classList.remove('disabled');
	}
}

//funcao para game over
let gameOver = () => {
	acceptingInput = false;
	myScore2.innerHTML = score;

	btnRestart.disabled = false;
	windowGameOver.classList.remove('disabled');

	order = [];
	clickedOrder = [];
}

//funcao inicia jogo
let playGame = () => {
	score = 0;
	startGenius = false;
	myScore.innerHTML = score;
	genius.classList.remove('disabled');
	myPoints.classList.remove('disabled');
	nextLevel();
}

//eventos de clique para as cores
colors.forEach((color, index) => color.addEventListener('click', () => handleClick(index)));

//inicia o jogo
// Os botões são desativados no clique para que um duplo clique não rode a ação duas vezes
startGame.addEventListener('click', () => {
	startGame.disabled = true;
	setTimeout(() => {
		playGame();
	},500);
});

btnRestart.addEventListener('click', () => {
	btnRestart.disabled = true;
	setTimeout(() => {
		windowGameOver.classList.add('disabled');
		windowNextLevel.classList.add('disabled');
		playGame();
	}, 500);
});

btnImReady.addEventListener('click', () => {
	btnImReady.disabled = true;
	score++;
	record = Math.max(score, record);

	if (record > savedRecord) {
		savedRecord = record;
		localStorage.setItem(RECORD_KEY, savedRecord);
	}

	setTimeout(() => {
		windowNextLevel.classList.add('disabled');
		shuffleOrder();
	}, 500);
	
	myScore.innerHTML = score;
	myRecord.innerHTML = savedRecord;
});
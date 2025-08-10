document.addEventListener('DOMContentLoaded', () => {
    const gameSettings = JSON.parse(localStorage.getItem('gameSettings'));

    if (!gameSettings) {
        window.location.href = 'index.html';
        return;
    }

    let { players, questions, objective, gameMode, randomize } = gameSettings;
    
    players.forEach(p => p.finished = false);

    let currentQuestionIndex = 0;
    let isPaused = false;

    // --- Elementos da UI ---
    const rankingList = document.getElementById('ranking-list');
    const rankingObjectiveEl = document.getElementById('ranking-objective');
    const currentQuestionEl = document.getElementById('current-question');
    const gameTrack = document.getElementById('game-track');
    const advanceBtn = document.getElementById('advanceBtn');
    const retreatBtn = document.getElementById('retreatBtn');
    const skipBtn = document.getElementById('skipBtn');
    const endGameBtn = document.getElementById('endGameBtn');
    const finishMessageContainer = document.getElementById('finish-message-container');
    const confettiContainer = document.getElementById('confetti-container');
    
    // Modal de Ação
    const actionModal = document.getElementById('player-action-modal');
    const modalCloseBtn = actionModal.querySelector('.close-btn');
    const modalPlayerList = document.getElementById('modal-player-list');
    const modalTitle = document.getElementById('modal-title');
    const modalAllPlayersBtn = document.getElementById('modal-all-players-btn');

    // Modal de Confirmação
    const confirmModal = document.getElementById('confirm-modal');
    const confirmModalText = document.getElementById('confirm-modal-text');
    const confirmOkBtn = document.getElementById('confirm-ok-btn');
    const confirmCancelBtn = document.getElementById('confirm-cancel-btn');

    // --- Funções de UI e Modal ---
    const showConfirm = (message, onConfirm) => {
        confirmModalText.textContent = message;
        confirmModal.style.display = 'flex';

        const okListener = () => {
            hideConfirm();
            onConfirm();
            confirmOkBtn.removeEventListener('click', okListener);
            confirmCancelBtn.removeEventListener('click', cancelListener);
        };

        const cancelListener = () => {
            hideConfirm();
            confirmOkBtn.removeEventListener('click', okListener);
            confirmCancelBtn.removeEventListener('click', cancelListener);
        };
        
        confirmOkBtn.addEventListener('click', okListener);
        confirmCancelBtn.addEventListener('click', cancelListener);
    };

    const hideConfirm = () => {
        confirmModal.style.display = 'none';
    };

    const triggerConfetti = () => {
        const colors = ['#e9c46a', '#f77f00', '#2a9d8f', '#d62828', '#264653', '#ffffff'];
        for (let i = 0; i < 150; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            piece.style.left = `${Math.random() * 100}%`;
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.animationDelay = `${Math.random() * 3}s`;
            piece.style.transform = `rotate(${Math.random() * 360}deg)`;
            confettiContainer.appendChild(piece);

            setTimeout(() => {
                piece.remove();
            }, 5000);
        }
    };

    const showFinishMessage = (playerName) => {
        const messageEl = document.createElement('div');
        messageEl.className = 'finish-message';
        messageEl.innerHTML = `<h2>${playerName} cruzou a linha de chegada!</h2>`;
        finishMessageContainer.appendChild(messageEl);
        triggerConfetti();

        setTimeout(() => {
            messageEl.remove();
        }, 3000);
    };

    // --- Funções do Jogo ---
    const shuffleQuestions = () => {
        for (let i = questions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [questions[i], questions[j]] = [questions[j], questions[i]];
        }
    };
    
    const goToFinalScreen = (winners, allPlayers) => {
        const finalState = {
            winners: winners,
            allPlayers: allPlayers.sort((a, b) => b.score - a.score)
        };
        localStorage.setItem('finalState', JSON.stringify(finalState));
        window.location.href = 'final.html';
    };

    const updateRanking = () => {
        rankingList.innerHTML = '';
        const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
        sortedPlayers.forEach(player => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="player-info">
                    <img src="${player.avatar}" alt="${player.name}">
                    <span>${player.name}</span>
                </div>
                <div class="player-score">
                    <span>${player.score}</span>
                </div>
            `;
            if (player.finished) {
                const flagImg = document.createElement('img');
                flagImg.src = 'artes/bandeira.png';
                flagImg.className = 'winner-flag';
                li.querySelector('.player-score').appendChild(flagImg);
            }
            rankingList.appendChild(li);
        });
    };

    const updateGameBoard = () => {
        players.forEach(player => {
            const playerEl = document.getElementById(`player-${player.id}`);
            if (playerEl) {
                playerEl.classList.toggle('finished', player.finished);

                const progress = Math.min(player.score / objective, 1);
                const maxLeft = gameTrack.offsetWidth - playerEl.offsetWidth; 
                playerEl.style.left = `${progress * maxLeft}px`;
            }
        });
    };
    
    const displayNextQuestion = () => {
        if (isPaused) return;
        if (currentQuestionIndex >= questions.length) {
            currentQuestionIndex = 0;
            if (randomize) shuffleQuestions();
        }
        currentQuestionEl.textContent = questions[currentQuestionIndex];
        currentQuestionIndex++;
    };

    const startTimer = () => {
        if (isPaused) return;
        isPaused = true;
        currentQuestionEl.innerHTML = '<h2>Aguarde...</h2>';
        const timerBar = document.getElementById('timer-bar');
        timerBar.style.transition = 'none';
        timerBar.style.width = '100%';
        setTimeout(() => {
            timerBar.style.transition = 'width 2s linear';
            timerBar.style.width = '0%';
        }, 10);
        setTimeout(() => {
            isPaused = false;
            displayNextQuestion();
        }, 2000);
    };

    const checkForWinner = () => {
        if (gameMode === 'single') {
            const winners = players.filter(p => p.score >= objective);
            if (winners.length > 0) {
                goToFinalScreen(winners, players);
            }
        } else { // Modo 'multiple'
            let allFinished = true;
            players.forEach(player => {
                if (player.score >= objective && !player.finished) {
                    player.finished = true;
                    showFinishMessage(player.name);
                }
                if (!player.finished) {
                    allFinished = false;
                }
            });

            if (allFinished && players.length > 0) {
                goToFinalScreen(players, players);
            }
        }
    };
    
    const openActionModal = (action) => {
        modalPlayerList.innerHTML = '';
        
        let playersToList;
        if (action === 'retreat') {
            playersToList = [...players];
        } else {
            playersToList = players.filter(p => !p.finished);
        }

        let title = '';
        let buttonText = '';

        if (action === 'advance') {
            title = 'Avançar Jogador';
            buttonText = 'Avançar';
        } else {
            title = 'Recuar Jogador';
            buttonText = 'Recuar';
        }

        modalTitle.textContent = title;

        // Lista com checkboxes
        playersToList.forEach(player => {
            const item = document.createElement('div');
            item.className = 'modal-player-item';
            item.innerHTML = `
                <label style="display:flex;align-items:center;gap:10px;">
                    <input type="checkbox" class="player-select" data-id="${player.id}">
                    <div class="player-info">
                        <img src="${player.avatar}" alt="${player.name}">
                        <span>${player.name}</span>
                    </div>
                </label>
            `;
            modalPlayerList.appendChild(item);
        });

        // Botão "Selecionados" (em cima)
        const confirmSelectionBtn = document.createElement('button');
        confirmSelectionBtn.textContent = buttonText + ' Selecionados';
        confirmSelectionBtn.style.width = '100%';
        confirmSelectionBtn.style.marginBottom = '10px';
        confirmSelectionBtn.addEventListener('click', () => {
            const selectedIds = Array.from(document.querySelectorAll('.player-select:checked'))
                .map(cb => parseInt(cb.dataset.id));
            const delta = action === 'advance' ? 1 : -1;
            selectedIds.forEach(id => movePlayer(id, delta, false));
            closeActionModal();
            if (delta > 0) startTimer();
            updateAndCheck();
        });
        modalPlayerList.appendChild(confirmSelectionBtn);

        // Botão "Todos" (embaixo e cinza)
        modalAllPlayersBtn.style.display = playersToList.length > 1 ? 'block' : 'none';
        modalAllPlayersBtn.style.width = '100%';
        modalAllPlayersBtn.style.backgroundColor = '#aaa';
        modalAllPlayersBtn.style.color = '#000';
        modalAllPlayersBtn.style.border = '1px solid #888';
        modalAllPlayersBtn.textContent = buttonText + ' Todos';
        modalAllPlayersBtn.onclick = () => moveAllPlayers(action === 'advance' ? 1 : -1);
        modalPlayerList.appendChild(modalAllPlayersBtn);

        actionModal.style.display = 'flex';
    };

    const closeActionModal = () => {
        actionModal.style.display = 'none';
    };

    const movePlayer = (playerId, delta, closeModal = true) => {
        const player = players.find(p => p.id === playerId);
        if (!player) return;

        if (delta > 0 && player.finished) {
            if (closeModal) closeActionModal();
            return;
        }

        player.score = Math.max(0, player.score + delta);

        if (player.score < objective) {
            player.finished = false;
        }
        
        if (closeModal) closeActionModal();
        if (delta > 0) startTimer();
        updateAndCheck();
    };

    const moveAllPlayers = (delta) => {
        let playersToMove;
        if (delta < 0) {
            playersToMove = players;
        } else {
            playersToMove = players.filter(p => !p.finished);
        }

        playersToMove.forEach(player => {
            player.score = Math.max(0, player.score + delta);
            if (player.score < objective) {
                player.finished = false;
            }
        });

        closeActionModal();
        if (delta > 0) startTimer();
        updateAndCheck();
    };
    
    const updateAndCheck = () => {
        // Primeiro, verifica se há vencedores para definir o status 'finished'.
        checkForWinner();
        // Depois, atualiza o ranking e o tabuleiro, que dependem do status 'finished'.
        updateRanking();
        updateGameBoard();
    };

    // --- Event Listeners ---
    advanceBtn.addEventListener('click', () => !isPaused && openActionModal('advance'));
    retreatBtn.addEventListener('click', () => !isPaused && openActionModal('retreat'));
    modalCloseBtn.addEventListener('click', closeActionModal);
    
    skipBtn.addEventListener('click', () => {
        if (!isPaused) startTimer();
    });

    endGameBtn.addEventListener('click', () => {
        showConfirm('A pontuação atual definirá os vencedores. Deseja finalizar o jogo agora?', () => {
            const maxScore = Math.max(...players.map(p => p.score));
            const winners = players.filter(p => p.score === maxScore && maxScore > 0);
            goToFinalScreen(winners.length > 0 ? winners : [], players);
        });
    });

    window.addEventListener('resize', updateGameBoard);
    
    // --- Inicialização do Jogo ---
    if (randomize) {
        shuffleQuestions();
    }
    
    rankingObjectiveEl.textContent = `Objetivo: ${objective} acertos`;

    players.forEach((player, index) => {
        const playerEl = document.createElement('div');
        playerEl.className = 'player-avatar';
        playerEl.id = `player-${player.id}`;
        playerEl.innerHTML = `
            <img src="${player.avatar}" alt="${player.name}">
            <span>${player.name}</span>
        `;
        const verticalPosition = (100 / (players.length + 1)) * (index + 1);
        playerEl.style.top = `${verticalPosition}%`;
        gameTrack.appendChild(playerEl);
    });

    updateRanking();
    updateGameBoard();
    displayNextQuestion();
});
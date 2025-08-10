document.addEventListener('DOMContentLoaded', () => {
    // Elementos da UI
    const addPlayerBtn = document.getElementById('addPlayerBtn');
    const playerNameInput = document.getElementById('playerName');
    const playersList = document.getElementById('players-list');
    const startGameBtn = document.getElementById('startGameBtn');
    const playerError = document.getElementById('player-error');

    // Modal de Avatar
    const avatarModal = document.getElementById('avatar-modal');
    const closeAvatarModalBtn = avatarModal.querySelector('.close-btn');
    const avatarSelection = document.getElementById('avatar-selection');

    // Modal de Alerta
    const alertModal = document.getElementById('alert-modal');
    const alertModalText = document.getElementById('alert-modal-text');
    const alertOkBtn = document.getElementById('alert-ok-btn');

    const MAX_PLAYERS = 8;

    let players = [];
    let nextPlayerId = 1;
    let playerToUpdateAvatar = null;

    // Lista de avatares será montada automaticamente
    let allAvatarSources = [];
    let avatarIndex = 1;

    const checkNextAvatar = () => {
        const img = new Image();
        img.onload = () => {
            allAvatarSources.push(`artes/personagem${avatarIndex}.png`);
            avatarIndex++;
            checkNextAvatar(); // tenta o próximo
        };
        img.onerror = () => {
            // Quando não existir mais, preenche a seleção no modal
            carregarAvatares();
        };
        img.src = `artes/personagem${avatarIndex}.png`;
    };

    const carregarAvatares = () => {
        // Preenche a seleção de avatares no modal
        allAvatarSources.forEach(src => {
            const img = document.createElement('img');
            img.src = src;
            img.dataset.avatar = src;
            avatarSelection.appendChild(img);
        });
        validateGameStart();
    };

    // começa verificando a partir do personagem1.png
    checkNextAvatar();

    // --- Funções do Modal de Alerta ---
    const showAlert = (message) => {
        alertModalText.textContent = message;
        alertModal.style.display = 'flex';
    };

    alertOkBtn.addEventListener('click', () => {
        alertModal.style.display = 'none';
    });

    // --- Funções do Modal de Avatar ---
    const openAvatarModal = (player) => {
        playerToUpdateAvatar = player;
        const usedAvatars = players.filter(p => p.id !== player.id).map(p => p.avatar);
        
        avatarSelection.querySelectorAll('img').forEach(img => {
            img.classList.toggle('taken', usedAvatars.includes(img.dataset.avatar));
        });

        avatarModal.style.display = 'flex';
    };

    const closeAvatarModal = () => {
        avatarModal.style.display = 'none';
        playerToUpdateAvatar = null;
    };

    // Preenche a seleção de avatares no modal
    allAvatarSources.forEach(src => {
        const img = document.createElement('img');
        img.src = src;
        img.dataset.avatar = src;
        avatarSelection.appendChild(img);
    });

    // --- Lógica dos Jogadores ---
    const updatePlayersDisplay = () => {
        playersList.innerHTML = '';
        players.forEach(player => {
            const card = document.createElement('div');
            card.className = 'player-card';
            card.innerHTML = `
                <img src="${player.avatar}" alt="Avatar" data-id="${player.id}">
                <span>${player.name}</span>
                <button class="remove-player-btn" data-id="${player.id}">&times;</button>
            `;
            playersList.appendChild(card);
        });
        validateGameStart();
    };

    const validateGameStart = () => {
        const canStart = players.length >= 2;
        startGameBtn.disabled = !canStart;
        playerError.textContent = canStart ? '' : 'É necessário ter pelo menos 2 jogadores.';

        const isFull = players.length >= MAX_PLAYERS;
        addPlayerBtn.disabled = isFull;
        playerNameInput.disabled = isFull;
        playerNameInput.placeholder = isFull ? 'Máximo de jogadores atingido' : 'Nome do Jogador';
    };

    const addPlayer = () => {
        const name = playerNameInput.value.trim();
        if (!name || players.length >= MAX_PLAYERS) return;

        const usedAvatars = players.map(p => p.avatar);
        const availableAvatars = allAvatarSources.filter(src => !usedAvatars.includes(src));
        
        if (availableAvatars.length === 0) {
            showAlert('Não há mais avatares disponíveis!');
            return;
        }

        const randomAvatar = availableAvatars[Math.floor(Math.random() * availableAvatars.length)];
        const newPlayer = {
            id: nextPlayerId++,
            name: name,
            avatar: randomAvatar,
            score: 0
        };
        players.push(newPlayer);
        playerNameInput.value = '';
        updatePlayersDisplay();
    };

    // --- Event Listeners ---
    addPlayerBtn.addEventListener('click', addPlayer);
    playerNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addPlayer();
    });


    playersList.addEventListener('click', (e) => {
        const target = e.target;
        if (target.classList.contains('remove-player-btn')) {
            const idToRemove = parseInt(target.dataset.id, 10);
            players = players.filter(p => p.id !== idToRemove);
            updatePlayersDisplay();
        } else if (target.tagName === 'IMG') {
            const idToUpdate = parseInt(target.dataset.id, 10);
            const player = players.find(p => p.id === idToUpdate);
            if (player) openAvatarModal(player);
        }
    });

    closeAvatarModalBtn.addEventListener('click', closeAvatarModal);

    avatarSelection.addEventListener('click', (e) => {
        const target = e.target;
        if (target.tagName !== 'IMG' || !playerToUpdateAvatar || target.classList.contains('taken')) {
            return;
        }
        playerToUpdateAvatar.avatar = target.dataset.avatar;
        closeAvatarModal();
        updatePlayersDisplay();
    });

    startGameBtn.addEventListener('click', () => {
        const questions = document.getElementById('questions').value.trim().split('\n').filter(q => q.trim() !== '');
        const objective = parseInt(document.getElementById('objective').value, 10);
        const gameMode = document.getElementById('gameMode').value;
        const randomize = document.getElementById('randomizeQuestions').checked; // Lê o estado da caixa de seleção

        if (players.length < 2 || questions.length === 0 || !objective) {
            showAlert('Por favor, configure todos os campos: adicione pelo menos 2 jogadores, insira perguntas e defina um objetivo.');
            return;
        }

        const gameSettings = {
            players,
            questions,
            objective,
            gameMode,
            randomize // Adiciona a configuração ao objeto
        };

        localStorage.setItem('gameSettings', JSON.stringify(gameSettings));
        
        // --- Início: Lógica do Timer de Preparação ---
        const loadingContainer = document.createElement('div');
        loadingContainer.className = 'loading-overlay';
        loadingContainer.innerHTML = '<h2 id="loading-text" class="loading-text"></h2>';
        document.body.appendChild(loadingContainer);

        const loadingText = document.getElementById('loading-text');

        // Mostra "preparados?" por 2.5 segundos
        loadingText.textContent = 'preparados?';

        setTimeout(() => {
            // Muda para "let's go!" pelos próximos 2.5 segundos
            loadingText.textContent = "let's go!";
            
            // Redireciona para o jogo
            setTimeout(() => {
                window.location.href = 'game.html';
            }, 2500);
        }, 2500);
        // --- Fim: Lógica do Timer de Preparação ---
    });
    
    // Inicialização
    validateGameStart();
});
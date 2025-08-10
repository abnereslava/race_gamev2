document.addEventListener('DOMContentLoaded', () => {
    const finalState = JSON.parse(localStorage.getItem('finalState'));

    if (!finalState) {
        window.location.href = 'index.html';
        return;
    }

    const { winners, allPlayers } = finalState;
    const winnerDisplay = document.getElementById('winner-display');
    const finalRankingList = document.getElementById('final-ranking-list');
    const playAgainBtn = document.getElementById('playAgainBtn');

    // Exibe os vencedores
    winnerDisplay.innerHTML = '';
    winners.forEach(winner => {
        const winnerCard = document.createElement('div');
        winnerCard.className = 'winner-card';
        winnerCard.innerHTML = `
            <img src="${winner.avatar}" alt="${winner.name}">
            <h2>${winner.name}</h2>
        `;
        winnerDisplay.appendChild(winnerCard);
    });

    // Exibe o ranking dos demais
    const nonWinners = allPlayers
        .filter(p => !winners.some(w => w.id === p.id))
        .sort((a, b) => b.score - a.score);
    
    finalRankingList.innerHTML = '';
    nonWinners.forEach(player => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div>
                <img src="${player.avatar}" alt="${player.name}">
                <span>${player.name}</span>
            </div>
            <span>${player.score} pontos</span>
        `;
        finalRankingList.appendChild(li);
    });

    playAgainBtn.addEventListener('click', () => {
        localStorage.removeItem('gameSettings');
        localStorage.removeItem('finalState');
        window.location.href = 'index.html';
    });
});
// Memory Maker game
// Data model: array of games saved in localStorage under key 'memoryGames'

(function(){
  const MAX_PAIRS = 25;
  let currentPairs = [];
  let savedGames = loadGames();
  let playCards = []; // expanded 50 cards when ready

  const addPairBtn = document.getElementById('addPairBtn');
  const pairArea = document.getElementById('pairArea');
  const finishPairBtn = document.getElementById('finishPairBtn');
  const pairCount = document.getElementById('pairCount');
  const savedGamesList = document.getElementById('savedGames');
  const playBtn = document.getElementById('playBtn');
  const boardArea = document.getElementById('boardArea');
  const message = document.getElementById('message');
  const playScreen = document.getElementById('play-screen');
  const creatorScreen = document.getElementById('creator-screen');
  const contextMenu = document.getElementById('contextMenu');
  const exitBtn = document.getElementById('exitBtn');
  const editModal = document.getElementById('editModal');
  const deleteModal = document.getElementById('deleteModal');
  const closeEditBtn = document.getElementById('closeEditBtn');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  let currentGameId = null;  // track selected game for menu operations
  let playingGameId = null;  // track game being played for exit/save functionality

  renderSavedGames();
  updatePairCount();

  addPairBtn.addEventListener('click', () => {
    if (currentPairs.length >= MAX_PAIRS) return;
    addBlankPair();
  });

  finishPairBtn && finishPairBtn.addEventListener('click', () => {
    // Finish should add the current pair and create the game when clicked
    // (addCurrentRowPair will validate duplicates). If add succeeds, create the game.
    const added = addCurrentRowPair(true);
    if (!added) {
      // validation failed (duplicates or incomplete) — UI already updated
      return;
    }
  });

  playBtn && playBtn.addEventListener('click', () => {
    startPlay();
  });

  exitBtn && exitBtn.addEventListener('click', () => {
    exitGame();
  });

  closeEditBtn && closeEditBtn.addEventListener('click', () => {
    editModal.classList.add('hidden');
  });

  cancelDeleteBtn && cancelDeleteBtn.addEventListener('click', () => {
    deleteModal.classList.add('hidden');
  });

  confirmDeleteBtn && confirmDeleteBtn.addEventListener('click', () => {
    if (currentGameId !== null) {
      savedGames = savedGames.filter(g => g.id !== currentGameId);
      saveGames(savedGames);
      renderSavedGames();
      deleteModal.classList.add('hidden');
      currentGameId = null;
    }
  });

  // Click outside context menu to close it
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.game-menu-btn') && !e.target.closest('.context-menu')) {
      contextMenu.classList.add('hidden');
    }
  });

  function addBlankPair(){
    pairArea.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'pair-row';
    row.innerHTML = `\n      <input class="card-input left-input" placeholder="Word / sentence / letter" />\n      <input class="card-input right-input" placeholder="Translation" />\n    `;
    pairArea.appendChild(row);
    document.getElementById('creator-actions').classList.remove('hidden');
    // Attach input listeners so we validate duplicates and enable/disable Finish
    const left = row.querySelector('.left-input');
    const right = row.querySelector('.right-input');
    const onInput = () => validateFinishButton();
    left.addEventListener('input', onInput);
    right.addEventListener('input', onInput);
    // When user presses Enter in either input, save this pair and open a fresh blank row
    const onKey = (e) => {
      if (e.key === 'Enter'){
        e.preventDefault();
        // attempt to add the current row pair without creating the full game
        const added = addCurrentRowPair(false);
        if (added) {
          // if added and we haven't reached MAX_PAIRS, present a new blank row
          if (currentPairs.length < MAX_PAIRS) addBlankPair();
        }
      }
    };
    left.addEventListener('keydown', onKey);
    right.addEventListener('keydown', onKey);
    validateFinishButton();
  }

  // Helper to add the current row's pair. If createGame===true, will call preparePlay()
  // Returns true when the pair was successfully added, false otherwise (validation failed)
  function addCurrentRowPair(createGame){
    const row = pairArea.querySelector('.pair-row');
    if (!row) return false;
    const leftInp = row.querySelector('.left-input');
    const rightInp = row.querySelector('.right-input');
    const left = leftInp.value.trim();
    const right = rightInp.value.trim();
    if (!left || !right) { alert('Please fill both fields'); return false; }

    // collect all values to detect duplicates
    const all = [];
    currentPairs.forEach(p => { all.push(p.left.trim().toLowerCase()); all.push(p.right.trim().toLowerCase()); });
    all.push(left.toLowerCase()); all.push(right.toLowerCase());
    const dupMap = {};
    all.forEach(v=>{ if(!v) return; dupMap[v] = (dupMap[v]||0)+1; });
    const hasDup = Object.values(dupMap).some(c=>c>1);
    if (hasDup){
      const setDup = new Set(Object.keys(dupMap).filter(k=>dupMap[k]>1));
      if (setDup.has(left.toLowerCase())) leftInp.classList.add('duplicate'); else leftInp.classList.remove('duplicate');
      if (setDup.has(right.toLowerCase())) rightInp.classList.add('duplicate'); else rightInp.classList.remove('duplicate');
      validateFinishButton();
      return false;
    }

    // OK - add the pair
    currentPairs.push({left, right});
    // remove current input row
    pairArea.removeChild(row);
    updatePairCount();

    if (createGame){
      // If instructed, create the game immediately (Finish was clicked)
      if (currentPairs.length >= 3) preparePlay();
    }
    return true;
  }

  function updatePairCount(){
    pairCount.textContent = currentPairs.length;
    if (currentPairs.length >= MAX_PAIRS) {
      document.getElementById('creator-actions').classList.add('hidden');
    }
    validateFinishButton();
  }

  function validateFinishButton(){
    const row = pairArea.querySelector('.pair-row');
    const creatorActions = document.getElementById('creator-actions');
    // Show the finish area only when there is an active input row
    if (creatorActions) {
      if (row) creatorActions.classList.remove('hidden'); else creatorActions.classList.add('hidden');
    }
    let rowFilled = false;
    let leftVal = '';
    let rightVal = '';
    if (row){
      const leftInp = row.querySelector('.left-input');
      const rightInp = row.querySelector('.right-input');
      leftVal = leftInp.value.trim();
      rightVal = rightInp.value.trim();
      rowFilled = !!(leftVal && rightVal);
    }
    // build values list to check duplicates across saved pairs and current row
    const vals = [];
    currentPairs.forEach(p=>{ vals.push(p.left.trim().toLowerCase()); vals.push(p.right.trim().toLowerCase()); });
    if (rowFilled){ vals.push(leftVal.toLowerCase()); vals.push(rightVal.toLowerCase()); }
    const counts = {};
    vals.forEach(v=>{ if (!v) return; counts[v] = (counts[v]||0)+1; });
    const hasDup = Object.values(counts).some(c=>c>1);

    // mark duplicate class on current inputs
    if (row){
      const leftInp = row.querySelector('.left-input');
      const rightInp = row.querySelector('.right-input');
      if (leftVal && counts[leftVal.toLowerCase()]>1) leftInp.classList.add('duplicate'); else leftInp.classList.remove('duplicate');
      if (rightVal && counts[rightVal.toLowerCase()]>1) rightInp.classList.add('duplicate'); else rightInp.classList.remove('duplicate');
    }

    const filledPairsCount = currentPairs.length + (rowFilled?1:0);
    if (filledPairsCount >= 3 && !hasDup){
      finishPairBtn && finishPairBtn.removeAttribute('disabled');
    } else {
      finishPairBtn && finishPairBtn.setAttribute('disabled','');
    }
  }

  function preparePlay(){
    // Save currentPairs as a new game automatically named 'Unamed game'
    const game = { name: 'Unamed game', pairs: currentPairs.slice(), id: Date.now() };
    savedGames.push(game);
    saveGames(savedGames);
    playingGameId = game.id;
    renderSavedGames();

    // Build play cards
    buildPlayCards(game.pairs);

    // Show play button
    document.getElementById('playBtn').classList.remove('hidden');
    document.getElementById('play-screen').classList.remove('hidden');
    document.getElementById('boardArea').classList.add('hidden');

    // Clear creator inputs area
    pairArea.innerHTML = '';
    currentPairs = [];
    // hide the finish/creator actions area when play starts
    const creatorActions = document.getElementById('creator-actions');
    if (creatorActions) creatorActions.classList.add('hidden');
    updatePairCount();
  }

  function buildPlayCards(pairs){
    // expand pairs to 50 cards (left and right) and shuffle
    playCards = [];
    pairs.forEach((p,idx)=>{
      playCards.push({id: idx+'-L', text: p.left, pairId: idx});
      playCards.push({id: idx+'-R', text: p.right, pairId: idx});
    });
    // shuffle
    playCards = shuffle(playCards);
  }

  function startPlay(){
    // show board
    document.getElementById('boardArea').classList.remove('hidden');
    document.getElementById('playBtn').classList.add('hidden');
    // build DOM
    boardArea.innerHTML = '';
    playCards.forEach((card,i)=>{
      const c = createCardElement(card);
      boardArea.appendChild(c);
    });
    // show play area
    creatorScreen.classList.add('hidden');
    playScreen.classList.remove('hidden');
    enableCardBehavior();
  }

  // Card behavior
  let revealed = [];
  let gameBusy = false;
  function enableCardBehavior(){
    revealed = [];
    gameBusy = false;
    message.textContent = '';
  }

  function createCardElement(card){
    const el = document.createElement('div');
    el.className = 'card';
    el.dataset.pairId = card.pairId;
    el.dataset.cardId = card.id;
    el.innerHTML = `
      <div class="card-face card-back">
        <div class="logo"></div>
      </div>
      <div class="card-face card-front">${escapeHtml(card.text)}</div>
    `;
    el.addEventListener('click', () => onCardClick(el, card));
    return el;
  }

  function onCardClick(el, card){
    if (gameBusy || el.classList.contains('matched') || el.classList.contains('flipped')) return;
    flipCard(el);
    revealed.push({el, card});
    if (revealed.length === 2){
      checkPair();
    }
  }

  function flipCard(el){
    el.classList.add('flipped');
  }
  function unflipCard(el){
    el.classList.remove('flipped');
  }

  function checkPair(){
    const a = revealed[0];
    const b = revealed[1];
    if (a.card.pairId === b.card.pairId){
      // match
      message.className = 'message pair';
      message.textContent = 'Pair!';
      a.el.classList.add('matched');
      b.el.classList.add('matched');
      // remove after 3s
      gameBusy = true;
      setTimeout(()=>{
        a.el.style.visibility = 'hidden';
        b.el.style.visibility = 'hidden';
        message.textContent = '';
        message.className = 'message';
        revealed = [];
        gameBusy = false;
        checkGameOver();
      },3000);
    } else {
      // mismatch - shake and glow red for 1 second
      a.el.classList.add('mismatch');
      b.el.classList.add('mismatch');
      gameBusy = true;
      setTimeout(()=>{
        unflipCard(a.el);
        unflipCard(b.el);
        a.el.classList.remove('mismatch');
        b.el.classList.remove('mismatch');
        revealed = [];
        gameBusy = false;
      },1000);
    }
  }

  function checkGameOver(){
    const remaining = boardArea.querySelectorAll('.card:not(.matched)');
    if (remaining.length === 0){
      // game over
      message.className = 'message';
      message.textContent = 'Game over!';
      setTimeout(()=>{
        // return to creator/main screen
        playScreen.classList.add('hidden');
        creatorScreen.classList.remove('hidden');
        message.textContent = '';
        // when returning, keep the saved game in the list
        // shuffle stored game cards again when player clicks it
        // clear any resume state for this finished game
        if (playingGameId) localStorage.removeItem('memoryResume_' + playingGameId);
        playingGameId = null;
      },1500);
    }
  }

  function exitGame(){
    // Exit should reset the current game's play state so it restarts fresh next time.
    if (playingGameId) {
      try { localStorage.removeItem('memoryResume_' + playingGameId); } catch(e) { /* ignore */ }
    }
    // Clear play UI and in-memory play state
    playScreen.classList.add('hidden');
    creatorScreen.classList.remove('hidden');
    message.textContent = '';
    boardArea.innerHTML = '';
    playCards = [];
    revealed = [];
    gameBusy = false;
    playingGameId = null;
  }

  // Saved games
  function renderSavedGames(){
    savedGamesList.innerHTML = '';
    savedGames.forEach(g=>{
      const wrapper = document.createElement('li');
      wrapper.className = 'game-item-wrapper';
      wrapper.innerHTML = `
        <span class="game-item">${escapeHtml(g.name)}</span>
        <button class="game-menu-btn">⋯</button>
      `;
      
      const gameItem = wrapper.querySelector('.game-item');
      const menuBtn = wrapper.querySelector('.game-menu-btn');
      
      gameItem.addEventListener('click', ()=>{
        // load into current builder and allow play directly
        playingGameId = g.id;
        // check for resume state
        const resumeKey = 'memoryResume_' + g.id;
        let resumed = null;
        try{ resumed = JSON.parse(localStorage.getItem(resumeKey)); }catch(e){ resumed = null; }
        if (resumed && Array.isArray(resumed.playCards) && resumed.playCards.length){
          // restore exact saved play state for this game
          playCards = resumed.playCards.slice();
          startPlay();
          // restore matched cards after DOM is rendered
          if (resumed.matchedIds && resumed.matchedIds.length){
            setTimeout(()=>{
              resumed.matchedIds.forEach(id=>{
                const el = boardArea.querySelector(`.card[data-card-id="${id}"]`);
                if (el){ el.classList.add('matched'); el.style.visibility = 'hidden'; }
              });
            },50);
          }
        } else {
          // no resume state: build fresh deck and start play (no leftover hidden cards)
          playCards = [];
          buildPlayCards(g.pairs);
          startPlay();
        }
      });

      menuBtn.addEventListener('click', (e)=>{
        e.stopPropagation();
        currentGameId = g.id;
        // position context menu near button
        const rect = menuBtn.getBoundingClientRect();
        contextMenu.style.position = 'fixed';
        contextMenu.style.left = (rect.left - 150) + 'px';
        contextMenu.style.top = (rect.top + 20) + 'px';
        contextMenu.classList.remove('hidden');
      });

      savedGamesList.appendChild(wrapper);
    });

    // attach context menu item handlers
    document.querySelectorAll('.menu-item').forEach(item=>{
      item.addEventListener('click', ()=>{
        const action = item.dataset.action;
        contextMenu.classList.add('hidden');
        
        if (action === 'rename') {
          handleRename(currentGameId);
        } else if (action === 'edit') {
          handleEdit(currentGameId);
        } else if (action === 'delete') {
          deleteModal.classList.remove('hidden');
        }
      });
    });
  }

  function saveGames(list){
    localStorage.setItem('memoryGames', JSON.stringify(list));
  }
  function loadGames(){
    try{const x = JSON.parse(localStorage.getItem('memoryGames')||'[]');return x;}catch(e){return []}
  }

  // Handle rename
  function handleRename(gameId){
    const game = savedGames.find(g => g.id === gameId);
    if (!game) return;
    const newName = prompt('Enter new game name:', game.name);
    if (newName && newName.trim()) {
      game.name = newName.trim();
      saveGames(savedGames);
      renderSavedGames();
    }
  }

  // Handle edit
  function handleEdit(gameId){
    const game = savedGames.find(g => g.id === gameId);
    if (!game) return;
    
    const editList = document.getElementById('editPairsList');
    editList.innerHTML = '';
    game.pairs.forEach((p, idx)=>{
      const row = document.createElement('div');
      row.className = 'edit-pair-row';
      row.innerHTML = `
        <input type="text" value="${escapeHtml(p.left)}" data-pair="${idx}" data-side="left" />
        <input type="text" value="${escapeHtml(p.right)}" data-pair="${idx}" data-side="right" />
        <button data-pair="${idx}" class="btn-save-pair">Save</button>
      `;
      editList.appendChild(row);
      
      const saveBtn = row.querySelector('.btn-save-pair');
      const leftInp = row.querySelector('[data-side="left"]');
      const rightInp = row.querySelector('[data-side="right"]');
      
      saveBtn.addEventListener('click', ()=>{
        const newLeft = leftInp.value.trim();
        const newRight = rightInp.value.trim();
        if (!newLeft || !newRight) return alert('Both fields required');
        game.pairs[idx] = { left: newLeft, right: newRight };
        saveGames(savedGames);
        alert('Pair updated!');
      });
    });
    editModal.classList.remove('hidden');
  }

  // utilities
  function shuffle(arr){
    for (let i = arr.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [arr[i],arr[j]] = [arr[j],arr[i]];
    }
    return arr;
  }
  function escapeHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

})();

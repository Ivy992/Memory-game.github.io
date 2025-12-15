(function(){
  // Insert a small tortoise that strolls around the page. Toggleable.
  if (document.getElementById('turtle-wrap')) return;
  const wrap = document.createElement('div');
  wrap.id = 'turtle-wrap';
  wrap.className = 'turtle-wrap';

  // controls
  const controls = document.createElement('div');
  controls.className = 'turtle-controls';
  const btn = document.createElement('button');
  btn.className = 'turtle-toggle';
  btn.textContent = '🐢';
  btn.title = 'Toggle tortoise';
  btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    const anim = wrap.querySelector('.turtle-anim');
    if (!anim) return;
    if (anim.style.display === 'none'){
      anim.style.display = '';
      btn.textContent = '🐢';
    } else {
      anim.style.display = 'none';
      btn.textContent = '🐌';
    }
  });
  controls.appendChild(btn);
  wrap.appendChild(controls);

  // animated turtle container
  const anim = document.createElement('div');
  anim.className = 'turtle-anim';
  anim.innerHTML = `
    <div class="turtle" aria-hidden="true">
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img">
        <g fill="none" fill-rule="evenodd">
          <rect width="64" height="64" rx="8" fill="none" />
          <ellipse cx="34" cy="36" rx="16" ry="10" fill="#6f4f37" />
          <path d="M18 38c-1-6 6-12 16-12s18 6 17 12c-2 9-14 14-17 14-3 0-15-5-16-14z" fill="#8f6b4c" />
          <circle cx="28" cy="32" r="2" fill="#fff" />
          <circle cx="40" cy="32" r="2" fill="#fff" />
          <path d="M26 28c2-4 10-6 14-4" stroke="#3e2a20" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M12 36c2-6 10-10 16-10" stroke="#3e2a20" stroke-width="1.5" stroke-linecap="round"/>
        </g>
      </svg>
    </div>
  `;
  wrap.appendChild(anim);

  // floating name label (inside animation container so it moves with the turtle)
  const nameLabel = document.createElement('div');
  nameLabel.className = 'turtle-name';
  nameLabel.style.display = 'none';
  anim.appendChild(nameLabel);

  // middle-left name input panel
  const namePanel = document.createElement('div');
  namePanel.id = 'name-panel';
  namePanel.innerHTML = `<label for="playerNameInput">Insert Your Name</label><input id="playerNameInput" placeholder="Insert Your Name" autocomplete="name" />`;
  document.body.appendChild(namePanel);

  const nameInput = namePanel.querySelector('#playerNameInput');
  nameInput.addEventListener('keydown', (ev)=>{
    if (ev.key === 'Enter'){
      const val = nameInput.value.trim();
      window.turtle.setName(val);
      nameInput.blur();
    }
  });

  document.body.appendChild(wrap);

  // expose a simple API including name support
  window.turtle = {
    show(){ anim.style.display = ''; },
    hide(){ anim.style.display = 'none'; },
    toggle(){ if(anim.style.display==='none') this.show(); else this.hide(); },
    setName(name){
      if (!name) { nameLabel.style.display = 'none'; nameLabel.textContent = ''; return; }
      nameLabel.textContent = name;
      nameLabel.style.display = '';
    },
    getName(){ return nameLabel.textContent || ''; }
  };
})();

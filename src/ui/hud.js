export class HUD {
  constructor() {
    this.hotbarEl = document.getElementById('hotbar');
    this.messageEl = document.getElementById('message');
    this.promptEl = document.getElementById('prompt');
    this.messageTimer = null;
  }

  prompt(text) {
    if (text) {
      this.promptEl.innerHTML = text;
      this.promptEl.classList.add('visible');
    } else {
      this.promptEl.classList.remove('visible');
    }
  }

  setHotbar(names, selected) {
    this.hotbarEl.innerHTML = '';
    names.forEach((name, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot' + (i === selected ? ' selected' : '');
      slot.innerHTML = `<span class="key">${i + 1}</span><span class="name">${name}</span>`;
      this.hotbarEl.appendChild(slot);
    });
  }

  message(text) {
    this.messageEl.textContent = text;
    this.messageEl.classList.add('visible');
    clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => this.messageEl.classList.remove('visible'), 2500);
  }
}

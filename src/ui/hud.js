export class HUD {
  constructor() {
    this.hotbarEl = document.getElementById('hotbar');
    this.messageEl = document.getElementById('message');
    this.messageTimer = null;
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

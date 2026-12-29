// Wspólne dodatki dla stron z folderu generatory/:
// podpisy suwaków dla czytników ekranu, przyciski − / +, wskazówki po pobraniu pliku.
(function () {
  function labelFor(input) {
    // Podpis stoi w najbliższym wierszu .card-row przed kontrolką
    let el = input.closest('.switch') || input;
    while ((el = el.previousElementSibling)) {
      if (el.matches('.card-row')) return el.querySelector('span').textContent.trim();
    }
    return '';
  }

  function step(input, dir) {
    const before = input.value;
    if (dir > 0) input.stepUp(); else input.stepDown();
    if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function button(sign, name, input, dir) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = sign;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => step(input, dir));
    return b;
  }

  function enhance(root) {
    root.querySelectorAll('input, select').forEach((input) => {
      if (input.dataset.ready) return;
      input.dataset.ready = '1';
      const label = labelFor(input);
      if (label) input.setAttribute('aria-label', label);
      if (input.type !== 'range') return;
      const box = document.createElement('div');
      box.className = 'stepper';
      box.style.cssText = input.style.cssText;
      input.replaceWith(box);
      box.append(button('−', 'Zmniejsz: ' + label, input, -1), input, button('+', 'Zwiększ: ' + label, input, 1));
    });
  }

  const sidebar = document.querySelector('.sidebar');
  enhance(sidebar);
  // Grupy otworów i punkty profilu są dorysowywane w trakcie pracy
  new MutationObserver(() => enhance(sidebar)).observe(sidebar, { childList: true, subtree: true });

  const bar = sidebar.querySelector('.action-bar');
  bar.insertAdjacentHTML('beforebegin', `
    <section class="next-steps">
      <h2>Co dalej z plikiem?</h2>
      <ol>
        <li>Pobierz plik STL. Znajdziesz go w folderze Pobrane.</li>
        <li>Otwórz go w programie do drukarki, np. Bambu Studio.</li>
        <li>Potnij model na warstwy i wyślij do druku.</li>
      </ol>
    </section>`);
  const saved = document.createElement('p');
  saved.className = 'saved';
  saved.setAttribute('role', 'status');
  bar.append(saved);
  bar.querySelector('.export-btn').addEventListener('click', () => {
    saved.textContent = 'Plik zapisany. Szukaj go w folderze Pobrane.';
  });
})();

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

  const print = window.PRINT;
  const bar = sidebar.querySelector('.action-bar');
  bar.insertAdjacentHTML('beforebegin', `
    <section class="next-steps">
      <h2>Żeby wydruk był mocny</h2>
      <p>Plik STL to tylko kształt. Ściany i wypełnienie ustawia program do drukarki, dlatego wpisz w nim:</p>
      <ul>
        <li><b>${print.walls} ścian</b> (Wall loops). ${print.why}</li>
        <li><b>${print.infill}% wypełnienia</b>, wzór Gyroid.</li>
        <li><b>Nie obracaj modelu.</b> Jest już ułożony tak, żeby druk był mocny.</li>
        <li><b>PETG</b> do garażu, na słońce i pod stały ciężar. PLA wystarczy w chłodnym pomieszczeniu.</li>
      </ul>
      <p>Przycisk „Projekt Bambu Studio” pobiera plik 3MF, w którym ściany i wypełnienie są już wpisane. Jest przygotowany dla drukarki Bambu Lab A1. Filament wybierz samodzielnie.</p>
    </section>`);
  const saved = document.createElement('p');
  saved.className = 'saved';
  saved.setAttribute('role', 'status');
  bar.append(saved);

  // Każdy generator udostępnia window.getModel() → { triangles, name }
  document.getElementById('btn-stl').addEventListener('click', () => {
    const model = window.getModel();
    ModelFile.saveStl(model.triangles, model.name);
    saved.textContent = `Zapisano w folderze Pobrane. W programie ustaw ${print.walls} ścian i ${print.infill}% wypełnienia.`;
  });
  document.getElementById('btn-3mf').addEventListener('click', async () => {
    const model = window.getModel();
    try {
      await ModelFile.save3mf(model.triangles, model.name, print);
      saved.textContent = 'Zapisano w folderze Pobrane. Otwórz plik w Bambu Studio.';
    } catch (err) {
      saved.textContent = 'Nie udało się przygotować projektu. Pobierz plik STL.';
    }
  });
})();

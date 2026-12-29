# 3D Studio

Strona z projektami do druku 3D: https://kakalud.github.io/3DPrints/

| Miejsce | Co tam jest |
| --- | --- |
| `index.html` | strona główna z kartami projektów |
| `generatory/` | jeden plik na projekt: wieszak, płytka, rura, szyna, przekładnia |
| `podglad.html` | podgląd własnego pliku STL |
| `modele/` | gotowe pliki STL, które same pojawiają się w podglądzie |
| `assets/` | wspólny wygląd, obrazki i biblioteka three.js |
| `assets/zebatki.js` | obliczenia kół zębatych dla `generatory/przekladnia.html` |
| `404.html` | przekierowania ze starych adresów |

## Jak dodać projekt

1. Skopiuj `generatory/plytka.html` pod nową nazwą i zmień model oraz suwaki. Wygląd, przyciski − / +, podpisy i zapis plików dołączą się same. Strona musi mieć `window.getModel()`, które zwraca `{ triangles, name }`, oraz `window.PRINT` z zalecaną liczbą ścian i wypełnieniem.
2. Zapisz obrazek 960 × 540 w `assets/obrazy/`.
3. W `index.html` skopiuj jeden element `<li>` i zmień link, obrazek i opis.

Zmieniasz nazwę lub miejsce strony? Dopisz stary adres w `404.html`.

## Pliki do druku

- **STL** zawiera tylko kształt. Ściany i wypełnienie ustawia się w programie do drukarki.
- **3MF** („Projekt Bambu Studio”) zawiera też ustawienia druku. Bazą jest `assets/bambu-a1.json`, czyli profil drukarki Bambu Lab A1 z dyszą 0,4 mm.

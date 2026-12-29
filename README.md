# 3D Studio

Strona z projektami do druku 3D: https://kakalud.github.io/3DPrints/

| Miejsce | Co tam jest |
| --- | --- |
| `index.html` | strona główna z kartami projektów |
| `generatory/` | jeden plik na projekt: wieszak, płytka, rura, szyna |
| `podglad.html` | podgląd własnego pliku STL |
| `modele/` | gotowe pliki STL, które same pojawiają się w podglądzie |
| `assets/` | wspólny wygląd, obrazki i biblioteka three.js |
| `404.html` | przekierowania ze starych adresów |

## Jak dodać projekt

1. Skopiuj `generatory/plytka.html` pod nową nazwą i zmień model oraz suwaki. Wygląd, przyciski − / + i podpisy dla czytników ekranu dołączą się same.
2. Zapisz obrazek 960 × 540 w `assets/obrazy/`.
3. W `index.html` skopiuj jeden element `<li>` i zmień link, obrazek i opis.

Zmieniasz nazwę lub miejsce strony? Dopisz stary adres w `404.html`.

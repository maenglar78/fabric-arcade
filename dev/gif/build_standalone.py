"""Estrae un HTML giocabile standalone del Fabric Racing Game dal generatore
`create_racing_v4.py`, così da poterlo aprire in un browser (anche offline) e
catturarne il gameplay per una GIF.

Uso:
    python dev/gif/build_standalone.py
Output:
    dev/gif/racing-game.html
"""
from pathlib import Path
import re
import uuid

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "create_racing_v4.py"
OUT = ROOT / "dev" / "gif" / "racing-game.html"

text = SRC.read_text(encoding="utf-8")

# Il gioco HTML e' racchiuso in:  game_html = f"""  ...  """
m = re.search(r'game_html = f"""\n(.*?)\n"""', text, re.DOTALL)
if not m:
    raise SystemExit("Impossibile individuare il blocco game_html nel generatore.")

html = m.group(1)

# Sostituisci i placeholder della f-string (parentesi singole) PRIMA di
# collassare le doppie parentesi.
html = html.replace("{session_id}", str(uuid.uuid4()))
html = html.replace("{PLAYER_NAME}", "Player1")

# Collassa le doppie parentesi dell'f-string in parentesi singole reali.
html = html.replace("{{", "{").replace("}}", "}")

# --- Autopilot SOLO per la cattura della GIF -----------------------------
# Sfrutta il fatto che piu' <script> classici condividono lo stesso scope
# lessicale globale: puo' leggere car/stars/bugs/distance/keys/startGame.
AUTOPILOT = """
<script>
// Autopilot demo (usato solo per registrare la GIF)
window.startAutoplay = function () {
  if (typeof startGame === 'function') startGame();
  setInterval(function () {
    // Se compare l'overlay di fine livello, passa subito al successivo
    var info = document.getElementById('level-info');
    if (info && info.style.display === 'block') {
      if (typeof continueGame === 'function') continueGame();
      return;
    }
    if (typeof car === 'undefined' || !gameRunning) return;
    car.speed = 1.3; // velocita' dimezzata: rallentamento fluido per la GIF
    // Stella piu' vicina davanti all'auto
    var best = null, bestD = 1e9;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (s.collected) continue;
      var sy = s.y + distance;
      if (sy > car.y) continue;         // gia' superata
      var d = car.y - sy;
      if (d < bestD) { bestD = d; best = s; }
    }
    var targetX = best ? best.x : (W / 2);
    // Schiva un bug se e' subito davanti e allineato
    for (var j = 0; j < bugs.length; j++) {
      var b = bugs[j];
      if (b.hit) continue;
      var by = b.y + distance;
      if (by < car.y && (car.y - by) < 110 && Math.abs(b.x - car.x) < 46) {
        targetX = car.x + (b.x > car.x ? -75 : 75);
      }
    }
    keys['ArrowLeft'] = targetX < car.x - 6;
    keys['ArrowRight'] = targetX > car.x + 6;
  }, 16);
};
</script>
"""

html = html.replace("</body>", AUTOPILOT + "\n</body>")

OUT.write_text(html, encoding="utf-8")
print(f"OK -> {OUT}  ({len(html)} caratteri)")

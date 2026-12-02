"""Package the validated English app; no npm tree or deployment state is shipped."""

from __future__ import annotations

import hashlib
import io
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / "catalog" / "blackout-milano"
DIST = GAME / "app" / "packages" / "frontend" / "dist"
RELEASE = GAME / "release"


def build_release() -> None:
    if not (DIST / "index.html").is_file():
        raise RuntimeError("Build and validate the English app before packaging it.")
    if (DIST / "rayfin.config.json").exists():
        raise RuntimeError(
            "The distributable app must not contain deployment-specific configuration.",
        )
    RELEASE.mkdir(exist_ok=True)
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(DIST.rglob("*")):
            if not path.is_file():
                continue
            name = path.relative_to(DIST).as_posix()
            if path.suffix in {".js", ".json", ".html"}:
                text = path.read_text(encoding="utf-8")
                for forbidden in (
                    "6508c9c6-ca81-4809-b43d-3ac39a9917b7",
                    "80596e04-fcac-4983-a809-d961a3b45c4c",
                    "Backup Evidence-Led",
                    "139740079",
                ):
                    if forbidden in text:
                        raise RuntimeError(f"Development/workshop reference in {name}: {forbidden}")
            entry = zipfile.ZipInfo(name, date_time=(2020, 1, 1, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, path.read_bytes())
    (RELEASE / "app.zip").write_bytes(output.getvalue())
    evidence = RELEASE / "evidence.json"
    evidence.write_bytes(evidence.read_text(encoding="utf-8").encode("utf-8"))
    sdk = json.loads(
        (GAME / "app" / "node_modules" / "@microsoft" / "rayfin-cli" / "package.json")
        .read_text(encoding="utf-8"),
    )
    metadata = {
        "version": "1.0.0",
        "sdk_version": sdk["version"],
        "sha256": {
            name: hashlib.sha256((RELEASE / name).read_bytes()).hexdigest()
            for name in ("app.zip", "evidence.json")
        },
    }
    (RELEASE / "bundle.json").write_bytes(
        (json.dumps(metadata, indent=2) + "\n").encode("utf-8"),
    )
    print(f"Packaged Golden 500: {(RELEASE / 'app.zip').stat().st_size:,} bytes")


if __name__ == "__main__":
    build_release()

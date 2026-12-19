"""Safely extract a Sketchfab archive and report usable textured glTF/GLB models."""
import json
import pathlib
import sys
import zipfile


def main():
    archive = pathlib.Path(sys.argv[1]).resolve()
    target = pathlib.Path(sys.argv[2]).resolve()
    target.mkdir(parents=True, exist_ok=True)
    total = 0
    with zipfile.ZipFile(archive) as bundle:
        for info in bundle.infolist():
            rel = pathlib.PurePosixPath(info.filename)
            if rel.is_absolute() or ".." in rel.parts or "\\" in info.filename or (info.external_attr >> 16) & 0o170000 == 0o120000:
                raise ValueError(f"Unsafe archive member: {info.filename}")
            total += info.file_size
            if total > 1_500_000_000:
                raise ValueError("Sketchfab archive exceeds 1.5 GB extraction limit")
            dest = (target / pathlib.Path(*rel.parts)).resolve()
            if target not in dest.parents and dest != target:
                raise ValueError(f"Archive path escaped extraction root: {info.filename}")
            if info.is_dir():
                dest.mkdir(parents=True, exist_ok=True)
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            with bundle.open(info) as src, dest.open("wb") as out:
                while True:
                    chunk = src.read(1024 * 1024)
                    if not chunk:
                        break
                    out.write(chunk)

    candidates = []
    for model in list(target.rglob("*.glb")) + list(target.rglob("*.gltf")):
        if model.suffix.lower() == ".glb":
            if model.stat().st_size < 1024 or model.read_bytes()[:4] != b"glTF":
                continue
        else:
            try:
                doc = json.loads(model.read_text(encoding="utf-8"))
                refs = [x.get("uri") for x in doc.get("buffers", []) + doc.get("images", []) if x.get("uri") and not x["uri"].startswith("data:")]
                if any(not (model.parent / ref).resolve().is_file() for ref in refs):
                    continue
            except (OSError, json.JSONDecodeError):
                continue
        candidates.append(str(model.relative_to(target)))
    if not candidates:
        raise ValueError("Archive contains no valid GLB/glTF with all referenced dependencies")
    print(json.dumps({"models": candidates, "bytesExtracted": total}))


if __name__ == "__main__":
    main()

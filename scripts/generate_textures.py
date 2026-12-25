#!/usr/bin/env python3
"""Regenerate the bundled textures in public/assets.

The generated files are committed, so you only need this to change them.
Requirements: Python 3.10+, numpy, scipy, numba, Pillow.

    python3 scripts/generate_textures.py            # everything
    python3 scripts/generate_textures.py earth      # earth | rocky | giants | thumbs
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from texturegen import earth, giants, rocky, thumbs  # noqa: E402

STEPS = {"earth": earth.build, "rocky": rocky.build, "giants": giants.build, "thumbs": thumbs.build}


def main(argv):
    targets = argv or list(STEPS)
    unknown = [t for t in targets if t not in STEPS]
    if unknown:
        sys.exit(f"Unknown target(s): {', '.join(unknown)}. Choose from: {', '.join(STEPS)}")
    for target in targets:
        print(f"Generating {target}...", flush=True)
        STEPS[target]()
    print("Done.")


if __name__ == "__main__":
    main(sys.argv[1:])

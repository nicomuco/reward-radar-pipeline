"""Pure-ASCII launcher wrapper for ego-browser Shorts auto-uploader.

Encodes the Korean workspace path as a percent-encoded file:// URI so that
run-reward-radar-upload.bat remains 100% pure ASCII + CRLF.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

EGO_EXE = Path(r"C:\Users\koko2021\.local\share\ego\active_version_dir\ego-browser.exe")


def main() -> int:
    if not EGO_EXE.exists():
        print(f"[ERROR] ego-browser.exe not found: {EGO_EXE}", file=sys.stderr)
        return 1

    script_path = Path(__file__).resolve().parent / "auto_upload_shorts.mjs"
    if not script_path.exists():
        print(f"[ERROR] Upload script not found: {script_path}", file=sys.stderr)
        return 1

    script_uri = script_path.as_uri()
    cmd = [str(EGO_EXE), "nodejs", "-e", f"await import('{script_uri}')"]
    proc = subprocess.run(cmd)
    return proc.returncode


if __name__ == "__main__":
    raise SystemExit(main())

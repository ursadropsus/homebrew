"""Builds the sound helper (helper.cs) when needed, with the compiler that is part of Windows, and starts it out of sight.
Nothing to install; it ends by itself after the studio's server is gone. .venv\\Scripts\\python tools\\sound\\start.py"""
import socket
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE, PROGRAM = HERE / "helper.cs", HERE / "bin" / "helper.exe"
COMPILER = Path(r"C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe")
PORT, SERVER = 8421, 8420


def running():
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", PORT)) == 0


def build():
    """The program, made anew when its source has changed. None = this computer can't"""
    if PROGRAM.exists() and PROGRAM.stat().st_mtime >= SOURCE.stat().st_mtime:
        return PROGRAM
    if not COMPILER.exists():
        return None
    PROGRAM.parent.mkdir(exist_ok=True)
    made = subprocess.run([str(COMPILER), "-nologo", "-unsafe", "-optimize+", "-platform:x64", "-target:winexe", f"-out:{PROGRAM}", str(SOURCE)],
                          capture_output=True, text=True, creationflags=subprocess.CREATE_NO_WINDOW)
    if made.returncode:
        print("The sound helper could not be built:\n" + made.stdout)
        return None
    return PROGRAM


def start():
    if sys.platform != "win32":
        return False
    if running():
        return True
    program = build()
    if not program:
        return False
    subprocess.Popen([str(program), str(PORT), str(SERVER)], creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP, close_fds=True)
    return True


if __name__ == "__main__":
    print("sound helper:", "on" if start() else "not on this computer")

"""Builds the sound helper (helper.cs) when needed, with the compiler that is part of Windows, and starts it out of sight.
Nothing to install; it ends by itself after the studio's server is gone. .venv\\Scripts\\python tools\\sound\\start.py"""
import socket
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE, PROGRAM = HERE / "helper.cs", HERE / "bin" / "helper.exe"
BLOCKED = HERE / "bin" / "blocked.txt"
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


def start(asked=False):
    """asked = somebody wants it now; else a program that Windows has blocked is left alone, or it would say so at every start"""
    if sys.platform != "win32":
        return False
    if running():
        return True
    program = build()
    if not program:
        return False
    if BLOCKED.exists() and BLOCKED.stat().st_mtime >= program.stat().st_mtime and not asked:
        return False
    try:
        launch(program)
    except OSError as e:
        if e.winerror != 4551:               # 4551 = a rule of Windows (Smart App Control) doesn't let it run: it is home-made, so nobody has signed it
            raise
        BLOCKED.write_text("Windows (Smart App Control) did not let helper.exe run. Delete this file to have it tried again at the next start.\n")
        print("Windows blocks the sound helper (Smart App Control). The studio works without it, through the browser.")
        return False
    BLOCKED.unlink(missing_ok=True)
    return True


def launch(program):
    subprocess.Popen([str(program), str(PORT), str(SERVER)], creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP, close_fds=True)


if __name__ == "__main__":
    print("sound helper:", "on" if start(asked=True) else "not on this computer")

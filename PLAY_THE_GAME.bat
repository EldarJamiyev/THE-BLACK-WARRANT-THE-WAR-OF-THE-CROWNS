@echo off
setlocal
title The Black Warrant: The War of the Crowns - Pure-2D Launcher
cd /d "%~dp0"

set "NODE_EXE="
where node >nul 2>nul
if %errorlevel%==0 set "NODE_EXE=node"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"

if not exist ".env" if exist ".env.example" (
  copy /Y ".env.example" ".env" >nul
  echo [Setup] Created .env from .env.example. Configure keys in AI Settings inside the game.
)

if defined NODE_EXE goto :start_node

echo [!] Node.js 20+ was not found on PATH. Checking Python fallback server...
where py >nul 2>nul
if %errorlevel%==0 goto :start_py
where python >nul 2>nul
if %errorlevel%==0 goto :start_python

echo.
echo [ERROR] Node.js 20+ or Python 3 is required to serve the game ES6 modules cleanly.
echo Please download Node.js 20+ LTS from https://nodejs.org/ and run PLAY_THE_GAME.bat again.
echo.
pause
exit /b 1

:start_py
echo Starting static Pure-2D offline server via Python at http://localhost:3000/game.html ...
start "" "http://localhost:3000/game.html"
py -3 -m http.server 3000
goto :check_exit

:start_python
echo Starting static Pure-2D offline server via Python at http://localhost:3000/game.html ...
start "" "http://localhost:3000/game.html"
python -m http.server 3000
goto :check_exit

:start_node
echo ====================================================================
echo  THE BLACK WARRANT: THE WAR OF THE CROWNS - Pure-2D
echo ====================================================================
echo Starting local server and opening browser automatically...
echo Keep this window open while playing. Press Ctrl+C to stop.
echo.
"%NODE_EXE%" server.mjs --open

:check_exit
if errorlevel 1 (
  echo.
  echo [ERROR] Game server exited with code %errorlevel%.
  pause
  exit /b %errorlevel%
)
endlocal

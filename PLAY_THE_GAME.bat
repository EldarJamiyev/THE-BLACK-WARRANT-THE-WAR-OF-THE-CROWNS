@echo off
title The Black Warrant: The War of the Crowns (Pure-2D)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js 18+ is required to run the local server.
  echo Opening static offline build in your browser instead...
  start "" "%~dp0game.html"
  exit /b 0
)

if not exist ".env" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env" >nul
    echo Created .env from .env.example (optional: open AI Settings inside the game).
  )
)

echo Starting The Black Warrant local server at http://localhost:3000/game.html ...
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000/game.html"
node server.mjs

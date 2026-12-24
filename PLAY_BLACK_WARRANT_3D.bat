@echo off
setlocal
set "GODOT_EXE=C:\Users\eldar\Downloads\Godot_v4.8\Godot_v4.8-stable_win64.exe"
if not exist "%GODOT_EXE%" set "GODOT_EXE=C:\Users\eldar\Downloads\Godot_v4.8-stable_win64.exe"
if not exist "%GODOT_EXE%" (
  echo Could not locate Godot_v4.8-stable_win64.exe in Downloads.
  pause
  exit /b 1
)
echo Launching The Black Warrant: The War of the Crowns (Native Godot 4.8 Vulkan 3D)...
start "" "%GODOT_EXE%" --path "%~dp0black_warrant_godot"
endlocal

@echo off
setlocal
cd /d "%~dp0"

if not exist "black_warrant_godot\data\characters.json" (
  echo Exporting canonical Vault data for Godot 4.8...
  node scripts\export-godot-vault.mjs
)

if not exist "black_warrant_godot\assets_3d\blackthorne-keep.glb" (
  echo Preparing Vulkan-native 3D models from 8K Blender assets...
  node scripts\prepare-godot-3d-assets.mjs
)

set "GODOT_EXE=C:\Users\eldar\Downloads\Godot_v4.8\Godot_v4.8-stable_win64.exe"
if not exist "%GODOT_EXE%" set "GODOT_EXE=%USERPROFILE%\Downloads\Godot_v4.8\Godot_v4.8-stable_win64.exe"
if not exist "%GODOT_EXE%" set "GODOT_EXE=%USERPROFILE%\Downloads\Godot_v4.8-stable_win64.exe"
if not exist "%GODOT_EXE%" (
  echo Could not locate Godot_v4.8-stable_win64.exe in Downloads.
  echo Please install Godot 4.8 or place it in "%USERPROFILE%\Downloads\Godot_v4.8\".
  pause
  exit /b 1
)

echo Launching The Black Warrant: The War of the Crowns (Native Godot 4.8 Vulkan Forward+ 3D)...
start "" "%GODOT_EXE%" --path "%~dp0black_warrant_godot"
endlocal

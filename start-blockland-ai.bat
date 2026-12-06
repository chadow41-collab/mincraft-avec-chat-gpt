@echo off
cd /d "%~dp0"
echo.
echo BLOCKLAND - PILOTE GPT-6
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js n'est pas installe. Installe Node.js 20 ou plus recent.
  echo https://nodejs.org/
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Le fichier .env vient d'etre cree.
  echo Ouvre .env dans le Bloc-notes et remplace la valeur OPENAI_API_KEY.
  echo Enregistre, puis relance ce fichier .bat.
  notepad ".env"
  pause
  exit /b 0
)

node server.mjs
pause

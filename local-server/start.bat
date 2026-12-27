@echo off
chcp 65001 >nul
cd /d "%~dp0"
title AI라는 날개 - 로컬 서버
set PYTHONUTF8=1
if not exist ".venv\Scripts\python.exe" (
  echo.
  echo  [안내] 아직 설치되지 않았어요. install.bat을 먼저 실행해 주세요.
  echo.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" -m server
echo.
echo  서버가 꺼졌어요. 위에 오류가 있으면 확인해 주세요.
pause

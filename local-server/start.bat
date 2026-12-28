@echo off
chcp 65001 >nul
cd /d "%~dp0"
title AI라는 날개 - 로컬 서버
set PYTHONUTF8=1
if not exist "server\install.py" goto notunzipped
if exist ".venv\installed.txt" goto run
call install.bat auto
title AI라는 날개 - 로컬 서버
rem 대화 AI만 빠졌다면 듣기와 목소리로 먼저 켠다.
if not exist ".venv\installed.txt" exit /b 1

:run
".venv\Scripts\python.exe" -m server
echo.
echo  서버가 꺼졌어요. 위에 오류가 있으면 확인해 주세요.
pause
exit /b 0

:notunzipped
echo.
echo  [안내] 압축을 먼저 풀어 주세요.
echo   받은 zip 파일을 마우스 오른쪽 버튼으로 누르고 "압축 풀기"를 고른 뒤, 풀린 폴더 안의 start.bat을 실행하세요.
echo.
pause
exit /b 1

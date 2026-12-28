@echo off
chcp 65001 >nul
cd /d "%~dp0"
title AI라는 날개 - 설치
set PYTHONUTF8=1
if not exist "server\install.py" goto notunzipped
echo.
echo  AI라는 날개 로컬 AI를 설치합니다.
echo.
echo   - 없는 것만 골라 자동으로 설치해요: Python 3.11, Ollama, 듣기·대화·목소리 AI
echo   - 디스크에 15GB쯤 여유가 있어야 하고, 인터넷 속도에 따라 오래 걸릴 수 있어요.
echo   - 모두 무료예요. 계속하면 각 프로그램의 이용 약관에 동의하게 돼요.
echo.
echo  계속하려면 아무 키나 누르세요. 그만두려면 창을 닫으세요.
pause >nul

echo.
echo  [1/4] Python을 확인해요.
call :findpython
if defined PY goto install
echo  Python이 없어서 설치해요.
winget install -e --id Python.Python.3.11 --scope user --accept-package-agreements --accept-source-agreements
call :findpython
if defined PY goto install
echo.
echo  [안내] Python을 자동으로 설치하지 못했어요.
echo   1. https://www.python.org/downloads/release/python-3119/ 아래쪽에서
echo      Windows installer (64-bit)를 받아 실행하세요.
echo   2. 설치 첫 화면에서 "Add python.exe to PATH"를 꼭 체크하세요.
echo   3. 설치한 뒤 start.bat을 다시 실행하세요.
echo.
pause
exit /b 1

:install
%PY% -m server.install
set "RESULT=%errorlevel%"
echo.
if "%RESULT%"=="0" if not "%~1"=="auto" echo  이제 start.bat을 더블클릭하세요.
if "%RESULT%"=="0" if "%~1"=="auto" exit /b 0
pause
exit /b %RESULT%

:findpython
set "PY="
py -3.11 -c "" >nul 2>&1
if not errorlevel 1 set "PY=py -3.11"
if defined PY exit /b 0
py -3.12 -c "" >nul 2>&1
if not errorlevel 1 set "PY=py -3.12"
if defined PY exit /b 0
python -c "import sys; sys.exit(0 if sys.version_info[:2] in ((3,11),(3,12)) else 1)" >nul 2>&1
if not errorlevel 1 set "PY=python"
if defined PY exit /b 0
if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set PY="%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
exit /b 0

:notunzipped
echo.
echo  [안내] 압축을 먼저 풀어 주세요.
echo   받은 zip 파일을 마우스 오른쪽 버튼으로 누르고 "압축 풀기"를 고른 뒤, 풀린 폴더 안의 start.bat을 실행하세요.
echo.
pause
exit /b 1

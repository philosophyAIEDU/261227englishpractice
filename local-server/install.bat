@echo off
chcp 65001 >nul
cd /d "%~dp0"
title AI라는 날개 - 설치
echo.
echo  [1/3] Python 3.11을 찾고 있어요...
set "PY="
py -3.11 --version >nul 2>&1 && set "PY=py -3.11"
if not defined PY (
  python -c "import sys; sys.exit(0 if sys.version_info[:2] in ((3,11),(3,12)) else 1)" >nul 2>&1 && set "PY=python"
)
if not defined PY goto :nopython
%PY% --version

echo.
echo  [2/3] 필요한 프로그램을 설치하고 있어요. 용량이 커서 시간이 걸려요. 창을 닫지 마세요.
if not exist ".venv\Scripts\python.exe" %PY% -m venv .venv
if errorlevel 1 goto :failed
".venv\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 goto :failed
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :failed

echo.
echo  [3/3] Ollama를 확인하고 있어요...
where ollama >nul 2>&1
if errorlevel 1 goto :noollama
ollama list 2>nul | findstr /i /c:"qwen3.5:4b" >nul
if errorlevel 1 goto :nomodel
echo.
echo  설치가 끝났어요! 이제 start.bat을 더블클릭하세요.
echo.
pause
exit /b 0

:nopython
echo.
echo  [안내] Python 3.11을 찾지 못했어요.
echo   1. https://www.python.org/downloads/windows/ 에서 Python 3.11을 받아 주세요.
echo   2. 설치 첫 화면에서 "Add python.exe to PATH"를 꼭 체크하세요.
echo   3. 설치한 뒤 이 파일을 다시 실행하세요.
echo.
pause
exit /b 1

:noollama
echo.
echo  [안내] 음성 기능 설치는 끝났어요. AI와 대화하려면 Ollama가 필요해요.
echo   1. https://ollama.com/download 에서 설치하세요.
echo   2. 새 명령 프롬프트 창에 다음을 입력하세요:  ollama pull qwen3.5:4b
echo   3. start.bat을 더블클릭하세요.
echo.
pause
exit /b 0

:nomodel
echo.
echo  [안내] Ollama는 있는데 대화 모델이 아직 없어요.
echo   명령 프롬프트에 다음을 입력하세요:  ollama pull qwen3.5:4b
echo   끝나면 start.bat을 더블클릭하세요.
echo.
pause
exit /b 0

:failed
echo.
echo  [오류] 설치하다가 멈췄어요. 인터넷 연결과 디스크 공간을 확인하고 다시 실행해 주세요.
echo   계속 안 되면 이 창의 마지막 줄들을 사진으로 남겨 두세요.
echo.
pause
exit /b 1

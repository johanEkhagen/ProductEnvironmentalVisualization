@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  echo Forsta korningen: installerar bildverktyg...
  python -m venv .venv || goto fel
)
.venv\Scripts\python -c "import PIL, imageio_ffmpeg" 2>nul || .venv\Scripts\python -m pip install -q pillow imageio-ffmpeg || goto fel
.venv\Scripts\python convert.py || goto fel
if "%1"=="" pause
exit /b 0
:fel
echo Nagot gick fel, se meddelandet ovan.
if "%1"=="" pause
exit /b 1

@echo off
cd /d "%~dp0"
echo BetOnWin: http://127.0.0.1:8780
echo Cierra esta ventana para detener el servidor.
start "" cmd /c "timeout /t 1 /nobreak >nul & start http://127.0.0.1:8780"
python server.py || py -3 server.py
if errorlevel 1 pause

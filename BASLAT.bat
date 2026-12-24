@echo off
cd /d "%~dp0"
echo StudyScout sunucusu basliyor. Bu pencereyi test bitene kadar kapatma.
start "" cmd /c "timeout /t 3 >nul & start http://localhost:5500/girissayfasi.html"
python -m http.server 5500 || py -m http.server 5500
pause

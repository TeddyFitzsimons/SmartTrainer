@echo off
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
where npm >nul 2>&1 || goto missing
call npm install || goto error
call npm run setup || goto error
call npm run dev -- --open
exit /b
:missing
echo Install Node.js 22 LTS from https://nodejs.org/ and try again.
goto error
:error
pause
exit /b 1

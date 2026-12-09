@echo off
rem Real-Life MMO launcher (Windows).
rem Loads .env (if present), applies defaults, checks Node.js and starts the server.
setlocal EnableExtensions
cd /d "%~dp0"

rem --- Node.js check ----------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
	echo Error: Node.js was not found. Install Node.js 22.17 or newer from https://nodejs.org/
	pause
	exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&b>=17)?0:1)"
if errorlevel 1 (
	for /f "delims=" %%v in ('node -v') do echo Error: Node.js 22.17 or newer is required ^(found %%v^).
	echo Download the current LTS from https://nodejs.org/
	pause
	exit /b 1
)

rem --- .env -------------------------------------------------------------------
rem KEY=VALUE lines; lines starting with # are ignored. Variables already set in
rem the environment win over .env.
if exist ".env" (
	for /f "usebackq eol=# tokens=1,* delims==" %%a in (".env") do (
		if not defined %%a set "%%a=%%~b"
	)
)

rem --- defaults ---------------------------------------------------------------
if not defined PORT set "PORT=3000"
if not defined HOST set "HOST=0.0.0.0"
if not defined DATA_DIR set "DATA_DIR=data"
if not defined NODE_ENV set "NODE_ENV=production"
if not defined MAX_UPLOAD_MB set "MAX_UPLOAD_MB=10"
if not defined BODY_SIZE_LIMIT set "BODY_SIZE_LIMIT=%MAX_UPLOAD_MB%M"

if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"

echo Starting Real-Life MMO on http://%HOST%:%PORT% (data: %DATA_DIR%)
node build
set "EXITCODE=%ERRORLEVEL%"
if not "%EXITCODE%"=="0" pause
exit /b %EXITCODE%

@echo off
cd /d "%~dp0"
start "" "http://localhost:3000/Tech.html"
node server.js
pause
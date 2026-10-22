@echo off
REM Doble clic para levantar backend, tienda y panel de ASTUTODN
cd /d "%~dp0"
start "ASTUTODN - Backend" cmd /k "cd backend && (if exist secretos.bat call secretos.bat) & mvn spring-boot:run"
start "ASTUTODN - Tienda" cmd /k "cd tienda && npm run dev"
start "ASTUTODN - Panel" cmd /k "cd admin && npm run dev"
echo.
echo Levantando ASTUTODN... en 40 segundos se abren la tienda y el panel.
echo Para apagar todo, cerra las tres ventanas negras.
timeout /t 40 /nobreak >nul
start "" http://localhost:3000
start "" http://localhost:3001

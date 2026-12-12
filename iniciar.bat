@echo off
title Alvaro Recinos - Servidor Web
echo Iniciando sitio web de Alvaro Recinos en http://localhost:5000 ...
echo Panel de administracion: http://localhost:5000/admin
start "" http://localhost:5000
dotnet run
pause

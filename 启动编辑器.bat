@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 DeluxeMenus 1.14.1 可视化 UI 编辑器...
echo 启动后将自动打开 http://127.0.0.1:5173/
start "" cmd /c "timeout /t 2 >nul && start http://127.0.0.1:5173/"
call npm.cmd run dev -- --port 5173 --host 127.0.0.1
pause

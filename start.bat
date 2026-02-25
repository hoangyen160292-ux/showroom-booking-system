@echo off

rem 启动后端服务
echo 正在启动后端服务...
start "Backend Server" cmd /k "cd backend && npm install && node server.js"

rem 等待2秒让后端服务启动
timeout /t 2 /nobreak >nul

rem 启动前端服务
echo 正在启动前端服务...
start "Frontend Server" cmd /k "cd frontend && npm install && npm run dev"

echo 服务启动完成！
echo 前端地址: http://localhost:8080
echo 后端地址: http://localhost:3000
echo 请在浏览器中访问前端地址开始使用系统。
pause
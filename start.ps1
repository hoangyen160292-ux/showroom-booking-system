Write-Host "正在启动后端服务..." -ForegroundColor Green

# 启动后端服务
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm install; node server.js" -WorkingDirectory "g:\Showroom-Booking"

# 等待2秒让后端服务启动
Start-Sleep -Seconds 2

Write-Host "正在启动前端服务..." -ForegroundColor Green

# 启动前端服务
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm install; npm run dev" -WorkingDirectory "g:\Showroom-Booking"

Write-Host "服务启动完成！" -ForegroundColor Green
Write-Host "前端地址: http://localhost:8080" -ForegroundColor Cyan
Write-Host "后端地址: http://localhost:3000" -ForegroundColor Cyan
Write-Host "请在浏览器中访问前端地址开始使用系统。" -ForegroundColor Yellow

# 等待用户按任意键继续
Write-Host "按任意键退出..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')
@echo off
echo ========================================
echo   單字極速記憶 APP - 部署到 GitHub Pages
echo ========================================
echo.

REM Step 1: 重新打包
echo [1/4] 打包 Web 版本...
call npx expo export --platform web
echo.

REM Step 2: 複製 PWA 檔案
echo [2/4] 複製 PWA 設定檔...
copy /Y web\manifest.json dist\manifest.json
copy /Y web\sw.js dist\sw.js
copy /Y web\register-sw.js dist\register-sw.js
xcopy /Y /I web\icons dist\icons
echo.

REM Step 3: 部署
echo [3/4] 部署到 GitHub Pages...
call npx gh-pages -d dist
echo.

echo [4/4] 完成！
echo.
echo ✅ 部署成功！
echo 🌐 你的 APP 網址: https://你的帳號.github.io/vocab-app/
echo 📱 在手機上打開這個網址，然後加到主畫面就能當 APP 用了！
echo.
pause

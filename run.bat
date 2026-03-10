@echo off
echo.
echo  ██████████████████████████████████████
echo  ██  InvestIQ - Investment Learning  ██
echo  ██████████████████████████████████████
echo.
echo  Starting server...
echo  Open http://localhost:3000 in your browser!
echo.
"%USERPROFILE%\.local\bin\uv.exe" run --with flask --with flask-cors --with openai --with python-dotenv python server.py
pause

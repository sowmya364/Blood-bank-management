@echo off
REM LifeLine Blood Bank - local launcher (no credentials stored here).
set JAVA_HOME=C:\tools\jdk-17.0.21.1+2
set PATH=%JAVA_HOME%\bin;%PATH%
if "%DB_USER%"=="" set DB_USER=bloodbank_user
echo Starting LifeLine Blood Bank on http://localhost:8080
java -jar target\bloodbank-1.0.0.jar
pause

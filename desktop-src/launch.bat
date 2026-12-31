@echo off
rem ===================================================================
rem  Open the game in the default browser.
rem  Deliberately ASCII-only and wildcard-based: a .bat containing
rem  non-ASCII paths breaks under the wrong console codepage, so we
rem  never type the (Chinese) filename here -- we just grab the .html
rem  sitting next to this script.
rem ===================================================================
setlocal
set "found="
for %%f in ("%~dp0*.html") do (
    if not defined found (
        set "found=%%~ff"
        start "" "%%~ff"
    )
)
if not defined found (
    echo.
    echo   No .html file found next to this script.
    echo   Keep launch.bat in the same folder as the game's .html file.
    echo.
    pause
)
endlocal

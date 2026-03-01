# patch_chatbot.ps1
# Replaces the AI chatbot engine section (lines 656-749) in app.js with chatbot_new.js

$appPath  = Join-Path $PSScriptRoot 'app.js'
$newPath  = Join-Path $PSScriptRoot 'chatbot_new.js'

$allLines  = Get-Content $appPath  -Encoding UTF8
$newBlock  = Get-Content $newPath  -Encoding UTF8

# Lines 656-749 (1-indexed) are the old chatbot section; we keep everything else
$before = $allLines[0..654]          # lines 1-655
$after  = $allLines[749..($allLines.Count - 1)]  # lines 750-end

$result = $before + $newBlock + $after
$result | Set-Content $appPath -Encoding UTF8

Write-Host "Done. New app.js has $($result.Count) lines."

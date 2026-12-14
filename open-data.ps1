# Opens your private data page (early-access emails + feedback) on this computer.
# The password is typed here each time, hidden, and never saved to any file.
Set-Location $PSScriptRoot
if (Select-String -Path "$PSScriptRoot\.env" -Pattern '^MUSEAURA_ADMIN_PASSWORD=.{12,}' -Quiet -ErrorAction SilentlyContinue) {
    Write-Host "Using the password saved in .env"
} else {
$secure = Read-Host "Choose your admin password (12+ characters, typing is hidden)" -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if ($plain.Length -lt 12) { Write-Host "That password is shorter than 12 characters. Run this again."; Read-Host "Press Enter to close"; exit 1 }
$env:MUSEAURA_ADMIN_PASSWORD = $plain
Remove-Variable plain, secure
}
Write-Host ""
Write-Host "Your data page is opening at http://localhost:8766/admin"
Write-Host "Sign in with username: admin   and your admin password."
Write-Host "Keep this window open while you use it; close it to switch the page off."
$null = Start-Job { Start-Sleep -Seconds 2; Start-Process "http://localhost:8766/admin" }   # after the server is up
py -3 serve.py --port 8766

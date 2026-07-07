$file = "d:\mina\scout-team\src\app\page.js"
$content = Get-Content $file -Raw
$oldText = "//{if the user is not admin, will back to login page}`r`n    if (!isOwner) {`r`n      redirect(""/login"");`r`n    }`r`n"
$content = $content.Replace($oldText, "")
Set-Content $file $content
Write-Host "Done!"

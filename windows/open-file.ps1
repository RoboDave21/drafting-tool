# open-file.ps1 - stand-in for DraftingTool.exe where company rules do not let that program run.
# Setup.cmd registers it instead of the program; it does exactly the same (see DraftingTool.cs):
#   open-file.ps1 <file>                             open a drawing, or a PDF or picture as background
#   open-file.ps1 -Mode register | unregister        .dtool files and the "Drafting Tool" shortcuts
#   open-file.ps1 -Mode greenshot-add [-Close]       "Drafting tool" in Greenshot's menu (also greenshot-remove)
# Started with -ExecutionPolicy Bypass for this one process; nothing is changed for other scripts.
# Exit codes: 0 done, 1 failed, 2 Greenshot is running (run again with -Close), 3 no Greenshot settings.
# Keep this file plain ASCII: Windows PowerShell 5 reads files without a BOM in the local code page.
param([string]$File, [string]$Mode, [switch]$Close)
$ErrorActionPreference = 'Stop'

$ProgId = 'DraftingTool.Drawing'
$MenuName = 'Drafting tool'
$KeepMinutes = 3
$Types = '.dtool', '.json', '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'
$WinDir = $PSScriptRoot
$Root = Split-Path -Parent $WinDir
$PowerShell = Join-Path $PSHOME 'powershell.exe'
$Command = '"' + $PowerShell + '" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $PSCommandPath + '"'

# ---------- handing a file over to the page ----------
function Write-Inbox([string]$Path) {
    $Path = [IO.Path]::GetFullPath($Path)
    if (-not [IO.File]::Exists($Path)) { throw "The file was not found:`n$Path" }
    if ($Types -notcontains [IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        throw 'This file type is not supported. Use a .dtool drawing, a PDF or a picture.'
    }
    $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($Path))
    $inbox = Join-Path $Root 'inbox'
    [void][IO.Directory]::CreateDirectory($inbox)
    foreach ($old in [IO.Directory]::GetFiles($inbox, '*.js')) {
        try { if ([IO.File]::GetLastWriteTimeUtc($old) -lt [DateTime]::UtcNow.AddMinutes(-$KeepMinutes)) { [IO.File]::Delete($old) } } catch { }
    }
    $id = (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0, 6)
    # ASCII only, so the script reads the same whatever encoding the browser assumes
    $name = -join ([IO.Path]::GetFileName($Path).ToCharArray() | ForEach-Object {
        $c = [int]$_
        if ($c -lt 32 -or $c -gt 126 -or $c -eq 34 -or $c -eq 92) { '\u{0:x4}' -f $c } else { [string]$_ }
    })
    $out = Join-Path $inbox ($id + '.js')
    [IO.File]::WriteAllText($out, "// handed over from Windows by open-file.ps1, deleted after a few minutes`n" +
        'window.DT_INBOX = {"id":"' + $id + '","name":"' + $name + '","data":"' + $data + "`"};`n", [Text.Encoding]::ASCII)
    return @{ Id = $id; Path = $out }
}

function Find-Edge {
    $places = @()
    foreach ($hive in 'HKCU:', 'HKLM:') {
        foreach ($key in 'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe', 'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe') {
            $v = (Get-ItemProperty -LiteralPath "$hive\$key" -ErrorAction SilentlyContinue).'(default)'
            if ($v) { $places += $v.Trim('"') }
        }
    }
    foreach ($d in ${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) {
        if ($d) { $places += Join-Path $d 'Microsoft\Edge\Application\msedge.exe' }
    }
    foreach ($p in $places) { if (Test-Path -LiteralPath $p) { return $p } }
    return $null
}

function Open-Tool([string]$Path) {
    $index = Join-Path $Root 'index.html'
    if (-not (Test-Path -LiteralPath $index)) { throw 'index.html was not found next to the windows folder. Run Setup.cmd again after moving the tool folder.' }
    $url = ([Uri]$index).AbsoluteUri
    $handed = $null
    if ($Path) { $handed = Write-Inbox $Path; $url += '?inbox=' + $handed.Id }
    $edge = Find-Edge
    if ($edge) { Start-Process -FilePath $edge -ArgumentList ('--app="' + $url + '"') } else { Start-Process ('microsoft-edge:' + $url) }
    if ($handed) {
        Start-Sleep -Seconds ($KeepMinutes * 60) # the page has long read it by now; do not leave plans lying around
        Remove-Item -LiteralPath $handed.Path -ErrorAction SilentlyContinue
    }
}

# ---------- .dtool files (HKEY_CURRENT_USER only) ----------
function Set-Default([string]$Key, [string]$Value) {
    if (-not (Test-Path -LiteralPath $Key)) { [void](New-Item -Path $Key -Force) }
    Set-ItemProperty -LiteralPath $Key -Name '(default)' -Value $Value
}

function Register {
    # check that this way works here before registering it
    $tmp = Join-Path $env:TEMP 'drafting-tool-test.dtool'
    [IO.File]::WriteAllText($tmp, '{}')
    $test = Write-Inbox $tmp
    Remove-Item -LiteralPath $test.Path, $tmp
    Get-ChildItem -LiteralPath $Root -Recurse -File | Where-Object { $_.FullName -notmatch '\\\.git\\' } | Unblock-File
    $c = 'HKCU:\Software\Classes'
    Set-Default "$c\.dtool" $ProgId
    if (-not (Test-Path -LiteralPath "$c\.dtool\OpenWithProgids")) { [void](New-Item -Path "$c\.dtool\OpenWithProgids" -Force) }
    Set-ItemProperty -LiteralPath "$c\.dtool\OpenWithProgids" -Name $ProgId -Value ''
    Set-Default "$c\$ProgId" 'Drafting Tool drawing'
    Set-Default "$c\$ProgId\DefaultIcon" (Join-Path $WinDir 'drafting-tool.ico')
    Set-Default "$c\$ProgId\shell\open\command" ($Command + ' "%1"')
    $sh = New-Object -ComObject WScript.Shell
    foreach ($lnk in Get-Shortcuts) {
        $s = $sh.CreateShortcut($lnk)
        $s.TargetPath = $PowerShell
        $s.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $PSCommandPath + '"'
        $s.IconLocation = Join-Path $WinDir 'drafting-tool.ico'
        $s.Description = 'Drafting Tool: scaled sketches on PDF plans'
        $s.WindowStyle = 7 # minimized, so the PowerShell window hardly shows
        $s.Save()
    }
    Update-Explorer
}

function Unregister {
    $c = 'HKCU:\Software\Classes'
    $k = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Software\Classes\.dtool', $true)
    if ($k) { if ($k.GetValue('') -eq $ProgId) { $k.DeleteValue('') }; $k.Close() }
    Remove-ItemProperty -LiteralPath "$c\.dtool\OpenWithProgids" -Name $ProgId -ErrorAction SilentlyContinue
    foreach ($k in "$c\.dtool\OpenWithProgids", "$c\.dtool") {
        $item = Get-Item -LiteralPath $k -ErrorAction SilentlyContinue
        if ($item -and $item.SubKeyCount -eq 0 -and @($item.Property | Where-Object { $_ -ne '(default)' }).Count -eq 0 -and -not $item.GetValue('')) {
            Remove-Item -LiteralPath $k
        }
    }
    if (Test-Path -LiteralPath "$c\$ProgId") { Remove-Item -LiteralPath "$c\$ProgId" -Recurse }
    foreach ($lnk in Get-Shortcuts) { Remove-Item -LiteralPath $lnk -ErrorAction SilentlyContinue }
    Update-Explorer
}

# "Drafting Tool" on the desktop and in the Start menu: opens the tool in its own window
function Get-Shortcuts {
    (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Drafting Tool.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'Drafting Tool.lnk')
}

# file types changed: Explorer shows the new icon (skipped quietly where PowerShell may not do this)
function Update-Explorer {
    try {
        Add-Type -Namespace DraftingTool -Name Shell -MemberDefinition '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int e, uint f, System.IntPtr a, System.IntPtr b);'
        [DraftingTool.Shell]::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero)
    } catch { }
}

# ---------- Greenshot's menu ----------
# Greenshot writes its settings file when it closes, so it is only changed while Greenshot is closed.
function Edit-Greenshot([bool]$Add) {
    $ini = Join-Path $env:APPDATA 'Greenshot\Greenshot.ini'
    if (-not (Test-Path -LiteralPath $ini)) { return 3 }
    if (-not $Add -and -not (Select-String -LiteralPath $ini -SimpleMatch "Commandline.$MenuName=" -Quiet)) { return 0 } # nothing to remove
    if ($Add -and (Select-String -LiteralPath $ini -SimpleMatch "Commandline.$MenuName=$PowerShell" -Quiet) -and
        (Select-String -LiteralPath $ini -SimpleMatch "-File `"$PSCommandPath`" `"{0}`"" -Quiet)) { return 0 } # already there
    $running = @(Get-Process -Name Greenshot -ErrorAction SilentlyContinue)
    if ($running.Count -gt 0 -and -not $Close) { return 2 }
    $restart = $null
    foreach ($p in $running) { if ($p.Path) { $restart = $p.Path } }
    if ($restart) { Start-Process -FilePath $restart -ArgumentList '/exit' } # Greenshot's own way to close; it saves its settings
    foreach ($p in $running) {
        if (-not $p.WaitForExit(15000)) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue; [void]$p.WaitForExit(5000) }
    }
    $raw = [IO.File]::ReadAllBytes($ini)
    $bom = $raw.Length -gt 2 -and $raw[0] -eq 0xEF -and $raw[1] -eq 0xBB -and $raw[2] -eq 0xBF
    $lines = New-Object System.Collections.Generic.List[string]
    $lines.AddRange([string[]][IO.File]::ReadAllLines($ini, [Text.Encoding]::UTF8))
    if (-not (Test-Path -LiteralPath "$ini.before-drafting-tool")) { Copy-Item -LiteralPath $ini "$ini.before-drafting-tool" }

    $start = -1
    for ($i = 0; $i -lt $lines.Count; $i++) { if ($lines[$i].Trim() -eq '[ExternalCommand]') { $start = $i; break } }
    if ($start -lt 0) { $lines.Add('[ExternalCommand]'); $start = $lines.Count - 1 }
    $end = $start + 1
    while ($end -lt $lines.Count -and -not $lines[$end].TrimStart().StartsWith('[')) { $end++ }
    $ours = "Commandline.$MenuName", "Argument.$MenuName", "RunInbackground.$MenuName"
    for ($i = $end - 1; $i -gt $start; $i--) {
        if ($ours -ccontains $lines[$i].Split('=')[0].Trim()) { $lines.RemoveAt($i); $end-- }
    }
    $commands = -1
    for ($i = $start + 1; $i -lt $end; $i++) { if ($lines[$i].Split('=')[0].Trim() -ceq 'Commands') { $commands = $i } }
    $names = @()
    if ($commands -ge 0) {
        $names = @($lines[$commands].Substring($lines[$commands].IndexOf('=') + 1).Split(',') |
            ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -cne $MenuName })
    }
    if ($Add) { $names += $MenuName }
    if ($commands -lt 0) { $lines.Insert($start + 1, ''); $commands = $start + 1 }
    $lines[$commands] = 'Commands=' + ($names -join ',')
    if ($Add) {
        $lines.InsertRange($commands + 1, [string[]]@(
            "Commandline.$MenuName=$PowerShell",
            "Argument.$MenuName=-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`" `"{0}`"",
            "RunInbackground.$MenuName=True"))
    }
    [IO.File]::WriteAllText($ini, ($lines -join "`r`n") + "`r`n", (New-Object Text.UTF8Encoding $bom))
    if ($restart) { Start-Process -FilePath $restart }
    return 0
}

try {
    switch ($Mode) {
        'register' { Register; exit 0 }
        'unregister' { Unregister; exit 0 }
        'greenshot-add' { exit (Edit-Greenshot $true) }
        'greenshot-remove' { exit (Edit-Greenshot $false) }
        '' { Open-Tool $File; exit 0 }
        default { throw "Unknown mode $Mode" }
    }
} catch {
    if ($Mode) { [Console]::Error.WriteLine($_.Exception.Message) }
    else { [void](New-Object -ComObject WScript.Shell).Popup("The Drafting Tool could not open the file.`n`n" + $_.Exception.Message, 0, 'Drafting Tool', 48) }
    exit 1
}

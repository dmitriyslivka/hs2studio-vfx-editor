param([string]$Game='C:\Games\Honey Select 2 - Libido',[string]$UnityEditor='')
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
foreach($rel in 'StudioNEOV2.exe','StudioNEOV2_Data\Managed\Assembly-CSharp.dll','BepInEx\core\BepInEx.dll'){ if(!(Test-Path (Join-Path $Game $rel))){ throw "Missing $rel" } }
function FindPlugin([string]$pattern){
 $files=@(Get-ChildItem "$Game\BepInEx\plugins" -Recurse -File | Where-Object Name -match $pattern)
 if($files.Count -ne 1){throw "Need exactly one installed DLL matching $pattern, found $($files.Count)"}
 $files[0].FullName
}
$api=FindPlugin '^HS2_?API\.dll$'
$ext=FindPlugin '^HS2_?ExtensibleSaveFormat\.dll$'
$stream=[IO.File]::OpenRead("$Game\StudioNEOV2_Data\globalgamemanagers")
try{$buf=New-Object byte[] 4096;[void]$stream.Read($buf,0,$buf.Length)}finally{$stream.Dispose()}
$ver=[regex]::Match([Text.Encoding]::ASCII.GetString($buf),'2018\.4\.\d+[fp]\d+').Value
if(!$ver){throw 'Cannot confirm Unity 2018.4 from globalgamemanagers. Check BepInEx LogOutput.log.'}
Write-Host "Local Studio engine: $ver"
if($ver -ne '2018.4.11f1'){Write-Warning 'Non-reference patch; test on a disposable scene.'}
dotnet build Aether.csproj -c Release "-p:Game=$Game" "-p:Api=$api" "-p:Extended=$ext"
if($LASTEXITCODE){throw 'Build failed'}
$out=Join-Path $PSScriptRoot 'release\BepInEx\plugins\Aether'
New-Item $out -ItemType Directory -Force | Out-Null
Copy-Item bin\Release\net472\HS2_Aether.dll $out -Force
Copy-Item ..\public\core.jpg $out -Force
Copy-Item Projects $out -Recurse -Force
if(Test-Path "$out\aetherfx"){Remove-Item "$out\aetherfx"}
if($UnityEditor){
 $editorVersion=(Get-Item $UnityEditor).VersionInfo.ProductVersion
 if(!$editorVersion.StartsWith($ver)){throw "Expected editor $ver, got $editorVersion"}
 $dir=Join-Path $PSScriptRoot Unity
 New-Item "$dir\ProjectSettings" -ItemType Directory -Force | Out-Null
 Set-Content "$dir\ProjectSettings\ProjectVersion.txt" "m_EditorVersion: $ver" -Encoding ASCII
 Set-Content "$dir\Expected.txt" $ver -Encoding ASCII
 $process=Start-Process -FilePath $UnityEditor -ArgumentList "-batchmode -quit -projectPath `"$dir`" -executeMethod BuildAether.Run -logFile `"$dir\Build.log`"" -PassThru -Wait
 if($process.ExitCode){throw 'See Unity/Build.log'}
 Copy-Item Unity\Output\aetherfx $out -Force
}
Write-Host "Ready for manual installation: $out"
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
$bep=[Reflection.AssemblyName]::GetAssemblyName("$Game\BepInEx\core\BepInEx.dll")
if($bep.Version.Major -ne 5){throw 'Expected BepInEx 5'}
foreach($dll in @($api,$ext)){Write-Host ([Reflection.AssemblyName]::GetAssemblyName($dll).FullName)}
if(!(Test-Path "${env:ProgramFiles(x86)}\Reference Assemblies\Microsoft\Framework\.NETFramework\v4.7.2\mscorlib.dll")){throw 'Install .NET Framework 4.7.2 Developer Pack'}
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
New-Item "$out\Assets" -ItemType Directory -Force | Out-Null
Copy-Item ..\public\plasma.jpg "$out\Assets" -Force
foreach($asset in 'silver-seal.jpg','corona.jpg','accretion.jpg','rain.jpg','woven.jpg','cinder.png','smog.png','tongue.png','flake.png','caustic.png','fissures.png','astral.jpg','flame.jpg','frost.jpg','arc.jpg','spirit.jpg','aqua.jpg','seal.jpg','plasma2.jpg','rift.jpg','mist.jpg','silk.jpg','vortex.jpg','glyph.png','core.jpg'){Copy-Item "..\public\$asset" "$out\Assets" -Force}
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
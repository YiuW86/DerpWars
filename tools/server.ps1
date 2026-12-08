# Tiny local web server for DerpWars development.
# Serves the project folder and accepts POST /save?path=assets/sprites/x.png (used only by tools/slicer.html).
param([int]$Port = 8765)
$root = Split-Path -Parent $PSScriptRoot
$types = @{ '.html'='text/html'; '.js'='text/javascript'; '.css'='text/css'; '.png'='image/png'; '.jpg'='image/jpeg';
            '.webp'='image/webp'; '.mp3'='audio/mpeg'; '.json'='application/json' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $root on http://localhost:$Port/"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $req = $ctx.Request; $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
    if ($req.HttpMethod -eq 'POST' -and $rel -eq 'save') {
      $target = $req.QueryString['path']
      if ($target -notmatch '^assets/sprites/[\w\-]+\.(png|js)$') { throw "bad path" }
      $full = Join-Path $root $target
      $ms = New-Object System.IO.MemoryStream
      $req.InputStream.CopyTo($ms)
      [System.IO.File]::WriteAllBytes($full, $ms.ToArray())
      $bytes = [Text.Encoding]::UTF8.GetBytes("saved $target")
    } else {
      if ($rel -eq '') { $rel = 'index.html' }
      $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
      if (-not $full.StartsWith($root) -or -not (Test-Path $full -PathType Leaf)) { $res.StatusCode = 404; $bytes = [Text.Encoding]::UTF8.GetBytes('not found') }
      else {
        $bytes = [System.IO.File]::ReadAllBytes($full)
        $ext = [System.IO.Path]::GetExtension($full).ToLower()
        if ($types.ContainsKey($ext)) { $res.ContentType = $types[$ext] }
        $res.Headers.Add('Cache-Control','no-store')
      }
    }
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch {
    $res.StatusCode = 500
    $b = [Text.Encoding]::UTF8.GetBytes("$_"); $res.OutputStream.Write($b, 0, $b.Length)
  }
  $res.Close()
}

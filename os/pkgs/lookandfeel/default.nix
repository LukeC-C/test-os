# The org.wos.desktop global theme: Breeze, minus panels, on a plain dark desktop.
# Anything it doesn't ship (splash, lock screen, logout) falls back to Breeze.
{ runCommand }:
runCommand "wos-lookandfeel" { } ''
  mkdir -p $out/share/plasma/look-and-feel
  cp -r ${./org.wos.desktop} $out/share/plasma/look-and-feel/org.wos.desktop
''

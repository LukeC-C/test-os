# The risk-check window (design §6.7): starts with the session and reports what works.
{ pkgs, ... }:
let
  riskcheck = pkgs.writeShellScriptBin "wos-riskcheck" ''
    exec ${pkgs.electron}/bin/electron --ozone-platform=x11 ${../riskcheck}/main.js "$@"
  '';
in
{
  environment.systemPackages = [ riskcheck ];
  environment.etc."xdg/autostart/wos-riskcheck.desktop".text = ''
    [Desktop Entry]
    Type=Application
    Name=Workspace OS risk check
    Exec=${riskcheck}/bin/wos-riskcheck
  '';
}

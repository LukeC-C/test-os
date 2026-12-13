# wos-update: pull this repo, rebuild the system from it, restart the shell.
{ pkgs, ... }:
let
  wos-update = pkgs.writeShellScriptBin "wos-update" ''
    set -euo pipefail
    branch=$(cat ~/.config/workspace-os/branch 2>/dev/null || echo claude/cool-brahmagupta-7tem7g)
    ${pkgs.git}/bin/git -C ~/workspace-os pull --ff-only origin "$branch"
    sudo nixos-rebuild switch --flake ~/workspace-os#wos-vm
    systemctl --user restart wos-shell
  '';
in
{
  environment.systemPackages = [ wos-update ];
}

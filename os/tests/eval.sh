#!/usr/bin/env bash
# Evaluation checks for the NixOS configurations in the root flake.
# Usage: bash os/tests/eval.sh   (from the repo root; new files must be git-added first)
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 1

failures=0
errlog=$(mktemp)
trap 'rm -f "$errlog"' EXIT

# check HOST PATH JSON: the option's JSON value must equal JSON.
check() {
  local host=$1 path=$2 want=$3 got
  got=$(nix eval --json ".#nixosConfigurations.$host.config.$path" 2>"$errlog")
  if [ "$got" = "$want" ]; then
    echo "ok   $host $path"
  else
    echo "FAIL $host $path: want $want, got ${got:-nothing}"
    grep -v "is dirty" "$errlog" | tail -3
    failures=$((failures + 1))
  fi
}

# checkContains HOST PATH TEXT: the option's string value must contain TEXT.
checkContains() {
  local host=$1 path=$2 want=$3 got
  got=$(nix eval --raw ".#nixosConfigurations.$host.config.$path" 2>"$errlog")
  if [[ "$got" == *"$want"* ]]; then
    echo "ok   $host $path contains $want"
  else
    echo "FAIL $host $path: missing $want"
    grep -v "is dirty" "$errlog" | tail -3
    failures=$((failures + 1))
  fi
}

# checkApply HOST PATH FN JSON: FN applied to the option's value must give JSON.
checkApply() {
  local host=$1 path=$2 fn=$3 want=$4 got
  got=$(nix eval --json ".#nixosConfigurations.$host.config.$path" --apply "$fn" 2>"$errlog")
  if [ "$got" = "$want" ]; then
    echo "ok   $host $path ($fn)"
  else
    echo "FAIL $host $path ($fn): want $want, got ${got:-nothing}"
    grep -v "is dirty" "$errlog" | tail -3
    failures=$((failures + 1))
  fi
}

check wos-riskcheck services.displayManager.autoLogin.user '"wos"'
check wos-riskcheck services.desktopManager.plasma6.enable true
# The repo stays the wos user's at every boot, so git pull and wos-update work without sudo.
checkApply wos-riskcheck systemd.tmpfiles.rules 'rules: builtins.elem "Z /home/wos/workspace-os - wos users - -" rules' true
checkApply wos-vm systemd.tmpfiles.rules 'rules: builtins.elem "Z /home/wos/workspace-os - wos users - -" rules' true
check wos-riskcheck services.displayManager.sddm.wayland.enable true
check wos-riskcheck virtualisation.vmware.guest.enable true
# VMware's user agent (clipboard both ways) runs in the Wayland session through Xwayland.
check wos-riskcheck 'security.wrappers."vmware-user-suid-wrapper".setuid' true
checkContains wos-riskcheck systemd.user.services.vmware-user.serviceConfig.ExecStart vmware-user-suid-wrapper
check wos-riskcheck systemd.user.services.vmware-user.wantedBy '["graphical-session.target"]'
check wos-riskcheck systemd.user.services.vmware-user.environment.GDK_BACKEND '"x11"'
# The shared folder is mounted by running vmhgfs-fuse directly: there's no mount.fuse helper for an fstab entry.
checkContains wos-riskcheck systemd.services.wos-windows-share.serviceConfig.ExecStart 'vmhgfs-fuse .host:/Windows /home/wos/Windows'
check wos-riskcheck systemd.services.wos-windows-share.wantedBy '["multi-user.target"]'
checkApply wos-riskcheck fileSystems 'fs: fs ? "/home/wos/Windows"' false
check wos-riskcheck 'fileSystems."/".device' '"/dev/disk/by-label/nixos"'
check wos-riskcheck services.pipewire.enable true

# The full system (Task 11).
check wos-vm systemd.user.services.wos-shell.serviceConfig.Restart '"on-failure"'
check wos-vm systemd.user.services.wos-shell.startLimitBurst 3
check wos-vm systemd.user.services.wos-shell.onFailure '["wos-recovery.service"]'
check wos-vm systemd.services.wos-keysd.serviceConfig.RuntimeDirectory '"wos-keys"'
check wos-vm users.groups.wos-keys.members '["wos"]'
check wos-vm services.flatpak.enable true
check wos-vm programs.steam.enable true
checkContains wos-vm 'environment.etc."xdg/kwinrc".text' '[ModifierOnlyShortcuts]'
checkContains wos-vm 'environment.etc."xdg/kwinrc".text' 'zoomEnabled=false'
checkContains wos-vm 'environment.etc."xdg/kwinrulesrc".text' 'title=wos-overlay'
checkContains wos-vm 'environment.etc."xdg/kwinrulesrc".text' 'title=wos-launcher'
checkContains wos-vm 'environment.etc."xdg/kwinrulesrc".text' 'wmclass=workspace-os'
checkContains wos-vm 'environment.etc."xdg/kwinrulesrc".text' 'Order=wos-overlay,wos-launcher,wos-shell'
checkContains wos-vm 'environment.etc."xdg/kdeglobals".text' 'LookAndFeelPackage=org.wos.desktop'
# Plasma reads global shortcuts only from the user's own file: a sign-in script writes them.
sc='environment.etc."xdg/plasma-workspace/env/wos-shortcuts.sh".text'
checkContains wos-vm "$sc" '--group org.kde.krunner.desktop --key _launch none'
checkContains wos-vm "$sc" '--group org.kde.kscreen.desktop --key ShowOSD none'
# shellcheck disable=SC2016 # the literal $(printf ...) text the script must contain
checkContains wos-vm "$sc" '--group ksmserver --key "Lock Session" "$(printf '"'"'none,'
checkContains wos-vm "$sc" '--group org.kde.konsole.desktop --key _launch Ctrl+Alt+T'

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi
echo "all checks passed"

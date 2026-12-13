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

check wos-riskcheck services.displayManager.autoLogin.user '"wos"'
check wos-riskcheck services.desktopManager.plasma6.enable true
check wos-riskcheck services.displayManager.sddm.wayland.enable true
check wos-riskcheck virtualisation.vmware.guest.enable true
check wos-riskcheck 'fileSystems."/home/wos/Windows".device' '".host:/Windows"'
check wos-riskcheck 'fileSystems."/".device' '"/dev/disk/by-label/nixos"'
check wos-riskcheck services.pipewire.enable true

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi
echo "all checks passed"

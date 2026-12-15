#!/usr/bin/env bash
# Installs Workspace OS onto the VM's disk from the NixOS minimal ISO.
#
#   curl -L <raw URL of this file> | sudo bash -s <config> [disk]
#
# <config> is wos-riskcheck (the first milestone) or wos-vm (the full system).
# [disk] defaults to the only disk: /dev/nvme0n1, else /dev/sda.
# Environment: WOS_BRANCH (branch to install), WOS_REPO (git URL).
set -euo pipefail

CONFIG=${1:?usage: install.sh <config> [disk]}
DISK=${2:-}
BRANCH=${WOS_BRANCH:-claude/cool-brahmagupta-7tem7g}
REPO=${WOS_REPO:-https://github.com/LukeC-C/test-os.git}
SRC=/tmp/workspace-os
DEST=/mnt/home/wos/workspace-os
export NIX_CONFIG="experimental-features = nix-command flakes"

if [ -z "$DISK" ]; then
  for d in /dev/nvme0n1 /dev/sda; do
    if [ -b "$d" ]; then DISK=$d; break; fi
  done
fi
if [ -z "$DISK" ] || [ ! -b "$DISK" ]; then
  echo "No disk found; pass one as the second argument." >&2
  exit 1
fi

# This script usually runs from a pipe, so questions go to the terminal.
printf 'This erases %s and installs %s from branch %s.\nType yes to continue: ' "$DISK" "$CONFIG" "$BRANCH" >/dev/tty
read -r answer </dev/tty
[ "$answer" = "yes" ] || { echo "Stopped; nothing was changed."; exit 1; }

echo "Fetching the repo..."
rm -rf "$SRC"
nix-shell -p git --run "git clone --branch '$BRANCH' '$REPO' '$SRC'"

echo "Partitioning $DISK..."
nix run --inputs-from "$SRC" nixpkgs#disko -- \
  --mode destroy,format,mount --yes-wipe-all-disks \
  "$SRC/os/hosts/vm/disk.nix" --argstr device "$DISK"

mkdir -p "$(dirname "$DEST")"
cp -a "$SRC" "$DEST"

echo "Installing $CONFIG (this takes a while)..."
nixos-install --flake "$DEST#$CONFIG" --no-root-passwd

chown -R 1000:100 /mnt/home/wos

echo "Choose a password for the wos user:"
until nixos-enter --root /mnt -c 'passwd wos' </dev/tty; do
  echo "That didn't work; try again."
done

echo "Done. Remove the ISO from the VM's CD drive and reboot."

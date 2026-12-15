# Workspace OS VM

NixOS 26.11 with Plasma 6 (Wayland), built from the flake at the repo root. It runs in VMware Workstation Pro on Windows 11.

Two configurations:
- **`wos-riskcheck`**: the first milestone. Plasma, the VMware guest tools and a risk-check window that opens at sign-in.
- **`wos-vm`**: the full system with the Workspace OS shell (added later; see "Switch to the full system").

## 1. Create the VM

1. Download the **NixOS 26.11 minimal ISO** (x86_64) from nixos.org.
2. Make a folder for the VM, for example `Documents\Virtual Machines\Workspace OS`, and copy these into it:
   - [`vmware/workspace-os.vmx`](vmware/workspace-os.vmx);
   - the ISO, renamed to `nixos-minimal.iso`.
3. Edit `workspace-os.vmx` in Notepad: set `sharedFolder0.hostPath` to your Windows user folder (replace `YOUR_NAME`).
4. Create the 100 GB disk. In PowerShell in that folder:

   ```
   & "C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" -c -s 100GB -a lsilogic -t 0 workspace-os.vmdk
   ```

   (The `&` runs a quoted program path in PowerShell; in Command Prompt, leave it out.) Newer VMware versions install to `C:\Program Files\VMware\VMware Workstation` instead; this finds the tool either way:

   ```
   $vdm = (Get-ChildItem "C:\Program Files*\VMware" -Recurse -Filter vmware-vdiskmanager.exe -ErrorAction SilentlyContinue | Select-Object -First 1).FullName; & $vdm -c -s 100GB -a lsilogic -t 0 workspace-os.vmdk
   ```

   No tool found? Make it in VMware after step 5: **VM > Settings**, remove the Hard Disk, then **Add > Hard Disk > NVMe > Create a new virtual disk**, 100 GB, not preallocated, single file, named `workspace-os.vmdk`.

   (`-t 0` makes it growable: it only uses the space it needs.)
5. In VMware: **File > Open**, pick `workspace-os.vmx`.
6. Turn on encryption: **VM > Settings > Options > Access Control > Encrypt**. Choose a password; VMware asks for it whenever the VM opens.

The template sets 8 GB RAM, 4 vCPUs, UEFI, 3D graphics, sound in and out, USB 3 and the `Windows` shared folder.

## 2. Install

Start the VM. It boots the ISO into a text console. Run:

```
curl -L https://raw.githubusercontent.com/LukeC-C/test-os/refs/heads/claude/cool-brahmagupta-7tem7g/os/install.sh | sudo bash -s wos-riskcheck
```

To go straight to the full system on a new VM, end the command with `wos-vm` instead of `wos-riskcheck`.

It asks you to type `yes` before it erases the VM's disk, installs, then asks for a password for the `wos` user. When it says Done:
1. **VM > Settings > CD/DVD**: uncheck "Connected" (or remove the ISO).
2. Reboot (`sudo reboot`).

The VM signs in by itself and opens the risk-check window.

## 3. Run the risk check

Use VMware's full screen (Ctrl+Alt+Enter) so the Win key goes to the VM. VMware keeps Ctrl+Alt combos for itself, so Ctrl+Alt+T (terminal) needs Ctrl+Alt+Space first: hold Ctrl+Alt, tap Space, then press T. Or set **Edit > Preferences > Hot Keys** to Ctrl+Alt+Shift and Ctrl+Alt+T works directly. Work through the seven sections of the risk-check window, then press **Copy results** and paste the text back into the chat. If the window was closed, run `wos-riskcheck` from a terminal (Ctrl+Alt+T).

## 4. Update and undo

- **Update:** `cd ~/workspace-os && git pull && sudo nixos-rebuild switch --flake .#wos-riskcheck`. Once the full system is in, `wos-update` does all of this.
- **Undo:** every update adds a boot menu entry. Pick the previous one at boot, or run `sudo nixos-rebuild switch --rollback`.

## Forgot the password

`passwd` changes it if you know the current one. Otherwise, from the installer ISO:
1. Shut down. **VM > Settings > CD/DVD**: tick "Connect at power on". **VM > Power > Power On to Firmware** and pick the CD-ROM.
2. At the installer prompt:

   ```
   sudo mount /dev/disk/by-label/nixos /mnt
   sudo nixos-enter --root /mnt -c 'passwd wos'
   sudo chown -R 1000:100 /mnt/home/wos/workspace-os
   sudo umount /mnt && sudo poweroff
   ```
3. Untick "Connect at power on" and start the VM normally.

## Switch to the full system

From the risk-check build, in a terminal (Ctrl+Alt+T):

```
cd ~/workspace-os && git pull && sudo nixos-rebuild switch --flake .#wos-vm
```

Then, once, to drop Plasma's panel and switch to the Workspace OS desktop (a fresh install gets this on its own):

```
plasma-apply-lookandfeel --apply org.wos.desktop --resetLayout
```

Sign out and back in. The shell starts with the session. If it crashes 3 times in a minute it stays down and a notification says so; Ctrl+Alt+T still opens a terminal.

Then work through [ACCEPTANCE.md](ACCEPTANCE.md) and paste its report back.

After that, `wos-update` pulls, rebuilds and restarts the shell. It pulls `claude/cool-brahmagupta-7tem7g` unless `~/.config/workspace-os/branch` names another branch.

What changes in Plasma (the risk-check build gets these too once updated):
- no panels, a plain dark desktop;
- the Win key alone does nothing, and Meta+wheel doesn't zoom;
- KRunner (Alt+Space), Meta+P and Meta+L are freed for the shell. They're rewritten into `~/.config/kglobalshortcutsrc` at each sign-in, so changing them in System Settings doesn't stick.

## For developers

- `bash os/tests/eval.sh` checks the configurations' key settings (run from the repo root; `git add` new files first, flakes only see tracked files).
- `nix build .#nixosConfigurations.wos-vm.config.system.build.toplevel` builds the whole system without a VM (same for `wos-riskcheck`).
- `nix build .#wos-shell .#wos-ui` builds just the shell and its UI. After changing either `package-lock.json`, update its `npmDepsHash` in `os/pkgs/wos.nix` (`prefetch-npm-deps <lockfile>` prints it).

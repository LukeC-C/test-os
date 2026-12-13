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
4. Create the 100 GB disk. In a terminal in that folder:

   ```
   "C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" -c -s 100GB -a lsilogic -t 0 workspace-os.vmdk
   ```

   (`-t 0` makes it growable: it only uses the space it needs.)
5. In VMware: **File > Open**, pick `workspace-os.vmx`.
6. Turn on encryption: **VM > Settings > Options > Access Control > Encrypt**. Choose a password; VMware asks for it whenever the VM opens.

The template sets 8 GB RAM, 4 vCPUs, UEFI, 3D graphics, sound in and out, USB 3 and the `Windows` shared folder.

## 2. Install

Start the VM. It boots the ISO into a text console. Run:

```
curl -L https://raw.githubusercontent.com/LukeC-C/test-os/refs/heads/claude/cool-brahmagupta-7tem7g/os/install.sh | sudo bash -s wos-riskcheck
```

It asks you to type `yes` before it erases the VM's disk, installs, then asks for a password for the `wos` user. When it says Done:
1. **VM > Settings > CD/DVD**: uncheck "Connected" (or remove the ISO).
2. Reboot (`sudo reboot`).

The VM signs in by itself and opens the risk-check window.

## 3. Run the risk check

Use VMware's full screen (Ctrl+Alt+Enter) so the Win key goes to the VM. Work through the seven sections of the risk-check window, then press **Copy results** and paste the text back into the chat. If the window was closed, run `wos-riskcheck` from a terminal (Ctrl+Alt+T).

## 4. Update and undo

- **Update:** `cd ~/workspace-os && git pull && sudo nixos-rebuild switch --flake .#wos-riskcheck`. Once the full system is in, `wos-update` does all of this.
- **Undo:** every update adds a boot menu entry. Pick the previous one at boot, or run `sudo nixos-rebuild switch --rollback`.

## Switch to the full system

Once the shell lands (`wos-vm`):

```
cd ~/workspace-os && git pull && sudo nixos-rebuild switch --flake .#wos-vm
```

After that, `wos-update` pulls and rebuilds.

## For developers

- `bash os/tests/eval.sh` checks the configurations' key settings (run from the repo root; `git add` new files first, flakes only see tracked files).
- `nix build .#nixosConfigurations.wos-riskcheck.config.system.build.toplevel` builds the whole system without a VM.

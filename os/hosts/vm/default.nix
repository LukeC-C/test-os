# Hardware for the VMware Workstation guest.
{ ... }:
{
  boot.initrd.availableKernelModules = [ "nvme" "ahci" "xhci_pci" "sd_mod" "sr_mod" "vmw_pvscsi" ];
  nixpkgs.hostPlatform = "x86_64-linux";
  networking.hostName = "workspace-os";
  system.stateVersion = "26.11";
}

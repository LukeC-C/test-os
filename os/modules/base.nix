# Boot, disks, the wos user, networking and sound.
{ pkgs, ... }:
{
  boot.loader.systemd-boot.enable = true;
  boot.loader.efi.canTouchEfiVariables = true;

  fileSystems."/" = { device = "/dev/disk/by-label/nixos"; fsType = "ext4"; };
  fileSystems."/boot" = { device = "/dev/disk/by-label/boot"; fsType = "vfat"; options = [ "umask=0077" ]; };

  users.users.wos = {
    isNormalUser = true;
    uid = 1000;
    extraGroups = [ "wheel" "video" "audio" "networkmanager" ];
  };
  # The installer clones the repo as root; if it stopped before handing it over (or a sudo command made
  # files there), git refuses to pull as wos. Give it back to wos at every boot.
  systemd.tmpfiles.rules = [ "Z /home/wos/workspace-os - wos users - -" ];

  networking.networkmanager.enable = true;

  services.pipewire = {
    enable = true;
    pulse.enable = true;
    alsa.enable = true;
  };
  security.rtkit.enable = true;

  environment.systemPackages = [ pkgs.git ];

  nix.settings.experimental-features = [ "nix-command" "flakes" ];
  # Time zone is left at its default; set time.timeZone here once you know it.
}

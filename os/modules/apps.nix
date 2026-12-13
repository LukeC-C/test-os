# The apps outside the shell. Konsole and Dolphin come with Plasma.
{ pkgs, ... }:
{
  environment.systemPackages = [ pkgs.google-chrome pkgs.discord pkgs.libnotify ];
  programs.steam.enable = true;

  services.flatpak.enable = true;
  systemd.services.wos-flathub = {
    description = "Add the Flathub remote";
    wantedBy = [ "multi-user.target" ];
    wants = [ "network-online.target" ];
    after = [ "network-online.target" ];
    path = [ pkgs.flatpak ];
    serviceConfig.Type = "oneshot";
    script = "flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo";
  };
}

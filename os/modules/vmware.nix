# VMware guest tools and the Windows shared folder at ~/Windows.
{ config, pkgs, ... }:
let
  tools = config.virtualisation.vmware.guest.package;
  share = "/home/wos/Windows";
  umount = "${pkgs.util-linux}/bin/umount -l ${share}";
in
{
  virtualisation.vmware.guest.enable = true;
  # NixOS only installs and starts VMware's user agent (clipboard, drag and drop) for X11 sessions,
  # judged by services.xserver.enable. Plasma 6 here is Wayland-only, so install it anyway and start it
  # in the graphical session below.
  virtualisation.vmware.guest.headless = false;
  programs.fuse.userAllowOther = true;

  # The agent talks to the X11 clipboard through Xwayland; KWin syncs that with Wayland apps (§6.5).
  systemd.user.services.vmware-user = {
    description = "VMware user agent (clipboard with Windows)";
    wantedBy = [ "graphical-session.target" ];
    partOf = [ "graphical-session.target" ];
    after = [ "graphical-session.target" ];
    environment.GDK_BACKEND = "x11";
    serviceConfig = {
      ExecStart = "/run/wrappers/bin/vmware-user-suid-wrapper";
      Restart = "on-failure";
      RestartSec = 2;
    };
  };

  # The shared folder, run directly rather than as an fstab entry: that needs a mount.fuse helper the
  # system doesn't have (only mount.fuse3), and the risk check found ~/Windows unmounted. Retries until
  # VMware's tools are up.
  systemd.services.wos-windows-share = {
    description = "Windows shared folder at ~/Windows";
    wantedBy = [ "multi-user.target" ];
    wants = [ "vmware.service" ];
    after = [ "vmware.service" "local-fs.target" ];
    startLimitIntervalSec = 0;
    serviceConfig = {
      ExecStartPre = [ "-${umount}" "${pkgs.coreutils}/bin/install -d -o wos -g users ${share}" ];
      ExecStart = "${tools}/bin/vmhgfs-fuse .host:/Windows ${share} -f -o umask=22,uid=1000,gid=100,allow_other";
      ExecStopPost = "-${umount}";
      Restart = "on-failure";
      RestartSec = 10;
    };
  };
}

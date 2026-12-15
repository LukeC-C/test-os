# VMware guest tools and the Windows shared folder at ~/Windows.
{ ... }:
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

  fileSystems."/home/wos/Windows" = {
    device = ".host:/Windows";
    fsType = "fuse./run/current-system/sw/bin/vmhgfs-fuse";
    options = [ "umask=22" "uid=1000" "gid=100" "allow_other" "auto_unmount" "nofail" "x-systemd.automount" ];
  };
}

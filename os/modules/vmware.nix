# VMware guest tools, the clipboard with Windows, and the Windows shared folder at ~/Windows.
{ config, pkgs, ... }:
let
  tools = config.virtualisation.vmware.guest.package;
  share = "/home/wos/Windows";
  umount = "${pkgs.util-linux}/bin/umount -l ${share}";
  # The clipboard agent loads only its clipboard plugin: the others are X11-only, and desktopEvents
  # quits the whole agent if Xwayland goes away.
  clipboardPlugins = pkgs.runCommand "wos-clipboard-plugins" { } ''
    so=${tools}/lib/open-vm-tools/plugins/vmusr/libdndcp.so
    test -e "$so"
    mkdir -p $out
    ln -s "$so" $out/
  '';
in
{
  virtualisation.vmware.guest.enable = true;
  # The full tools build (headless lacks the clipboard plugin). Plasma 6 here is Wayland-only, which
  # NixOS would otherwise take as headless.
  virtualisation.vmware.guest.headless = false;
  # Stock open-vm-tools only has an X11 clipboard, which fails under KWin (§6.7 check 3). This patch adds a
  # Wayland one through wl-copy/wl-paste: clipway, https://github.com/krisztianfekete/clipway (patch
  # unchanged since 69e77fd, taken at 229aa7e; LGPL-2.1 like open-vm-tools). Supports 13.0.5 to 13.1.10.
  virtualisation.vmware.guest.package = pkgs.open-vm-tools.overrideAttrs (old: {
    patches = (old.patches or [ ]) ++ [ ../patches/open-vm-tools-wayland-clipboard.patch ];
  });
  programs.fuse.userAllowOther = true;

  # One clipboard agent, in the Wayland session (§6.5): text both ways with Windows.
  systemd.user.services.wos-clipboard = {
    description = "Clipboard with Windows (VMware agent, Wayland backend)";
    wantedBy = [ "graphical-session.target" ];
    partOf = [ "graphical-session.target" ];
    after = [ "graphical-session.target" ];
    path = [ pkgs.wl-clipboard ];
    unitConfig.ConditionEnvironment = "WAYLAND_DISPLAY";
    serviceConfig = {
      Environment = "XDG_SESSION_TYPE=wayland";
      UnsetEnvironment = "DISPLAY";
      ExecStart = "${tools}/bin/vmtoolsd -n vmusr --plugin-path ${clipboardPlugins}";
      Restart = "on-failure";
      RestartSec = 2;
    };
  };
  # open-vm-tools' own autostart entry would start a second, stock agent next to it (Plasma runs those).
  environment.etc."xdg/autostart/vmware-user.desktop".text = ''
    [Desktop Entry]
    Type=Application
    Name=VMware User Agent
    Hidden=true
  '';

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

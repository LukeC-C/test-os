# The Workspace OS shell as a user service, and the keys daemon (design §4, §6).
{ pkgs, ... }:
let
  wos = pkgs.callPackage ../pkgs/wos.nix { };
in
{
  environment.systemPackages = [ wos.wos-shell pkgs.libnotify ];

  # Restarts on a crash; after 3 crashes in a minute it stays down and the owner is told.
  systemd.user.services.wos-shell = {
    description = "Workspace OS shell";
    wantedBy = [ "graphical-session.target" ];
    partOf = [ "graphical-session.target" ];
    after = [ "graphical-session.target" ];
    startLimitIntervalSec = 60;
    startLimitBurst = 3;
    onFailure = [ "wos-recovery.service" ];
    serviceConfig = {
      ExecStart = "${wos.wos-shell}/bin/wos-shell";
      Restart = "on-failure";
      RestartSec = 1;
    };
  };

  systemd.user.services.wos-recovery = {
    description = "Tell the owner the Workspace OS shell stopped";
    serviceConfig.Type = "oneshot";
    script = ''
      ${pkgs.libnotify}/bin/notify-send "Workspace OS" "The shell stopped after 3 crashes. Ctrl+Alt+T opens a terminal."
    '';
  };

  # Reads the keyboards as root and serves key events on /run/wos-keys/keys.sock,
  # which only the wos-keys group can open.
  systemd.services.wos-keysd = {
    description = "Workspace OS keys daemon";
    wantedBy = [ "multi-user.target" ];
    environment.UV_THREADPOOL_SIZE = "16";
    serviceConfig = {
      ExecStart = "${wos.wos-shell}/bin/wos-keysd";
      RuntimeDirectory = "wos-keys";
      Group = "wos-keys";
      UMask = "0007";
      Restart = "always";
      RestartSec = 1;
    };
  };

  users.groups.wos-keys.members = [ "wos" ];
}

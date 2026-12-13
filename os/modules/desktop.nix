# Plasma 6 on Wayland, signed in automatically as wos, set up for the shell:
# no panels, a plain dark desktop, the Win key and Plasma's shortcuts out of the way.
{ pkgs, ... }:
let
  lookandfeel = pkgs.callPackage ../pkgs/lookandfeel { };
  kwriteconfig = "${pkgs.kdePackages.kconfig}/bin/kwriteconfig6";
in
{
  services.desktopManager.plasma6.enable = true;
  services.displayManager = {
    sddm.enable = true;
    sddm.wayland.enable = true;
    autoLogin = { enable = true; user = "wos"; };
    defaultSession = "plasma";
  };

  environment.systemPackages = [ lookandfeel ];

  environment.etc."xdg/kdeglobals".text = ''
    [KDE]
    LookAndFeelPackage=org.wos.desktop
  '';

  # Meta alone does nothing (the shell owns the Win key); no zoom on Meta+wheel.
  environment.etc."xdg/kwinrc".text = ''
    [ModifierOnlyShortcuts]
    Meta=

    [Plugins]
    zoomEnabled=false
  '';

  # Rules are matched in Order; the first rule that sets a property wins.
  # The shell's windows all have WM_CLASS workspace-os: the overlay and the launcher
  # are told apart by title. Focus stealing prevention off lets the shell raise itself.
  environment.etc."xdg/kwinrulesrc".text = ''
    [General]
    Order=wos-overlay,wos-launcher,wos-shell

    [wos-overlay]
    Description=Workspace OS overlay
    title=wos-overlay
    titlematch=1
    above=true
    aboverule=2
    skipswitcher=true
    skipswitcherrule=2
    skiptaskbar=true
    skiptaskbarrule=2
    decorationpolicy=none
    decorationpolicyrule=2

    [wos-launcher]
    Description=Workspace OS launcher
    title=wos-launcher
    titlematch=1
    above=true
    aboverule=2
    skipswitcher=true
    skipswitcherrule=2
    skiptaskbar=true
    skiptaskbarrule=2
    decorationpolicy=none
    decorationpolicyrule=2
    fsplevel=0
    fsplevelrule=2

    [wos-shell]
    Description=Workspace OS shell
    wmclass=workspace-os
    wmclassmatch=1
    fsplevel=0
    fsplevelrule=2
  '';

  # Plasma reads global shortcuts only from ~/.config/kglobalshortcutsrc (never /etc/xdg),
  # so they're written there on every sign-in, before KWin starts. KRunner, the display
  # switcher (Meta+P) and Meta+L are freed for the shell; Ctrl+Alt+T keeps Konsole.
  environment.etc."xdg/plasma-workspace/env/wos-shortcuts.sh".text = ''
    ${kwriteconfig} --file kglobalshortcutsrc --group services --group org.kde.krunner.desktop --key _launch none
    ${kwriteconfig} --file kglobalshortcutsrc --group services --group org.kde.kscreen.desktop --key ShowOSD none
    ${kwriteconfig} --file kglobalshortcutsrc --group ksmserver --key "Lock Session" "$(printf 'none,Meta+L\tScreensaver,Lock Session')"
    ${kwriteconfig} --file kglobalshortcutsrc --group services --group org.kde.konsole.desktop --key _launch Ctrl+Alt+T
  '';
}

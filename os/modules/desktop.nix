# Plasma 6 on Wayland, signed in automatically as wos.
{ ... }:
{
  services.desktopManager.plasma6.enable = true;
  services.displayManager = {
    sddm.enable = true;
    sddm.wayland.enable = true;
    autoLogin = { enable = true; user = "wos"; };
    defaultSession = "plasma";
  };
}

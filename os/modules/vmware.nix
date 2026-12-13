# VMware guest tools and the Windows shared folder at ~/Windows.
{ ... }:
{
  virtualisation.vmware.guest.enable = true;
  programs.fuse.userAllowOther = true;

  fileSystems."/home/wos/Windows" = {
    device = ".host:/Windows";
    fsType = "fuse./run/current-system/sw/bin/vmhgfs-fuse";
    options = [ "umask=22" "uid=1000" "gid=100" "allow_other" "auto_unmount" "nofail" "x-systemd.automount" ];
  };
}

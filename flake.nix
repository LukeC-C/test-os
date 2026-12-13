{
  description = "Workspace OS: the NixOS VM and the shell that runs on it";

  # One input only: github: refs aren't reachable from every build machine.
  inputs.nixpkgs.url = "tarball+https://channels.nixos.org/nixos-26.11/nixexprs.tar.xz";

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      lib = nixpkgs.lib;
      unfree = { lib, ... }: {
        nixpkgs.config.allowUnfreePredicate = pkg:
          builtins.elem (lib.getName pkg) [ "google-chrome" "discord" "discord-unwrapped" "steam" "steam-unwrapped" "steam-original" ];
      };
      mkHost = modules: lib.nixosSystem {
        inherit system;
        specialArgs = { inherit self; };
        modules = [ ./os/hosts/vm unfree ] ++ modules;
      };
      wos = nixpkgs.legacyPackages.${system}.callPackage ./os/pkgs/wos.nix { };
    in
    {
      packages.${system} = {
        inherit (wos) wos-ui wos-shell;
        default = wos.wos-shell;
      };

      # The full system: Plasma set up for the shell, the shell and keys daemon, the apps.
      nixosConfigurations.wos-vm = mkHost [
        ./os/modules/base.nix
        ./os/modules/desktop.nix
        ./os/modules/vmware.nix
        ./os/modules/shell.nix
        ./os/modules/apps.nix
        ./os/modules/update.nix
      ];

      nixosConfigurations.wos-riskcheck = mkHost [
        ./os/modules/base.nix
        ./os/modules/desktop.nix
        ./os/modules/vmware.nix
        ./os/modules/riskcheck.nix
      ];
    };
}

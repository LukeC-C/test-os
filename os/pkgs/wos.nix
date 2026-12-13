# The shell UI (prototype/) and the Electron shell (shell/), built from this repo.
{ lib, buildNpmPackage, makeWrapper, electron, nodejs }:
let
  fs = lib.fileset;
  version = "0.1.0";

  wos-ui = buildNpmPackage {
    pname = "wos-ui";
    inherit version;
    src = ../../prototype;
    npmDepsHash = "sha256-Hz2IeW3FfwiD3dAVs/+epnlv3AlAyaT8P0tAjg2TWfY=";
    installPhase = ''
      runHook preInstall
      mkdir -p $out
      cp -r dist $out/dist
      runHook postInstall
    '';
  };

  wos-shell = buildNpmPackage {
    pname = "wos-shell";
    inherit version;
    # The shell bundles a few modules from prototype/src (the workspace ids).
    src = fs.toSource { root = ../..; fileset = fs.unions [ ../../shell ../../prototype/src ]; };
    sourceRoot = "source/shell";
    npmDepsHash = "sha256-KD6YjRNRfOV/0gCaFSz4/0DwNd1U0bSCyTkbkWndMis=";
    env.ELECTRON_SKIP_BINARY_DOWNLOAD = "1";
    nativeBuildInputs = [ makeWrapper ];
    # Only the bundles: the npm build script also builds the prototype, which wos-ui does.
    buildPhase = ''
      runHook preBuild
      node build.mjs
      runHook postBuild
    '';
    # Electron takes its window class from the app's package.json, so the wrapper
    # launches the directory: the windows get WM_CLASS workspace-os (the KWin rules match it).
    installPhase = ''
      runHook preInstall
      mkdir -p $out/lib/wos
      cp dist/main.js dist/preload.js dist/keysd.js $out/lib/wos/
      cat > $out/lib/wos/package.json <<JSON
      {"name": "workspace-os", "productName": "Workspace OS", "version": "${version}", "main": "main.js"}
      JSON
      makeWrapper ${electron}/bin/electron $out/bin/wos-shell \
        --add-flags "--ozone-platform=x11 $out/lib/wos" \
        --set WOS_UI_DIR ${wos-ui}/dist
      makeWrapper ${nodejs}/bin/node $out/bin/wos-keysd --add-flags $out/lib/wos/keysd.js
      runHook postInstall
    '';
    passthru.ui = wos-ui;
    meta.mainProgram = "wos-shell";
  };
in
{ inherit wos-ui wos-shell; }

{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/23bf3288d87fd6d46b0f2ef6e7050b770839f5d6";

  outputs = { nixpkgs, ... }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs { inherit system; };
    in
    {
      devShells.${system}.default = pkgs.mkShell {
        packages = [
          pkgs.nodejs_24
          pkgs.git
          pkgs.chromium
          pkgs.dejavu_fonts
        ];
        env = {
          CHROMIUM_PATH = "${pkgs.chromium}/bin/chromium";
        };
      };
    };
}

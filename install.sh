#!/bin/sh
# Installs or updates Clefling for the current user. No root, no packages.
#
#   curl -fsSL https://raw.githubusercontent.com/DanSaren/clefling/main/install.sh | sh
#
# Remove it again with:  clefling --uninstall
set -eu

BASE="${CLEFLING_URL:-https://github.com/DanSaren/clefling/releases/latest/download}"
FILE=Clefling-linux-x86_64.AppImage
DATA="${XDG_DATA_HOME:-$HOME/.local/share}"
APP="$DATA/clefling"
BIN="$HOME/.local/bin"

say() { printf '%s\n' "$*"; }
fail() { printf 'Clefling: %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = Linux ] || fail "this script is for Linux. For Windows, get the installer from the releases page."
[ "$(uname -m)" = x86_64 ] || fail "there is no build for $(uname -m) yet. The web version works everywhere: https://dansaren.github.io/clefling/"
command -v curl >/dev/null || fail "curl is needed."

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT INT TERM

say "Downloading Clefling (about 90 MB) ..."
curl -fL --progress-bar -o "$work/$FILE" "$BASE/$FILE" || fail "the download failed."
curl -fsSL -o "$work/SHA256SUMS" "$BASE/SHA256SUMS" || fail "the checksums could not be fetched."
(cd "$work" && grep " $FILE\$" SHA256SUMS | sha256sum -c - >/dev/null) || fail "the download is damaged. Please try again."

# Unpacked, it starts faster and does not need FUSE.
say "Unpacking ..."
chmod +x "$work/$FILE"
(cd "$work" && "./$FILE" --appimage-extract >/dev/null) || fail "the package could not be unpacked."
mkdir -p "$DATA" "$BIN" "$DATA/applications" "$DATA/icons/hicolor/512x512/apps"
rm -rf "$APP.new"
mv "$work/squashfs-root" "$APP.new"
rm -rf "$APP"
mv "$APP.new" "$APP"

cat > "$BIN/clefling" <<EOF
#!/bin/sh
if [ "\${1:-}" = --uninstall ]; then
  rm -rf "$APP" "$DATA/applications/clefling.desktop" "$DATA/icons/hicolor/512x512/apps/clefling.png" "$BIN/clefling"
  echo "Clefling is removed. Your progress stays in $DATA/io.github.dansaren.clefling"
  exit 0
fi
# The bundled audio plugins are only found when the package knows where it is.
export APPDIR="$APP"
exec "$APP/AppRun" "\$@"
EOF
chmod +x "$BIN/clefling"
cp "$APP/clefling.png" "$DATA/icons/hicolor/512x512/apps/clefling.png" 2>/dev/null || true
cat > "$DATA/applications/clefling.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Clefling
Comment=Learn to read sheet music by placing the notes yourself
Exec=$BIN/clefling
Icon=clefling
Categories=Education;Music;
Terminal=false
EOF
command -v update-desktop-database >/dev/null && update-desktop-database "$DATA/applications" 2>/dev/null || true

say "Done. Start Clefling from your menu, or run: $BIN/clefling"

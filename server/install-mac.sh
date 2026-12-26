#!/bin/bash
# 맥에 한컵사주 로그 서버를 설치해 늘 켜져 있게 한다. 다시 실행하면 최신 코드로 갱신한다. 기록은 지우지 않는다.
#   server/install-mac.sh            설치, 갱신
#   server/install-mac.sh password   어드민 비밀번호 정하기, 바꾸기 (로그인한 기기가 모두 풀린다)
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

LABEL=games.saju.server PORT=8790
APP="$HOME/Library/Application Support/saju" PLIST="$HOME/Library/LaunchAgents/$LABEL.plist" ME="gui/$(id -u)"
JH="$(/usr/libexec/java_home -v 17+ 2>/dev/null)" || { echo "Java 17 이상이 필요합니다: brew install --cask temurin@21"; exit 1; }

up() { curl -fsS --noproxy '*' -m 3 "http://127.0.0.1:$PORT/saju/health" 2>/dev/null | grep -q hancup-saju; }
stop() { launchctl bootout "$ME/$LABEL" 2>/dev/null || true; for _ in $(seq 20); do up || return 0; sleep 0.5; done; }
start() {
  for _ in 1 2 3 4 5; do launchctl bootstrap "$ME" "$PLIST" 2>/dev/null && break; sleep 1; done
  for _ in $(seq 30); do up && return 0; sleep 1; done
  return 1
}

mkdir -p "$APP/data" "$(dirname "$PLIST")"; chmod 700 "$APP/data"
if [ "${1:-}" = password ]; then
  DATA="$APP/data" "$JH/bin/java" -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 server/Saju.java password
fi

echo "1/3 설치"
# macOS는 백그라운드 프로그램이 문서 폴더를 읽지 못하게 막으므로 사본으로 돌린다
cp server/Saju.java "$APP/"
cat > "$PLIST" <<PLIST_END
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>$JH/bin/java</string><string>-Xmx128m</string><string>-Dfile.encoding=UTF-8</string><string>-Dstdout.encoding=UTF-8</string>
    <string>Saju.java</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    <key>PORT</key><string>$PORT</string>
    <key>DATA</key><string>$APP/data</string>
  </dict>
  <key>WorkingDirectory</key><string>$APP</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>15</integer>
  <key>StandardOutPath</key><string>$APP/server.log</string>
  <key>StandardErrorPath</key><string>$APP/server.log</string>
</dict></plist>
PLIST_END

echo "2/3 켜지는지 확인"
stop
start || { echo "서버가 켜지지 않았습니다. 마지막 기록:"; tail -n 20 "$APP/server.log"; exit 1; }

echo "3/3 밖에서 접속할 주소 열기"
TS="$(command -v tailscale || true)"; [ -n "$TS" ] || TS=/Applications/Tailscale.app/Contents/MacOS/Tailscale
[ -x "$TS" ] || { echo "Tailscale이 없습니다: brew install --cask tailscale-app"; exit 1; }
"$TS" funnel --bg --set-path /saju "http://127.0.0.1:$PORT/saju"   # 같은 주소의 /api 는 한입 게임이 쓴다
[ -s "$APP/data/password.txt" ] || echo "어드민 비밀번호가 아직 없습니다: server/install-mac.sh password"
echo "끝났습니다. 어드민: https://nailseong.github.io/saju/admin.html"

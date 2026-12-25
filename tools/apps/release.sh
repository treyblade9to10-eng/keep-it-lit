#!/bin/bash
# Build the apps, push the site, upload a release, check the downloads. Usage: tools/apps/release.sh 1.3.0 "notes"
set -e; cd "$(dirname "$0")/../.."; V=$1; OUT=$PWD/../.openclaw/tmp/kil/dist; export TF=$PWD/../.openclaw/credentials/github-token; A=repos/treyblade9to10-eng/keep-it-lit/releases
python3 tools/apps/build.py $V "$OUT" >/dev/null 2>&1; echo built $V; git add -A; git commit -qm "$V: $2" || true
git -c credential.helper= -c credential.helper='!f(){ echo username=x-access-token; echo "password=$(tr -d "\n" < "$TF")"; }; f' push -q origin main; git status -sb | head -1
C=$(mktemp -p "$OUT"); trap 'rm -f "$C"' EXIT; printf 'header = "Authorization: Bearer %s"\n' "$(tr -d '\n' < $TF)" > $C
ID=$(python3 -c 'import json,sys;print(json.dumps(dict(tag_name="v"+sys.argv[1],target_commitish="main",name="KEEP IT LIT "+sys.argv[1],body=sys.argv[2],draft=True)))' "$V" "$2" | curl -s -K $C https://api.github.com/$A -d @- | python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')
cd "$OUT"; F="KeepItLit-Windows.zip KeepItLit-Mac.zip KeepItLit-Mac-Intel.zip KeepItLit-Android.apk"; for f in $F; do curl -s --retry 4 --retry-all-errors --fail -K $C -H "Content-Type: application/octet-stream" --data-binary @$f "https://uploads.github.com/$A/$ID/assets?name=$f" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["name"],d["state"])'; done
curl -s -K $C -X PATCH https://api.github.com/$A/$ID -d '{"draft":false,"make_latest":"true"}' | grep -m1 '"draft"'
for f in $F; do [ "$(curl -sL https://github.com/treyblade9to10-eng/keep-it-lit/releases/download/v$V/$f | sha256sum)" = "$(sha256sum < $f)" ] && echo "OK $f" || echo "BAD $f"; done
curl -sI https://github.com/treyblade9to10-eng/keep-it-lit/releases/latest | grep -i ^location

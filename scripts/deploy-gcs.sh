#!/bin/sh
# Uploads build/ to the site bucket behind the shared load balancer, the way
# bifrostwallet.com-v3 deploys: content-hashed files first, pages last, then
# fixes the metadata of files whose bytes did not change, removes files the
# build no longer has (old hashed stylesheets stay, so a cached page never
# points at a missing one), sets the backend bucket's response headers,
# compression and CDN, and clears only this host's CDN cache.
#
# Usage:
#   DEPLOY_BUCKET=gs://… BACKEND_BUCKET=… URL_MAP=… SITE_HOST=docs.example.com \
#     ./scripts/deploy-gcs.sh
set -eu

: "${DEPLOY_BUCKET:?DEPLOY_BUCKET is required, e.g. gs://docs-bucket}"
: "${BACKEND_BUCKET:?BACKEND_BUCKET is required: the backend bucket of the load balancer}"
: "${URL_MAP:?URL_MAP is required: the URL map of the load balancer}"
: "${SITE_HOST:?SITE_HOST is required, e.g. docs.bifrostwallet.com}"
SOURCE="${SOURCE:-build}"
DEPLOY_FILES="${DEPLOY_FILES:-dist-node}"
PLAN="$DEPLOY_FILES/upload-plan.tsv"
PYTHON="${PYTHON:-$(command -v python3 || gcloud info --format='value(basic.python_location)')}"
if [ ! -x "$PYTHON" ]; then
  echo "No Python found on PATH or through gcloud info." >&2
  exit 1
fi

for file in "$PLAN" "$DEPLOY_FILES/response-headers.txt" "$DEPLOY_FILES/kept-on-deploy.txt"; do
  if [ ! -f "$file" ]; then
    echo "$file not found; run the build first." >&2
    exit 1
  fi
done

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
tab="$(printf '\t')"

group=0
previous=""
while IFS="$tab" read -r file cache_control content_type; do
  if [ "$cache_control$tab$content_type" != "$previous" ]; then
    group=$((group + 1))
    previous="$cache_control$tab$content_type"
    printf '%s\n%s\n' "$cache_control" "$content_type" > "$stage/$group.meta"
  fi
  mkdir -p "$stage/$group/$(dirname "$file")"
  cp -p "$SOURCE/$file" "$stage/$group/$file"
done < "$PLAN"

n=1
while [ "$n" -le "$group" ]; do
  cache_control="$(sed -n 1p "$stage/$n.meta")"
  content_type="$(sed -n 2p "$stage/$n.meta")"
  echo "Uploading group $n ($cache_control${content_type:+, $content_type})"
  set -- --recursive --checksums-only --cache-control="$cache_control"
  if [ -n "$content_type" ]; then
    set -- "$@" --content-type="$content_type"
  fi
  gcloud storage rsync "$@" "$stage/$n" "$DEPLOY_BUCKET"
  n=$((n + 1))
done

gcloud storage objects list "$DEPLOY_BUCKET/**" --raw --format=json > "$stage/objects.json"
"$PYTHON" -I - "$PLAN" "$DEPLOY_FILES/kept-on-deploy.txt" "$stage/objects.json" "$DEPLOY_BUCKET" "$stage" <<'PY'
import json, re, sys
plan_path, kept_path, objects_path, bucket, stage = sys.argv[1:6]
plan = {}
for line in open(plan_path, encoding="utf-8"):
    file, cache_control, content_type = line.rstrip("\n").split("\t")
    plan[file] = (cache_control, content_type)
kept = re.compile(open(kept_path, encoding="utf-8").read().strip())
updates, stale = {}, []
for item in json.load(open(objects_path, encoding="utf-8")):
    name = item["name"]
    if name not in plan:
        if not kept.search(name):
            stale.append(name)
        continue
    cache_control, content_type = plan[name]
    if item.get("cacheControl") != cache_control or (content_type and item.get("contentType") != content_type):
        updates.setdefault(plan[name], []).append(name)
for index, ((cache_control, content_type), names) in enumerate(updates.items()):
    with open(f"{stage}/update-{index}.txt", "w", encoding="utf-8") as out:
        out.write("".join(f"{bucket}/{name}\n" for name in names))
    with open(f"{stage}/update-{index}.meta", "w", encoding="utf-8") as out:
        out.write(f"{cache_control}\n{content_type}\n")
with open(f"{stage}/stale.txt", "w", encoding="utf-8") as out:
    out.write("".join(f"{bucket}/{name}\n" for name in stale))
print(f"{sum(len(names) for names in updates.values())} objects need metadata, {len(stale)} are stale")
PY

for list in "$stage"/update-*.txt; do
  [ -f "$list" ] || continue
  meta="${list%.txt}.meta"
  set -- --cache-control="$(sed -n 1p "$meta")"
  content_type="$(sed -n 2p "$meta")"
  if [ -n "$content_type" ]; then
    set -- "$@" --content-type="$content_type"
  fi
  gcloud storage objects update --read-paths-from-stdin "$@" < "$list"
done

if [ -s "$stage/stale.txt" ]; then
  echo "Removing files the build no longer has:"
  cat "$stage/stale.txt"
  gcloud storage rm --read-paths-from-stdin < "$stage/stale.txt"
fi

echo "Updating backend bucket $BACKEND_BUCKET"
set --
while IFS= read -r header; do
  [ -n "$header" ] && set -- "$@" "--custom-response-header=$header"
done < "$DEPLOY_FILES/response-headers.txt"
gcloud compute backend-buckets update "$BACKEND_BUCKET" "$@" \
  --enable-cdn --cache-mode=USE_ORIGIN_HEADERS --compression-mode=AUTOMATIC

echo "Invalidating the CDN cache for $SITE_HOST/*"
gcloud compute url-maps invalidate-cdn-cache "$URL_MAP" --host="$SITE_HOST" --path="/*" --global --async

echo "Deployed to $DEPLOY_BUCKET"

#!/bin/bash
# shellcheck disable=SC2015 # "test && ok || bad" is safe here: ok and bad always succeed
# Checks the homepage as served (tokensbeat/tokensbeat.github.io#16): every page in the sitemap, the pages it does not
# list, the trailing-slash and 404 rules GitHub Pages had, the headers, caching and compression, and www's redirect.
# Prints a line per check and "N passed, M failed"; exits 1 if any failed. Read-only: GET and HEAD.
#
#   check-site.sh [--connect <host:port>] [--direct] <site origin> [<www origin>]
#     <site origin>      https://tokensbeat.com (the public site), or http://tokensbeat.com with --connect
#     <www origin>       https://www.tokensbeat.com: checks its 301 to the site, path and query kept
#     --connect h:p      sends every request to h:p whatever the name (curl --connect-to): nginx on the host itself
#                        (127.0.0.1:25390), or the rehearsal's
#     --direct           no proxy (curl --noproxy '*'): from Beijing, the route a visitor in mainland China takes
set -uo pipefail
export LC_ALL=C

CURL=(curl -sS --max-time 30)
while [ $# -gt 0 ]; do
  case "$1" in
    --connect) CURL+=(--connect-to "::$2"); shift 2 ;;
    --direct) CURL+=(--noproxy '*'); shift ;;
    -*) echo "check-site: unknown option $1" >&2; exit 2 ;;
    *) break ;;
  esac
done
SITE=${1:-}
WWW=${2:-}
[[ $SITE =~ ^https?://[a-z0-9.-]+(:[0-9]+)?$ ]] || { echo "usage: check-site.sh [--connect h:p] [--direct] <site origin> [<www origin>]" >&2; exit 2; }

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
pass=0
fail=0
ok() { pass=$((pass + 1)); echo "[ok]   $*"; }
bad() { fail=$((fail + 1)); echo "[FAIL] $*"; }

# GET $1 (a path), headers to $work/h, body to $work/b; prints the status.
get() { "${CURL[@]}" -o "$work/b" -D "$work/h" -w '%{http_code}' "${@:2}" "$SITE$1" 2>"$work/e" || echo "000 $(head -c 200 "$work/e")"; }
header() { grep -i "^$1:" "$work/h" | head -n1 | cut -d: -f2- | sed 's/^ //; s/\r$//'; }

# The headers every answer of the site carries; $1 names the answer. The policy is the pages' own (their <meta>),
# plus frame-ancestors 'none' unless it says frame-ancestors itself; the referrer policy is the pages' own.
headers_ok() {
  local what=$1 csp
  csp=$(header content-security-policy)
  if [ -n "$POLICY" ] && [ "$csp" = "$HEADER_POLICY" ]; then :; else bad "$what: Content-Security-Policy is '$csp'"; return; fi
  [ -n "$REFERRER" ] && [ "$(header referrer-policy)" = "$REFERRER" ] || { bad "$what: Referrer-Policy is '$(header referrer-policy)' (the pages': '$REFERRER')"; return; }
  [ "$(header x-content-type-options)" = nosniff ] || { bad "$what: no X-Content-Type-Options: nosniff"; return; }
  ok "$what: the policy, the referrer policy and nosniff"
}

# The homepage first: its <meta> policy is what every header must say.
code=$(get /)
# Cloudflare, in front of the public name, drops the ETag of the pages it may add its visitor counter to, and lets
# browsers keep any .js answer for four hours (the zone's setting), a 404 too.
CF=
[ "$(header server)" = cloudflare ] && CF=1
POLICY=$(sed -n 's/.*<meta http-equiv="Content-Security-Policy" content="\([^"]*\)" \/>.*/\1/p' "$work/b" | head -n1)
REFERRER=$(sed -n 's/.*<meta name="referrer" content="\([^"]*\)" \/>.*/\1/p' "$work/b" | head -n1)
cp "$work/b" "$work/home.html"
HEADER_POLICY="$POLICY; frame-ancestors 'none'"
if tr ';' '\n' <<<"$POLICY" | awk 'tolower($1) == "frame-ancestors" { f = 1 } END { exit !f }'; then HEADER_POLICY=$POLICY; fi
if [ "$code" = 200 ] && [[ $(header content-type) == text/html* ]] && [ -n "$POLICY" ]; then ok "/ 200 text/html, with its policy"; else bad "/ answered $code $(header content-type)"; fi
headers_ok /
[ "$(header cache-control)" = no-cache ] && ok "/ Cache-Control: no-cache" || bad "/ Cache-Control is '$(header cache-control)'"
if [ -n "$(header etag)" ]; then ok "/ has an ETag"; elif [ -n "$CF" ]; then ok "/ has no ETag: Cloudflare drops it"; else bad "/ has no ETag"; fi

# Every page the sitemap lists, by its path on this origin (the sitemap names https://tokensbeat.com, and nothing else).
code=$(get /sitemap.xml)
grep -o '<loc>[^<]*</loc>' "$work/b" | sed 's,<loc>,,; s,</loc>,,' >"$work/locs"
sed -n 's,^https://tokensbeat\.com/,/,p' "$work/locs" >"$work/pages"
n=$(wc -l <"$work/pages")
if [ "$code" = 200 ] && [ "$n" -gt 0 ] && [ "$n" = "$(wc -l <"$work/locs")" ]; then ok "/sitemap.xml 200, $n pages"; else bad "/sitemap.xml answered $code with $n pages of https://tokensbeat.com among $(wc -l <"$work/locs")"; fi
failed_pages=0
while IFS= read -r p; do
  c=$(get "$p")
  if [ "$c" != 200 ] || [[ $(header content-type) != text/html* ]] || [ "$(header content-security-policy)" != "$HEADER_POLICY" ]; then
    bad "$p answered $c $(header content-type)"
    failed_pages=$((failed_pages + 1))
  fi
done <"$work/pages"
[ "$failed_pages" = 0 ] && ok "every page of the sitemap: 200 text/html with the policy ($n)"

# Pages the sitemap does not list, and the other files.
for p in /legal/admin-compliance/ /zh/legal/admin-compliance/ /404.html /robots.txt /favicon.svg; do
  c=$(get "$p")
  [ "$c" = 200 ] && ok "$p 200" || bad "$p answered $c"
done
"${CURL[@]}" "$SITE/robots.txt" | grep -q '^Sitemap: https://tokensbeat.com/sitemap.xml$' && ok "robots.txt names the sitemap" || bad "robots.txt names no sitemap"
if "${CURL[@]}" "$SITE/robots.txt" | grep -qi '^User-agent: Baiduspider'; then bad "robots.txt turns Baidu away: Cloudflare adds its own lines"; else ok "robots.txt turns no search engine away"; fi
c=$(get /status.json)
if [ "$c" = 200 ] && grep -q '"generated_at"' "$work/b" && [ "$(header cache-control)" = no-cache ]; then ok "/status.json 200, no-cache ($(grep -o '"generated_at": "[^"]*"' "$work/b"))"; else bad "/status.json answered $c, Cache-Control '$(header cache-control)'"; fi

# The trailing slash, as GitHub Pages: a 301 to the folder's address, the query kept; the Location says the path only.
for pair in "/pricing|/pricing/" "/pricing?ref=x|/pricing/?ref=x" "/zh|/zh/" "/docs|/docs/" "/legal/terms|/legal/terms/"; do
  from=${pair%%|*} to=${pair##*|}
  c=$(get "$from")
  loc=$(header location)
  if [ "$c" = 301 ] && { [ "$loc" = "$to" ] || [ "$loc" = "$SITE$to" ]; }; then ok "$from 301 -> $to"; else bad "$from answered $c -> '$loc', not 301 -> $to"; fi
done

# A missing address: 404.html with status 404 (its first script sends an old Vue address where it lives now), never
# cached; a folder without a page is a 404 too (not nginx's 403).
for p in /no-such-page /assets/no-such-file.js /assets/ /keys; do
  c=$(get "$p")
  cache=$(header cache-control)
  if [ -n "$CF" ] && [ "$cache" = max-age=14400 ]; then cache=no-cache; fi
  if [ "$c" = 404 ] && grep -q 'var to=' "$work/b" && [ "$cache" = no-cache ]; then ok "$p 404 with 404.html"; else bad "$p answered $c (404.html: $(grep -c 'var to=' "$work/b"), Cache-Control '$(header cache-control)')"; fi
done
headers_ok "a 404"

# The hashed files: a year, immutable; compressed when asked.
asset=$(grep -o '/assets/[^"]*\.js' "$work/home.html" | head -n1)
css=$(grep -o '/assets/[^"]*\.css' "$work/home.html" | head -n1)
c=$(get "$asset")
if [ -n "$asset" ] && [ "$c" = 200 ] && [ "$(header cache-control)" = "public, max-age=31536000, immutable" ] && [[ $(header content-type) == application/javascript* ]]; then ok "$asset 200, immutable for a year, application/javascript"; else bad "${asset:-no script in /} answered $c, Cache-Control '$(header cache-control)', $(header content-type)"; fi
c=$(get "$css" -H 'Accept-Encoding: gzip')
if [ -n "$css" ] && [ "$c" = 200 ] && [ "$(header content-encoding)" = gzip ]; then ok "$css gzip"; else bad "${css:-no stylesheet in /} answered $c, Content-Encoding '$(header content-encoding)'"; fi
c=$(get / -H 'Accept-Encoding: gzip')
[ "$c" = 200 ] && [ "$(header content-encoding)" = gzip ] && ok "/ gzip" || bad "/ answered $c, Content-Encoding '$(header content-encoding)'"
c=$("${CURL[@]}" -o /dev/null -w '%{http_code}' -I "$SITE/")
[ "$c" = 200 ] && ok "HEAD / 200" || bad "HEAD / answered $c"

if [ -n "$WWW" ]; then
  c=$("${CURL[@]}" -o /dev/null -D "$work/h" -w '%{http_code}' "$WWW/pricing/?ref=x")
  loc=$(header location)
  if [ "$c" = 301 ] && [ "$loc" = "https://tokensbeat.com/pricing/?ref=x" ]; then ok "www: 301 -> $loc"; else bad "www answered $c -> '$loc'"; fi
fi

echo "$pass passed, $fail failed"
[ "$fail" = 0 ]

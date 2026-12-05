#!/usr/bin/env bash
# build/publish.sh —— 一条命令把 xiuxian-life 推到 GitHub，并开启 Pages
#
# 用法：
#   GITHUB_USER=你的用户名 REPO=xiuxian-life TOKEN=ghp_xxx bash build/publish.sh
#
# TOKEN 需要 repo 权限（fine-grained token 勾 Contents: Read/Write + Pages: Read/Write + Administration: Read/Write；
# 经典 token 勾 repo + workflow 即可）。脚本不会把 token 写进 .git/config。
set -euo pipefail

: "${GITHUB_USER:?需要 GITHUB_USER（你的 GitHub 用户名）}"
: "${TOKEN:?需要 TOKEN（GitHub Personal Access Token）}"
REPO="${REPO:-xiuxian-life}"
BRANCH="main"
API="https://api.github.com"

cd "$(dirname "$0")/.."

echo "==> 1/4 检查本地提交"
git rev-parse --verify "$BRANCH" >/dev/null
echo "    当前提交：$(git log --oneline -1)"

echo "==> 2/4 在 GitHub 上创建仓库 $GITHUB_USER/$REPO（已存在则跳过）"
code=$(curl -s -o /tmp/gh_repo.json -w "%{http_code}" \
  -X POST "$API/user/repos" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -H "User-Agent: xiuxian-life" \
  -d "{\"name\":\"$REPO\",\"description\":\"修真一世 · 修仙人生模拟器 | 零依赖单页，五洲二十三宗七十五人\",\"private\":false,\"has_issues\":true,\"has_wiki\":false}")
case "$code" in
  201) echo "    已创建";;
  422) echo "    仓库已存在，继续";;
  401|403) echo "    token 无效或权限不足（HTTP $code）"; cat /tmp/gh_repo.json; exit 1;;
  *)   echo "    创建返回 HTTP $code"; cat /tmp/gh_repo.json; exit 1;;
esac

echo "==> 3/4 推送 $BRANCH 分支"
git remote remove origin 2>/dev/null || true
git push "https://x-access-token:$TOKEN@github.com/$GITHUB_USER/$REPO.git" "$BRANCH:$BRANCH"
git remote add origin "https://github.com/$GITHUB_USER/$REPO.git"
git branch --set-upstream-to="origin/$BRANCH" "$BRANCH" >/dev/null 2>&1 || true
echo "    已推送"

echo "==> 4/4 开启 GitHub Pages（源：$BRANCH / 根目录）"
curl -s -o /dev/null -w "    Pages 配置 HTTP %{http_code}\n" \
  -X POST "$API/repos/$GITHUB_USER/$REPO/pages" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -H "User-Agent: xiuxian-life" \
  -d "{\"source\":{\"branch\":\"$BRANCH\",\"path\":\"/\"}}" || true

echo
echo "仓库： https://github.com/$GITHUB_USER/$REPO"
echo "在线： https://$GITHUB_USER.github.io/$REPO/   （首次发布要等 1~2 分钟）"

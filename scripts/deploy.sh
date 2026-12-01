#!/usr/bin/env bash
# Déploie une app sur un environnement CapRover.
#
# Usage : scripts/deploy.sh <staging|prod> <back|front|all>
#
# Chaque environnement est lié à une branche, jamais à des commits locaux :
#   staging : origin/test -> staging-nuit-encre-{back,front}
#   prod    : origin/main -> nuit-encre-{back,front}
# `main` n'accepte que des commits déjà verts sur `test` (ruleset GitHub) :
# la prod ne reçoit donc que ce qui a été vérifié par la CI et essayé en préprod.
set -euo pipefail

env="${1:?usage: $0 <staging|prod> <back|front|all>}"
target="${2:?usage: $0 <staging|prod> <back|front|all>}"

case "$env" in
    staging) ref="origin/test"; prefix="staging-nuit-encre" ;;
    prod) ref="origin/main"; prefix="nuit-encre" ;;
    *) echo "environnement inconnu : $env (staging ou prod)" >&2; exit 1 ;;
esac

case "$target" in
    back) apps=(back) ;;
    front) apps=(front) ;;
    all) apps=(back front) ;;
    *) echo "cible inconnue : $target (back, front ou all)" >&2; exit 1 ;;
esac

cd "$(git rev-parse --show-toplevel)"

git fetch --quiet origin "${ref#origin/}"
echo "Déploiement $env : $ref ($(git log -1 --format='%h %s' "$ref"))"

for app in "${apps[@]}"; do
    case "$app" in
        back) dir="backend" ;;
        front) dir="frontend" ;;
    esac
    out="/tmp/nuit-encre-${env}-${app}.tar"
    scripts/caprover-archive.sh "$dir" "$ref" "$out"
    caprover deploy -a "${prefix}-${app}" -t "$out"
done

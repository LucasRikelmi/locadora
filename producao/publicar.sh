#!/bin/sh
# Constrói e sobe a versão desta pasta, e agenda a restauração diária da demonstração.
set -eu
cd "$(dirname "$(readlink -f "$0")")"
export DOMINIO="${DOMINIO:-locadora.lucasrikelmi.dev}"
# Uma imagem por vez: a máquina tem 1 GB.
docker compose build api
docker compose build web
docker compose up -d --wait
docker image prune -f >/dev/null
echo "0 7 * * * root $PWD/restaurar-demo.sh >/var/log/locadora-demo.log 2>&1" > /etc/cron.d/locadora-demo

#!/bin/sh
# Apaga o banco da DEMONSTRAÇÃO e recria os dados fictícios. Nunca use com dados reais.
set -eu
valor() { grep "^$1=" /opt/locadora/.env | cut -d= -f2-; }
servidor=$(valor DB_URL | cut -d/ -f3 | cut -d: -f1)
export DOMINIO="${DOMINIO:-locadora.lucasrikelmi.dev}"
compose="docker compose -f $(dirname "$(readlink -f "$0")")/docker-compose.yml"

$compose stop api
# Aconteça o que acontecer abaixo, a API volta ao ar.
trap '$compose up -d --wait api' EXIT
PGPASSWORD=$(valor DB_PASSWORD) docker run --rm -e PGPASSWORD postgres:16-alpine \
  psql "host=$servidor user=$(valor DB_USER) dbname=locadora_db sslmode=require" \
  -v ON_ERROR_STOP=1 -qc 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'

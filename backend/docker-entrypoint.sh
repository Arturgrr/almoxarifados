#!/bin/sh
set -e
tern migrate --migrations /app/migrations --config /app/migrations/tern.conf
exec api

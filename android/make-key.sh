#!/bin/sh
# Makes the key that signs uploads to Google Play: make-key.sh <file> <password>
set -e
[ -e "$1" ] && { echo "$1 already exists, so nothing was changed."; exit 1; }
folder=$(mktemp -d); trap 'rm -rf "$folder"' EXIT
KEY_PASSWORD="$2"; export KEY_PASSWORD
openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -nodes -subj "/CN=Whos There upload key" -keyout "$folder/key" -out "$folder/cert" 2>/dev/null
( umask 077; openssl pkcs12 -export -name upload -inkey "$folder/key" -in "$folder/cert" -out "$1" -passout env:KEY_PASSWORD )

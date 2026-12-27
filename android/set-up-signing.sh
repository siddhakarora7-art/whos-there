#!/bin/sh
# Run this once on your own computer. It makes your Google Play upload key, keeps it in your home folder,
# and stores a copy in this repository's GitHub secrets so GitHub can sign each build.
set -e
cd "$(dirname "$0")"
file="$HOME/whos-there-upload-key.p12"
[ -e "$file" ] && { echo "You already have a key at $file"; exit 1; }
stty -echo; trap 'stty echo' EXIT
printf 'Choose a password for the key (12 characters or more): '; read -r one; echo
printf 'Type it again: '; read -r two; echo
stty echo; trap - EXIT
[ "$one" = "$two" ] || { echo "Those didn't match. Nothing was made."; exit 1; }
[ ${#one} -ge 12 ] || { echo "That's too short. Nothing was made."; exit 1; }
./make-key.sh "$file" "$one"
base64 < "$file" | gh secret set UPLOAD_KEY
printf %s "$one" | gh secret set UPLOAD_KEY_PASSWORD
echo "Done. Your key is at $file. Save the password in your password manager and keep a spare copy of the file."

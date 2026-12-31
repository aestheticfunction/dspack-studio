#!/usr/bin/env bash
# GET only, for a path under the account; the account id is replaced in what it prints. ACCOUNT_ID and a read credential come from the environment.
curl -s -H "authorization: Bearer $CLOUDFLARE_API_TOKEN" "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/$1" | sed "s/$ACCOUNT_ID/<account>/g"

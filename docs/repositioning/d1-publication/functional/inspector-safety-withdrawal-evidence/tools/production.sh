#!/bin/bash
# production.sh (from the repository root): read-only production readings, GET requests only.
prod () 
{ 
    bash docs/repositioning/d1-publication/functional/interaction-readiness-evidence/tools/cf.sh c52fc021-484f-4d61-bf21-5edafece83e5;
    echo "## Endpoints (GET)";
    for p in authority authority/health models;
    do
        echo "/api/$p $(curl -s -w '\n %{http_code}' $1/api/$p)";
    done;
    A=$(curl -s https://api.cloudflare.com/client/v4/accounts | jq -r '.result[0].id');
    echo "## Authority resources (GET)";
    echo "D1 databases: $(curl -s https://api.cloudflare.com/client/v4/accounts/$A/d1/database | jq -c '[.result[]|.name]')";
    echo "Worker scripts: $(curl -s https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts | jq -c '[.result[]|.id]')"
}
prod https://composer.aesthetic-function.com

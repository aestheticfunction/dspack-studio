# O1: evidence of the pilot's provisioning

For [../O1-PROVISIONING.md](../O1-PROVISIONING.md). Cloudflare was read by GET. Account ids, the team's name, the application's tag, addresses and token values are left out. **GitHub's environment settings cannot be read from the implementer's session: the evidence is the owner's two screenshots, described in the record and not kept here,** because they show the account id.

| Path | What it holds |
|---|---|
| `run/` | The one deployment run, **failed**, with its log |
| `pilot/` | The live version, its settings (compared, not printed), the versions and their code, the gateway, Access, tokens and Workers; `signed-in.json`, what the owner read while signed in |
| `production/` | Public Composer after O1, against A7's closure |
| `tools/` | The token checker the owner ran, and the settings check |

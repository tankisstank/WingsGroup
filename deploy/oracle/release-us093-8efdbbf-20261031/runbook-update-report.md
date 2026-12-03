Updated only [oracle-vps-arm64-deployment.md](/E:/repo/WingsTravel-us093/docs/runbooks/oracle-vps-arm64-deployment.md) with the verified packaging, image ID, credentials, migration and Sharp lessons, plus dated release evidence links. Backup/restore gates and atomic cutover/rollback remain intact.

Checks passed: `bash -n` 5/5 blocks, PowerShell parser 5/5 blocks, `git diff --check`.

No SSH, deployment or production commands executed; runtime behavior remains untested. Legacy `dev` with pending or unknown migrations must stop the release.
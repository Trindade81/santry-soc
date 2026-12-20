#!/usr/bin/env python3
"""Publish read-only Wazuh SCA and Fail2Ban summaries for the dashboard."""
import json
import os
import re
import sqlite3
import subprocess
import tempfile
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path


def read_sca(db_dir):
    if not db_dir.is_dir():
        return None
    policies = []
    unreadable = 0
    for db in sorted(db_dir.glob("*.db")):
        if not re.fullmatch(r"[0-9]{3,}", db.stem):
            continue
        try:
            with closing(sqlite3.connect(db.as_uri() + "?mode=ro", uri=True, timeout=1)) as conn:
                rows = conn.execute("""
                    SELECT s.policy_id, COALESCE(p.name, s.policy_id), s.pass,
                           s.fail, s.invalid, s.end_scan
                    FROM sca_scan_info AS s
                    LEFT JOIN sca_policy AS p ON p.id = s.policy_id
                    WHERE s.end_scan > 0
                    ORDER BY s.policy_id
                """).fetchall()
            policies.extend({
                "agentId": db.stem,
                "policyId": str(policy_id),
                "policy": str(policy),
                "passed": passed,
                "failed": failed,
                "notApplicable": invalid,
                "scannedAt": datetime.fromtimestamp(end, tz=timezone.utc).isoformat(),
            } for policy_id, policy, passed, failed, invalid, end in rows)
        except (sqlite3.Error, OSError, TypeError, ValueError, OverflowError) as error:
            unreadable += 1
            print(f"SCA agent {db.stem}: {type(error).__name__}", flush=True)
    return {"policies": policies, "unreadableAgents": unreadable}


def read_blocks():
    try:
        status = subprocess.run(
            ["/usr/bin/fail2ban-client", "status", "sshd"],
            capture_output=True, text=True, timeout=5, check=True,
        ).stdout
    except (OSError, subprocess.SubprocessError) as error:
        print(f"Fail2Ban: {type(error).__name__}", flush=True)
        return None
    current = re.search(r"Currently banned:\s*(\d+)", status)
    total = re.search(r"Total banned:\s*(\d+)", status)
    if current is None or total is None:
        return None
    return {"current": int(current[1]), "total": int(total[1])}


def publish(path, payload):
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as out:
            tmp = Path(out.name)
            json.dump(payload, out)
            os.fchmod(out.fileno(), 0o640)
        os.replace(tmp, path)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


if __name__ == "__main__":
    publish(Path("/run/santry-ops/status.json"), {
        "refreshedAt": datetime.now(timezone.utc).isoformat(),
        "sca": read_sca(Path("/var/ossec/queue/db")),
        "blocks": read_blocks(),
    })

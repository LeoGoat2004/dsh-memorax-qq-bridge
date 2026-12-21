import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
/**
 * Derive a stable, opaque MemoraX user_id (the memory subject inside a
 * project) from a QQ group OpenID. The raw OpenID is not sent to MemoraX.
 */
export function teamNamespaceForGroup(groupOpenId, prefix = 't4-qqgroup-') {
    if (typeof groupOpenId !== 'string' || groupOpenId.trim() === '') {
        throw new Error('QQ 群 OpenID 为空，无法确定团队记忆域。');
    }
    const digest = createHash('sha256').update(groupOpenId.trim()).digest('hex').slice(0, 16);
    return `${prefix}${digest}`;
}
/**
 * Read the QQ group that owns one live DSH session from dsh-qqbot's own
 * preference store. Keys have the form:
 *   qqbot:<appId>:group:<groupOpenId>  →  <DSH session id>
 * This is the only place where the bridge learns about QQ sessions: it does
 * not maintain a second copy of group membership or admission settings.
 */
export async function findQqGroupForSession(sessionId, prefsPath) {
    if (typeof sessionId !== 'string' || sessionId === '')
        return undefined;
    let prefs;
    try {
        prefs = JSON.parse(await readFile(prefsPath, 'utf8'));
    }
    catch {
        return undefined;
    }
    const sessionIds = prefs && typeof prefs === 'object' ? prefs.sessionIds : undefined;
    if (!sessionIds || typeof sessionIds !== 'object')
        return undefined;
    for (const [key, value] of Object.entries(sessionIds)) {
        if (value !== sessionId)
            continue;
        const match = /^qqbot:[^:]+:group:(.+)$/.exec(String(key));
        if (match && match[1])
            return match[1];
    }
    return undefined;
}
//# sourceMappingURL=qq-session.js.map
import { readFile } from 'node:fs/promises';
import { findQqGroupForSession, teamNamespaceForGroup } from './qq-session.js';
/**
 * The registry is user-owned deployment data, kept outside the plugin package:
 *   { version: 1, defaultNamespace, bindings: { [namespace]: {
 *       projectId, projectName, credentialRef } } }
 * Only the reference (name) of an API key is stored here; the key itself is in
 * the DSH credential store.
 */
export async function readBindingRegistry(registryPath) {
    let registry;
    try {
        registry = JSON.parse(await readFile(registryPath, 'utf8'));
    }
    catch {
        throw new Error(`找不到或无法读取记忆项目绑定注册表：${registryPath}。请按插件 README 的 Bind a QQ group 步骤创建它。`);
    }
    if (!registry || typeof registry !== 'object' || Array.isArray(registry)) {
        throw new Error('记忆项目绑定注册表格式无效：应为 JSON 对象。');
    }
    if (registry.version !== undefined && registry.version !== 1) {
        throw new Error(`不支持的绑定注册表版本：${String(registry.version)}。`);
    }
    if (!registry.bindings || typeof registry.bindings !== 'object' || Array.isArray(registry.bindings)) {
        throw new Error('记忆项目绑定注册表缺少 bindings 对象。');
    }
    return registry;
}
/**
 * Resolve the one MemoraX project + credential that this Agent session may use.
 *
 * A QQ group session derives its namespace from dsh-qqbot's session mapping.
 * A non-QQ session (for local inspection from the DSH Web UI) uses the
 * registry's explicit defaultNamespace. In both cases the namespace must have
 * a binding; an unbound namespace fails closed.
 */
export async function resolveProjectBinding({ sessionId, config }) {
    const registry = await readBindingRegistry(config.registryPath);
    const groupOpenId = await findQqGroupForSession(sessionId, config.qqPrefsPath);
    let namespace;
    let source;
    if (groupOpenId) {
        namespace = teamNamespaceForGroup(groupOpenId, config.namespacePrefix);
        source = 'qq-group';
    }
    else if (typeof registry.defaultNamespace === 'string' && registry.defaultNamespace.trim() !== '') {
        namespace = registry.defaultNamespace.trim();
        source = 'default';
    }
    else {
        throw new Error('未找到当前会话对应的 QQ 群，也没有配置 defaultNamespace；无法确定团队记忆域。');
    }
    const binding = registry.bindings[namespace];
    if (!binding || typeof binding !== 'object'
        || typeof binding.credentialRef !== 'string' || binding.credentialRef.trim() === ''
        || typeof binding.projectId !== 'string' || binding.projectId.trim() === '') {
        throw new Error(`当前团队记忆域 ${namespace} 尚未绑定 MemoraX 项目和该项目的专属 API Key，已拒绝读写，避免误用其他项目。请按 README 在绑定注册表中登记 projectId、projectName、credentialRef。`);
    }
    return {
        namespace,
        source,
        projectId: binding.projectId.trim(),
        projectName: typeof binding.projectName === 'string' ? binding.projectName.trim() : '',
        credentialRef: binding.credentialRef.trim(),
    };
}
//# sourceMappingURL=binding-registry.js.map
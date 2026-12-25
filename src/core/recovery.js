export function normalizeRecoveredState(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.taskId) throw new Error('没有可恢复的有效任务快照');
  const restored = structuredClone(snapshot);
  if (restored.status === 'running') {
    restored.status = 'interrupted';
    restored.recoveryNote = '页面中断时任务处于运行状态；为避免重复副作用，不会自动重放未完成步骤。';
    const pending = restored.toolCalls?.findLast?.(x => x.status === 'running');
    if (pending) pending.status = 'interrupted';
  }
  return restored;
}

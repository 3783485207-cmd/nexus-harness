import { getTool } from "../tools/registry.js";
import { assertSafePayload } from "./guard.js";
import { normalizeRecoveredState } from "./recovery.js";

export class HarnessEngine {
  constructor({ logger, persist, maxCalls = 5, timeoutMs = 8000 }) {
    this.logger = logger; this.persist = persist; this.maxCalls = maxCalls; this.timeoutMs = timeoutMs;
    this.running = false; this.abortController = null; this.state = this.emptyState();
  }
  emptyState() { return { taskId:null,status:'idle',currentStep:0,totalSteps:0,executionCount:0,toolCalls:[],results:[],errors:[],createdAt:null,updatedAt:Date.now() }; }
  async run(plan) {
    if (this.running) throw new Error('已有任务正在执行');
    if (!Array.isArray(plan) || plan.length < 1 || plan.length > this.maxCalls) throw new Error(`任务步骤必须为 1 至 ${this.maxCalls} 步`);
    // Validate the complete plan before executing its first step.
    for (let i=0;i<plan.length;i++) {
      const c=plan[i];
      if (!c || typeof c.tool!=='string' || !c.args || typeof c.args!=='object' || Array.isArray(c.args)) throw new Error(`第 ${i+1} 步调用格式非法`);
      assertSafePayload(c.args);
      const t=getTool(c.tool); if(!t) throw new Error(`未注册的工具：${c.tool}`);
      if(!t.validate(c.args)) throw new Error(`工具参数验证失败：${c.tool}`);
    }
    this.running=true; this.abortController=new AbortController(); const signal=this.abortController.signal;
    this.state={...this.emptyState(),taskId:globalThis.crypto?.randomUUID?.()||`task-${Date.now()}`,status:'running',totalSteps:plan.length,createdAt:Date.now()};
    this.logger.write('INFO',`任务开始：${this.state.taskId}`); await this.commit();
    try {
      for(let i=0;i<plan.length;i++) {
        if(signal.aborted) throw new Error('任务已停止');
        const call=plan[i], tool=getTool(call.tool); this.state.currentStep=i+1; this.state.executionCount++;
        const record={tool:call.tool,args:structuredClone(call.args),status:'running',startedAt:Date.now()};
        this.state.toolCalls.push(record); this.logger.write('INFO',`调用工具：${call.tool}`,{step:i+1}); await this.commit();
        let timer;
        try {
          const result=await Promise.race([
            Promise.resolve().then(()=>tool.execute(call.args,{signal})),
            new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(`工具执行超时（${this.timeoutMs}ms）`)),this.timeoutMs);})
          ]);
          if(signal.aborted) throw new Error('任务已停止');
          record.status='completed'; record.finishedAt=Date.now();
          this.state.results.push({tool:call.tool,result:structuredClone(result)}); this.logger.write('SUCCESS',`工具完成：${call.tool}`);
        } catch(error) { record.status=signal.aborted?'cancelled':'error'; record.error=String(error?.message||error); throw error; }
        finally { clearTimeout(timer); }
        await this.commit();
      }
      this.state.status='completed'; this.logger.write('SUCCESS','任务执行完成'); return this.state;
    } catch(error) {
      this.state.status=signal.aborted?'cancelled':'error'; this.state.errors.push(String(error?.message||error)); this.logger.write('ERROR',String(error?.message||error)); throw error;
    } finally { this.state.updatedAt=Date.now(); await this.commit(); this.running=false; this.abortController=null; }
  }
  stop() { this.abortController?.abort(); }
  async commit() { this.state.updatedAt=Date.now(); try { await this.persist(this.state); } catch(error) { this.logger.write('WARN',`状态保存失败：${error.message}`); } }
  restore(snapshot) { this.state={...this.emptyState(),...normalizeRecoveredState(snapshot)}; this.logger.write('INFO',`已载入任务快照：${this.state.taskId}`); return this.state; }
}

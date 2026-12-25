import "../tools/builtin.js";
import { listTools } from "../tools/registry.js";
import { Logger } from "../logs/logger.js";
import { HarnessEngine } from "../core/engine.js";
import { saveSnapshot, loadSnapshot, clearSnapshot } from "../state/persistence.js";
import { parsePlan } from "../core/planner.js";

const $ = id => document.getElementById(id);
const logger = new Logger(renderLog);
const engine = new HarnessEngine({
  logger,
  persist: saveSnapshot,
  maxCalls: 5,
  timeoutMs: 8000
});

function renderLog(entry) {
  const list = $("logList");
  const empty = list.querySelector(".empty-log");
  if (empty) empty.remove();
  const li = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = new Date(entry.time).toLocaleTimeString();
  const level = document.createElement("span");
  level.className = "log-level";
  level.textContent = entry.level;
  const message = document.createElement("span");
  message.className = "log-message";
  message.textContent = entry.message;
  li.append(time, level, message);
  list.prepend(li);
}

function renderState() {
  const s = engine.state;
  $("taskId").textContent = s.taskId || "—";
  $("stepCount").textContent = `${s.currentStep} / ${s.totalSteps}`;
  $("callCount").textContent = String(s.executionCount);
  $("statusPill").textContent = ({idle:"空闲",running:"执行中",completed:"已完成",error:"错误",interrupted:"已中断"})[s.status] || s.status;
  $("statusPill").className = `pill ${s.status}`;
  $("progressBar").style.width = s.totalSteps ? `${Math.round(s.currentStep/s.totalSteps*100)}%` : "0%";
  $("resultOutput").textContent = s.results.length
    ? JSON.stringify(s.results[s.results.length - 1].result, null, 2)
    : (s.errors.at(-1) || "等待任务执行。");
  $("runDemo").disabled = engine.running;
  $("stopRun").disabled = !engine.running;
}

function parseDemo(text) {
  const input = text.trim();
  if (input.startsWith("[") || input.startsWith("{")) return parsePlan(input);
  if (input.startsWith("echo:")) return [{ tool: "echo", args: { text: input.slice(5).trim() } }];
  if (input.startsWith("count:")) return [{ tool: "count", args: { text: input.slice(6).trim() } }];
  if (input === "time") return [{ tool: "time", args: {} }];
  throw new Error("无法识别指令。可用 echo: 文本、count: 文本、time，或输入 JSON 步骤计划。");
}

function renderTools() {
  $("toolList").replaceChildren();
  for (const tool of listTools()) {
    const row = document.createElement("div");
    row.className = "tool-item";
    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = tool.name;
    const desc = document.createElement("small");
    desc.textContent = tool.description;
    info.append(name, desc);
    const state = document.createElement("span");
    state.className = "tool-state";
    state.textContent = "已注册";
    row.append(info, state);
    $("toolList").append(row);
  }
}

$("runDemo").addEventListener("click", async () => {
  try {
    const plan = parseDemo($("taskInput").value);
    await engine.run(plan);
  } catch (error) {
    logger.write("ERROR", error.message);
  } finally {
    renderState();
  }
});
$("stopRun").addEventListener("click", () => engine.stop());
$("restoreTask").addEventListener("click", async () => {
  try {
    const snapshot = await loadSnapshot();
    engine.restore(snapshot);
    renderState();
  } catch (error) { logger.write("ERROR", error.message); }
});
$("clearState").addEventListener("click", async () => {
  if (!confirm("确定清除本浏览器保存的任务快照吗？")) return;
  try {
    await clearSnapshot();
    engine.state = engine.emptyState();
    renderState();
    logger.write("INFO", "本地任务快照已清除");
  } catch (error) { logger.write("ERROR", error.message); }
});
$("clearLogs").addEventListener("click", () => {
  logger.clear();
  $("logList").innerHTML = '<li class="empty-log">暂无日志</li>';
});
document.querySelectorAll(".example").forEach(button => {
  button.addEventListener("click", () => { $("taskInput").value = button.dataset.value; });
});

renderTools();
renderState();
$("persistStatus").textContent = "IndexedDB";
loadSnapshot().then(snapshot => {
  if (snapshot) $("persistStatus").textContent = "已有快照";
}).catch(() => {
  $("persistStatus").textContent = "不可用";
  logger.write("WARN", "IndexedDB 不可用；当前版本尚无持久化降级方案");
});
